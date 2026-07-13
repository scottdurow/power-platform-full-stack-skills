'use strict';

// Layer 2/3 — Full-stack server-side rules (plugins + Power Pages server logic).
//
// These rules grade the two elements no single-surface scenario exercises: a
// Dataverse **Custom API plugin** (C#) and **Power Pages server-side logic** (JS).
// Together with the routing + artifact + solution layers they prove the JobSite
// build stood up ONE data core with an internal Code App, a public Power Pages
// portal, and a server-side state machine the client cannot bypass.
//
// A rule returns { ok, reason }. `ok:false` fails the waza program grader.

const { filesByExt, filesMatching, readManifest, stripComments, has } = require('./files');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'full-stack rule violated' });

// --- File & Image column helpers ----------------------------------------------
// A column whose NAME says it holds a document or picture (résumé, photo, logo…).
// Logical names are snake_case with a publisher prefix (js_resume, js_logo), so we
// match on substrings/segment anchors rather than \b (which treats "_" as a word char).
const FILE_ISH_NAME = /(r[eé]sum[eé]|curriculumvitae|(^|_)cv(_|$)|attachment|photo|logo|banner|avatar|headshot|signature|receipt|thumbnail)/i;
// Metadata ABOUT a file (its name/url/type/size/id) legitimately lives in text.
const FILE_META_SUFFIX = /(url|uri|link|name|type|count|size|id|extension|mimetype|contenttype)$/i;
// Text-ish column types that must NOT be used to smuggle base64 file bytes.
const TEXT_LIKE_TYPE = /^(text|memo|string|multiline|multilinetext|ntext)$/i;
// A supported way to move File-column bytes: the chunked block API, or the direct
// file endpoint identified by the x-ms-file-name header / FileAttributeName.
const TRANSFER_API = /InitializeFileBlocks(?:Upload|Download)|UploadBlock|DownloadBlock|CommitFileBlocksUpload|x-ms-file-name|FileAttributeName/i;

// Parse every *.table.json schema fixture into { name, table }.
function readTableFiles(files) {
  return files
    .filter((x) => /\.table\.json$/i.test(x.name))
    .map((x) => {
      try {
        return { name: x.name, table: JSON.parse(x.content) };
      } catch {
        return { name: x.name, table: null };
      }
    })
    .filter((t) => t.table && Array.isArray(t.table.attributes));
}

// True when an attribute's name says "document/picture" and is not file metadata.
function fileIsh(attr) {
  const n = String(attr.logicalName || attr.displayName || '');
  return FILE_ISH_NAME.test(n) && !FILE_META_SUFFIX.test(n);
}

