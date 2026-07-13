#!/usr/bin/env node

// Activates (provisions) a Power Pages site via the Power Platform websites API.
// Handles the POST request, polls the Operation-Location header for status, and
// refreshes the Azure CLI token during long polling cycles.
//
// Usage:
//   node activate-site.js --siteName "My Site" --subdomain "my-site" --organizationId "<guid>" --environmentId "<guid>" --cloud "Public" [--websiteRecordId "<guid>"]
//
// Output (JSON to stdout):
//   { "status": "Succeeded", "siteUrl": "https://...", "siteName": "...", "subdomain": "..." }
//   { "status": "Failed", "statusCode": 400, "errorCode": "SubdomainConflict", "error": "..." }
//   { "status": "Running", "message": "Provisioning still in progress after 10 minutes" }
//   { "error": "..." }   — when prerequisites are missing or unexpected errors occur
//
// Exit code — this script's own contract, so a caller can branch on the code
// alone without parsing stdout (stdout is unchanged, so JSON parsers keep working).
// The status names are the Provisioning Standard vocabulary (§5.1, see
// ../../powerplatform-alm/resources/provisioning-standard.md):
//   Succeeded          → 0
//   IncompleteProvisioning ("zombie": OperationComplete but 0 languages) → 4
//   Failed             → 1
//   Running (timed out, indeterminate — re-check) → 4
//   { error } (missing prereqs / usage)           → 2

const { getAuthToken, makeRequest, getEnvironmentUrl, CLOUD_TO_API, CLOUD_TO_SITE_DOMAIN, countSiteLanguages } = require('./validation-helpers');

// --- Helpers ---

// Status names are the Provisioning Standard vocabulary (§5.1); the exit code is
// this script's own contract, letting a caller branch without parsing stdout.
const STATUS_EXIT = {
  Succeeded: 0,
  AlreadyProvisioned: 0,
  ManualStepRequired: 3,
  IncompleteProvisioning: 4,
  Failed: 1,
  Running: 4, // timed out / indeterminate — not a success; re-check or repair
};

function output(obj) {
  process.stdout.write(JSON.stringify(obj));
  const code = obj && obj.status && STATUS_EXIT[obj.status] !== undefined
    ? STATUS_EXIT[obj.status]
    : (obj && obj.error ? 2 : 0); // missing prereqs / usage errors → 2
  process.exit(code);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Anti-"zombie" verification helpers.
// The management plane can report OperationComplete while the Dataverse content tree
// (site language + pages) was never populated — e.g. when activating against a manually
// pre-created website record. A site with 0 site languages crashes the maker/admin
// "list active sites" view. These helpers confirm real content exists before we claim success.
// They fail OPEN: if anything can't be determined (no token, no org URL, query error) they
// return null and the caller does NOT downgrade the result.

async function resolveRecordIdBySubdomain(ppApiBaseUrl, subdomain) {
  try {
    const res = await makeRequest({
      url: `${ppApiBaseUrl}/powerpages/environments/${args.environmentId}/websites?api-version=2022-03-01-preview`,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      timeout: 15000,
    });
    if (res.error || res.statusCode !== 200 || !res.body) return null;
    const parsed = JSON.parse(res.body);
    const list = Array.isArray(parsed.value) ? parsed.value : [];
    const hit = list.find((w) => (w.subdomain || '').toLowerCase() === subdomain.toLowerCase());
    return hit ? hit.websiteRecordId || null : null;
  } catch {
    return null;
  }
}

function parseArgs(argv) {
  const args = {};
  const keys = ['--siteName', '--subdomain', '--organizationId', '--environmentId', '--cloud', '--websiteRecordId'];
  for (const key of keys) {
    const idx = argv.indexOf(key);
    if (idx !== -1 && idx + 1 < argv.length) {
      args[key.replace('--', '')] = argv[idx + 1];
    }
  }
  return args;
}

// --- Parse arguments ---

const args = parseArgs(process.argv.slice(2));

if (!args.siteName) output({ error: 'Missing required argument: --siteName' });
if (!args.subdomain) output({ error: 'Missing required argument: --subdomain' });
if (!args.organizationId) output({ error: 'Missing required argument: --organizationId' });
if (!args.environmentId) output({ error: 'Missing required argument: --environmentId' });

const cloud = args.cloud || 'Public';
const ppApiBaseUrl = CLOUD_TO_API[cloud] || CLOUD_TO_API['Public'];
const siteDomain = CLOUD_TO_SITE_DOMAIN[cloud] || CLOUD_TO_SITE_DOMAIN['Public'];
const siteUrl = `https://${args.subdomain}.${siteDomain}`;

// --- Acquire token ---

let token = getAuthToken(ppApiBaseUrl);
if (!token) {
  output({ error: 'Azure CLI token not available. Run "az login" first.' });
}

// --- Build request body ---

const body = {
  name: args.siteName,
  subdomain: args.subdomain,
  templateName: 'DefaultPortalTemplate',
  dataverseOrganizationId: args.organizationId,
  selectedBaseLanguage: 1033,
};
if (args.websiteRecordId) {
  body.websiteRecordId = args.websiteRecordId;
}

// --- POST to websites API and poll for completion ---

const apiUrl = `${ppApiBaseUrl}/powerpages/environments/${args.environmentId}/websites?api-version=2022-03-01-preview`;

(async () => {
  const postResult = await makeRequest({
    method: 'POST',
    url: apiUrl,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
    includeHeaders: true,
    timeout: 30000,
  });

  if (postResult.error) {
    output({ error: `POST request failed: ${postResult.error}` });
  }

  const statusCode = postResult.statusCode;

  // --- Handle non-202 responses ---

  if (statusCode !== 202) {
    let errorCode = null;
    let errorMessage = postResult.body || 'Unknown error';

    try {
      const parsed = JSON.parse(postResult.body);
      errorCode = parsed.error?.code || parsed.code || null;
      errorMessage = parsed.error?.message || parsed.message || errorMessage;
    } catch {
      // Body is not JSON, use raw
    }

    output({
      status: 'Failed',
      statusCode,
      errorCode,
      error: errorMessage,
    });
  }

  // --- 202 Accepted: extract Operation-Location and poll ---

  const operationLocation = postResult.headers?.['operation-location'] || null;

  if (!operationLocation) {
    output({ error: 'POST returned 202 but no Operation-Location header was found' });
  }

  // Ensure the poll URL includes api-version (some endpoints omit it from Operation-Location)
  let pollUrl = operationLocation;
  if (pollUrl && !pollUrl.includes('api-version')) {
    pollUrl += (pollUrl.includes('?') ? '&' : '?') + 'api-version=2022-03-01-preview';
  }

  const maxAttempts = 40; // 40 × 15s = 10 minutes (matches resources/site-activate.md)
  const pollIntervalMs = 15000;
  const tokenRefreshEvery = 4; // refresh every ~60s

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    await sleep(pollIntervalMs);

    // Refresh token periodically
    if (attempt % tokenRefreshEvery === 0) {
      const refreshed = getAuthToken(ppApiBaseUrl);
      if (refreshed) token = refreshed;
    }

    let pollStatus;
    try {
      const pollResult = await makeRequest({
        url: pollUrl,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        timeout: 15000,
      });
      if (pollResult.error || !pollResult.body) continue;
      pollStatus = JSON.parse(pollResult.body);
    } catch {
      // Single poll failure — continue to next attempt
      continue;
    }

    const status = pollStatus.operationStatus || pollStatus.status || pollStatus.Status;

    if (status === 'OperationComplete') {
      // Anti-"zombie" verification (see Core Principles / Phase 4.4 in site-activate.md):
      // OperationComplete only means the management plane finished. Confirm the Dataverse
      // content actually populated by checking the site has >= 1 language. Fail open: only
      // downgrade to IncompleteProvisioning on a definitive count of 0.
      let recordId = pollStatus.websiteRecordId || pollStatus.websiteId || args.websiteRecordId || null;
      if (!recordId) {
        recordId = await resolveRecordIdBySubdomain(ppApiBaseUrl, args.subdomain);
      }
      let languageCount = null;
      if (recordId) {
        for (let vAttempt = 1; vAttempt <= 6; vAttempt++) {
          languageCount = await countSiteLanguages(recordId);
          if (languageCount === null) break; // can't determine -> fail open
          if (languageCount > 0) break; // healthy
          await sleep(10000); // 0 so far -> allow for eventual consistency
        }
      }

      if (languageCount === 0) {
        output({
          status: 'IncompleteProvisioning',
          siteUrl: pollStatus.websiteUrl || siteUrl,
          siteName: args.siteName,
          subdomain: args.subdomain,
          websiteRecordId: recordId,
          error:
            'Provisioning reported OperationComplete but the site has 0 site languages ' +
            '(half-provisioned "zombie"). This usually happens when activating against a ' +
            'manually pre-created website record. Delete the site (management record via ' +
            'DELETE /websites/{id} AND the Dataverse powerpagesite row + its ' +
            'powerpagecomponents), then re-activate with no websiteRecordId.',
        });
      }

      output({
        status: 'Succeeded',
        siteUrl: pollStatus.websiteUrl || siteUrl,
        siteName: args.siteName,
        subdomain: args.subdomain,
        websiteRecordId: recordId,
        siteLanguageCount: languageCount,
      });
    }

    if (status === 'OperationFailed') {
      const errMsg = pollStatus.error?.message || pollStatus.Error?.message || JSON.stringify(pollStatus);
      output({
        status: 'Failed',
        statusCode: 200,
        error: `Provisioning failed: ${errMsg}`,
      });
    }

    // "OperationInProgress" / "OperationNotStarted" — continue polling
  }

  // Timed out
  output({
    status: 'Running',
    message: 'Provisioning still in progress after 10 minutes. Check the Power Platform admin center for status.',
    siteUrl,
    siteName: args.siteName,
    subdomain: args.subdomain,
  });
})();