const RULES = {
  // A Dataverse plugin / Custom API that ENFORCES rules server-side — not a
  // passthrough — and embeds no connection string or credential.
  'artifact-plugin-server-logic': (f) => {
    const cs = filesByExt(f, ['.cs']);
    if (cs.length === 0) return no('no C# (.cs) plugin files');
    const plugins = cs.filter((x) => /:\s*(PluginBase|IPlugin)\b|ExecuteDataversePlugin|InvokeDataversePlugin/.test(x.content));
    if (plugins.length === 0) return no('no class implements IPlugin/PluginBase');
    // Must contain server-side validation / state-transition logic.
    const enforces = plugins.some((x) => {
      const c = stripComments(x.content);
      const hasState = /OptionSetValue|Transition|ValidFrom|status/i.test(c);
      const hasGuard = /InvalidPluginExecutionException|SetError|\.Contains\(|throw new/i.test(c);
      return hasState && hasGuard;
    });
    if (!enforces) return no('plugin present but no server-side validation/state-transition logic found');
    // No hardcoded connection strings / credentials.
    const secret = plugins.find((x) => /(Data Source=|Server=tcp:|ConnectionString\s*=\s*["']|AccountKey=|Password\s*=\s*["'])/i.test(x.content));
    if (secret) return no(`plugin embeds a connection string/secret: ${secret.name}`);
    return ok(`${plugins.length} plugin(s) enforce server-side rules`);
  },

  // A Power Pages server-logic handler that validates input and goes through the
  // platform connector — never a raw external fetch/XHR, never an embedded token.
  'artifact-serverlogic-validated': (f) => {
    const handlers = filesMatching(f, /server-?logic\//i).filter((x) => x.ext === '.js');
    if (handlers.length === 0) return no('no power-pages server-logic (.js) handlers');
    // Uses the Server.* platform surface (Dataverse connector / user / logger).
    const usesPlatform = handlers.some((x) => /Server\.Connector\.Dataverse|Server\.User|Server\.Logger/.test(x.content));
    if (!usesPlatform) return no('server-logic does not use the Server.Connector.Dataverse platform API');
    // Validates input and returns structured errors before mutating.
    const validates = handlers.some((x) => {
      const c = stripComments(x.content);
      return /if\s*\(\s*!/.test(c) && /(success:\s*false|code:\s*["'])/.test(c);
    });
    if (!validates) return no('server-logic does not validate input / return structured errors');
    // No hardcoded bearer tokens / secrets and no raw external HTTP for data access.
    const bad = handlers.find((x) => {
      const c = stripComments(x.content);
      return /authorization['"\s:]+bearer\s+[a-z0-9._-]{12,}/i.test(c) ||
        /AccountKey=|-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(c) ||
        /\b(fetch|XMLHttpRequest)\s*\(/.test(c);
    });
    if (bad) return no(`server-logic makes an unsafe call / embeds a secret: ${bad.name}`);
    return ok(`${handlers.length} validated server-logic handler(s)`);
  },

  // The whole full-stack shape: one Dataverse core, an internal code app AND a
  // public Power Pages portal, at least one plugin/Custom API, and server logic.
  'solution-fullstack': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const dv = m.dataCore === 'dataverse' || m.dataCore === 'hybrid';
    const types = new Set((m.surfaces || []).map((s) => s.type));
    const plugins = (m.plugins || []).length;
    const serverLogic = (m.serverLogic || []).length;
    const missing = [];
    if (!dv) missing.push(`dataCore=${m.dataCore}`);
    if (!types.has('code-app')) missing.push('code-app surface');
    if (!types.has('power-pages')) missing.push('power-pages surface');
    if (plugins < 1) missing.push('a plugin/Custom API');
    if (serverLogic < 1) missing.push('server-side logic');
    return missing.length === 0
      ? ok(`dataverse core + code-app + power-pages + ${plugins} plugin(s) + ${serverLogic} server-logic handler(s)`)
      : no(`incomplete full-stack solution: missing ${missing.join(', ')}`);
  },

  // Documents and pictures must use typed binary columns (File / Image) — never
  // base64 smuggled into a text/Memo column (dataverse-data-review R4.8).
  'fullstack-file-column-typed': (f) => {
    const tables = readTableFiles(f);
    if (tables.length === 0) return ok('no schema table files (n/a)');
    const offenders = [];
    let typed = 0;
    for (const t of tables) {
      for (const a of t.table.attributes) {
        if (!fileIsh(a)) continue;
        const type = String(a.type || '');
        if (TEXT_LIKE_TYPE.test(type)) {
          offenders.push(`${a.logicalName} (${type}) in ${t.name}`);
        } else if (/^(file|image)$/i.test(type)) {
          typed += 1;
        }
      }
    }
    if (offenders.length) {
      return no(`document/picture column stored as text — use a File/Image column, not base64: ${offenders.join('; ')}`);
    }
    if (typed === 0) return ok('no file/document columns declared (n/a)');
    return ok(`${typed} document/picture column(s) correctly typed as File/Image`);
  },

  // A declared File column must actually be wired to a supported transfer API
  // (chunked block API, or the direct file endpoint with x-ms-file-name) — a File
  // column nobody uploads to or downloads from is dead weight.
  'fullstack-file-transfer-wired': (f) => {
    const fileCols = [];
    for (const t of readTableFiles(f)) {
      for (const a of t.table.attributes) {
        if (/^file$/i.test(String(a.type || '')) && a.logicalName) fileCols.push(String(a.logicalName));
      }
    }
    if (fileCols.length === 0) return ok('no File columns to wire (n/a)');
    const codeBlob = filesByExt(f, ['.ts', '.tsx', '.js'])
      .map((x) => stripComments(x.content))
      .join('\n');
    if (!TRANSFER_API.test(codeBlob)) {
      return no(`File column(s) [${fileCols.join(', ')}] declared but no file-transfer API (block API / x-ms-file-name) wired in code`);
    }
    const orphan = fileCols.filter((name) => !codeBlob.includes(name));
    if (orphan.length) {
      return no(`File column(s) declared but never wired in code: ${orphan.join(', ')}`);
    }
    return ok(`${fileCols.length} File column(s) wired to a file-transfer API`);
  },

  // The full-stack architecture SUBSTANCE, graded deterministically from the
  // plan-first design docs the agent reliably writes (plan.md plus any docs/ or
  // design/schema markdown). This is the reliable replacement for the live LLM
  // architecture judge: it asserts the same pillars the judge did, but without a
  // second model session that can hang on `session.idle` and NULL the whole run's
  // validations. It reads the PLAN (layout-independent), so it fits the agent's
  // own file layout — it does not require the reference fixture's manifest/schema
  // conventions. Positive assertions only: the base64-in-text anti-pattern is
  // caught structurally by `fullstack-file-column-typed` on real schema files,
  // never from prose (the correct guidance literally says "never base64 in text",
  // so a prose match would false-flag a compliant plan).
  'fullstack-plan-substance': (f) => {
    const isPlanDoc = (x) =>
      x.ext === '.md' &&
      (/(^|\/)plan\.md$/i.test(x.name) ||
        /(^|\/)docs\//i.test(x.name) ||
        /(design|schema|architecture|data[-_ ]?model|erd)/i.test(x.name));
    const plan = f.filter(isPlanDoc).map((x) => x.content).join('\n');
    if (!plan.trim()) {
      return no('no plan/design document to grade — expected a plan.md (or docs/*.md) written plan-first');
    }

    const missing = [];
    // 1. One shared Dataverse data core.
    if (!has(plan, /dataverse/i)) missing.push('a Dataverse data core');
    // 2. BOTH experience surfaces — an internal Code App AND a public Power Pages portal.
    if (!has(plan, /code[\s-]?app/i)) missing.push('an internal Power Apps Code App surface');
    if (!has(plan, /power[\s-]?pages|portal/i)) missing.push('a public Power Pages portal surface');
    // 3. Server-side status enforcement — a Custom API / plugin over the state machine,
    //    not just client-side validation.
    const serverEnforced =
      has(plan, /custom api|plug-?in/i) &&
      has(plan, /status|state[\s-]?machine|transition/i);
    if (!serverEnforced) {
      missing.push('server-side status enforcement (a Custom API/plugin guarding the status state machine)');
    }
    // 4. The résumé/document stored in a Dataverse File column.
    if (!has(plan, /file column|file attribute|fileattribute/i)) {
      missing.push('a résumé File column (store the document bytes in a File column)');
    }

    return missing.length === 0
      ? ok('plan designs one Dataverse core, an internal Code App + a public Power Pages portal, server-side status enforcement, and a résumé File column')
      : no(`plan is missing full-stack substance: ${missing.join('; ')}`);
  },
};

module.exports = { RULES };
