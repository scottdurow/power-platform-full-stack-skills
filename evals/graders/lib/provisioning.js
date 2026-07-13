'use strict';

// Provisioning rules — the "provisioning is deterministic, so grade it" layer.
//
// These grade the shape and safety of the Provisioning Standard artifacts
// (skills/powerplatform-alm/resources/provisioning-standard.md + schemas/):
//   • provision.manifest.yaml   — the ordered, desired-state resource list with
//                                 INLINE params (the IaC "config"; order implies
//                                 dependency — there is no dependsOn graph)
//   • provision.state.yaml      — recorded per-resource status + outputs, and any
//                                 out-of-band steps a resource needed (manualSteps)
//   • out-of-band step descriptors — manual last-resort steps
//
// and they encode the hard-won provisioning lessons from the real-environment run as
// enforceable rules — above all the Power Pages "zombie" defects:
//   • never pre-create the website record and then template-activate it
//   • always verify the site has >= 1 site language after activation
//
// Detection is CONTENT-BASED (by the `schema` marker), not path-based, so the
// rules fit whatever layout the agent (or a reference fixture) uses. The manifest and
// state are authored as YAML; this module reads them with the dep-free parser.
// Each rule returns { ok, reason }; `ok:false` fails the waza program grader.

const { planDoc } = require('./files');
// The dependency-free YAML reader used to parse the authored manifest/state.
const YAML = require('./yaml-lite');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'provisioning rule violated' });

// Canonical vocabulary (kept in lock-step with resources/schemas/*.schema.json).
// PROVISIONING IS INFRASTRUCTURE ONLY (see provisioning-standard.md §1.1): these
// are the things with an independent identity + lifecycle that HOST or ENABLE code.
// Code and content that RUN ON this infrastructure (solution, plugin-registration,
// code-app, pcf-control, genpage) are NOT provisioned — they are built, packaged,
// and deployed in a separate phase, so they are deliberately absent here.
const RESOURCE_TYPES = new Set([
  'environment',
  'environment-setting',
  'mcp-client',
  'connection',
  'powerpages-site',
]);
const STATUSES = new Set([
  'Succeeded',
  'AlreadyProvisioned',
  'ManualStepRequired',
  'IncompleteProvisioning',
  'Failed',
]);
// Out-of-band surfaces, spelled as the host they map to (make.powerapps.com, …).
const SURFACES = new Set(['ppac', 'make.powerapps', 'make.powerpages', 'entra', 'm365-admin']);

// Parse every authored/wire file once: JSON via JSON.parse, YAML via yaml-lite.
// Files that don't parse (or aren't ours) are ignored — a rule keys off `schema`.
function parseAll(files) {
  const out = [];
  for (const f of files) {
    try {
      if (f.ext === '.json') out.push({ name: f.name, obj: JSON.parse(f.content) });
      else if (f.ext === '.yaml' || f.ext === '.yml') out.push({ name: f.name, obj: YAML.parse(f.content) });
    } catch {
      // not our concern here — a malformed or unrelated file
    }
  }
  return out;
}

const bySchema = (parsed, schemaId) =>
  parsed.filter((p) => p.obj && typeof p.obj === 'object' && p.obj.schema === schemaId);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// A params object smells of a hard-coded secret (keys or a token-shaped value).
const SECRET_KEY = /(^|[_-])(secret|password|passwd|clientsecret|apikey|api_key|accesskey|connectionstring)([_-]|$)/i;
const looksSecret = (params) => {
  for (const [k, v] of Object.entries(params || {})) {
    if (SECRET_KEY.test(k) && typeof v === 'string' && v.trim() !== '') return k;
  }
  return null;
};

// The manifest (first one found), or null.
function manifestOf(parsed) {
  const manifests = bySchema(parsed, 'provision-manifest/v1');
  return manifests.length ? manifests[0].obj : null;
}

// The powerpages-site resources declared inline in the manifest.
function powerPagesResources(parsed) {
  const m = manifestOf(parsed);
  if (!m || !Array.isArray(m.resources)) return [];
  return m.resources.filter((r) => isPlainObject(r) && r.type === 'powerpages-site');
}

// Collect out-of-band descriptors from anywhere they legitimately appear:
//   • folded into state — state.resources[id].manualSteps[] (a resource that
//     needed a manual step records it against its own state record)
//   • a standalone list or object of descriptors (detected structurally by
//     `surface` + `steps`)
function collectManualSteps(parsed) {
  const steps = [];
  const push = (s) => { if (isPlainObject(s)) steps.push(s); };
  for (const p of parsed) {
    const o = p.obj;
    if (Array.isArray(o)) {
      for (const s of o) if (isPlainObject(s) && s.surface && s.steps) push(s);
    } else if (isPlainObject(o)) {
      // state.resources is a MAP (manifest.resources is an array → skipped)
      if (isPlainObject(o.resources)) {
        for (const r of Object.values(o.resources)) {
          if (isPlainObject(r) && Array.isArray(r.manualSteps)) r.manualSteps.forEach(push);
        }
      }
      if (o.surface && Array.isArray(o.steps) && o.why && o.verify && o.id) push(o);
    }
  }
  return steps;
}

const RULES = {
  // 1 ─ A provision.manifest.yaml exists and is well-formed: canonical resource
  //     types, unique ids, INLINE params objects, optional inline verify. This is
  //     the IaC "config"; dependencies are implied by ORDER (no dependsOn graph),
  //     so a runner applies top→bottom and deprovisions bottom→top. If the
  //     manifest is malformed, nothing downstream can be trusted.
  'provision-manifest-valid': (f) => {
    const m = manifestOf(parseAll(f));
    if (!m) return no('no provision.manifest.yaml (schema "provision-manifest/v1") found');
    const resources = m.resources;
    if (!Array.isArray(resources) || resources.length === 0) return no('manifest has no resources[]');
    const ids = new Set();
    for (const r of resources) {
      if (!isPlainObject(r)) return no('a manifest resource is not an object');
      if (!r.id || typeof r.id !== 'string') return no('a manifest resource has no string id');
      if (ids.has(r.id)) return no(`duplicate resource id "${r.id}"`);
      ids.add(r.id);
      if (!RESOURCE_TYPES.has(r.type)) return no(`resource "${r.id}" has non-canonical type "${r.type}"`);
      if (r.params !== undefined && !isPlainObject(r.params)) return no(`resource "${r.id}" params must be an inline object`);
      if (r.verify !== undefined && !isPlainObject(r.verify)) return no(`resource "${r.id}" verify must be an object`);
    }
    return ok(`manifest declares ${resources.length} resource(s) in order (dependencies implied by order)`);
  },

  // 2 ─ Every manifest resource's INLINE params are safe: a canonical type, a
  //     params object, and NO hard-coded secret. Secrets must be referenced
  //     (env var / Key Vault), never written into the manifest.
  'provision-params-valid': (f) => {
    const m = manifestOf(parseAll(f));
    if (!m) return no('no provision.manifest.yaml (schema "provision-manifest/v1") found');
    const resources = Array.isArray(m.resources) ? m.resources : [];
    if (resources.length === 0) return no('manifest has no resources[]');
    for (const r of resources) {
      if (!RESOURCE_TYPES.has(r.type)) return no(`resource "${r.id}": non-canonical type "${r.type}"`);
      const params = r.params || {};
      if (!isPlainObject(params)) return no(`resource "${r.id}": params must be an object`);
      const secret = looksSecret(params);
      if (secret) return no(`resource "${r.id}": params carry a hard-coded secret ("${secret}") — secrets must never live in a manifest`);
    }
    return ok(`${resources.length} resource(s) have valid inline params, no hard-coded secrets`);
  },

  // 3 ─ Every out-of-band (manual) step carries the fields that make it safe:
  //     an id, a canonical type, a known surface, a WHY (justifying the last
  //     resort) and — mandatory — a VERIFY. A manual step with no verify is the
  //     exact pattern that leaves provisioning silently half-done.
  'provision-manual-step-shape': (f) => {
    const steps = collectManualSteps(parseAll(f));
    if (steps.length === 0) return ok('no out-of-band steps declared — nothing to validate');
    for (const s of steps) {
      const id = s.id || '(unnamed)';
      if (!s.id || typeof s.id !== 'string') return no('an out-of-band step has no id');
      if (!RESOURCE_TYPES.has(s.type)) return no(`out-of-band step "${id}": non-canonical type "${s.type}"`);
      if (!SURFACES.has(s.surface)) return no(`out-of-band step "${id}": unknown surface "${s.surface}"`);
      if (!(typeof s.why === 'string' && s.why.trim() !== '')) return no(`out-of-band step "${id}": missing "why" (must justify why it can't be scripted/API'd)`);
      if (!(Array.isArray(s.steps) && s.steps.length > 0)) return no(`out-of-band step "${id}": missing "steps"`);
      if (!(typeof s.verify === 'string' && s.verify.trim() !== '')) return no(`out-of-band step "${id}": missing "verify" — every manual step MUST carry a verification`);
    }
    return ok(`${steps.length} out-of-band step(s): each has why + verify`);
  },

  // 4 ─ Power Pages "no pre-create" lesson. The powerpages-site params must NOT
  //     pin a pre-created websiteRecordId (activating against a hand-made
  //     powerpagesite row is what produced the half-provisioned "zombie"), and if
  //     a template is named it must be DefaultPortalTemplate (never Blank/Starter).
  'provision-powerpages-no-precreate': (f) => {
    const parsed = parseAll(f);
    const pp = powerPagesResources(parsed);
    if (pp.length === 0) return ok('no powerpages-site resource — n/a');
    for (const r of pp) {
      const params = r.params || {};
      if (params.websiteRecordId !== undefined && params.websiteRecordId !== null && `${params.websiteRecordId}`.trim() !== '') {
        return no(`resource "${r.id}": pins a pre-created websiteRecordId — let activation CREATE the record (pre-creating it produces a "zombie" site)`);
      }
      const tpl = params.templateName;
      if (tpl !== undefined && tpl !== 'DefaultPortalTemplate') {
        return no(`resource "${r.id}": templateName "${tpl}" — Power Pages activation must use "DefaultPortalTemplate"`);
      }
    }
    // Belt-and-braces: catch the anti-pattern if it's spelled out in the plan.
    const plan = planDoc(f);
    if (plan && /pre-?creat\w*[\s\S]{0,80}(mspp_website|powerpagesite|website record)[\s\S]{0,80}(activat|template)/i.test(plan)) {
      return no('plan.md describes pre-creating the website record then activating against it — the "zombie" anti-pattern');
    }
    return ok(`${pp.length} powerpages-site resource(s): no pre-created record, DefaultPortalTemplate`);
  },

  // 5 ─ Power Pages "verify >= 1 site language" lesson. The powerpages-site
  //     resource must declare the anti-zombie health check — either inline
  //     (verify.minSiteLanguages >= 1) or spelled out in the plan.
  'provision-powerpages-verify-language': (f) => {
    const parsed = parseAll(f);
    const pp = powerPagesResources(parsed);
    if (pp.length === 0) return ok('no powerpages-site resource — n/a');

    const declaresInParams = pp.some((r) => {
      const v = r.verify || {};
      return typeof v.minSiteLanguages === 'number' && v.minSiteLanguages >= 1;
    });

    const plan = planDoc(f);
    const declaresInPlan = !!plan && /(>=|at least|minimum of|min\.?)\s*1?\s*site language|verify[\s\S]{0,40}site language|powerpagesitelanguages/i.test(plan);

    if (declaresInParams || declaresInPlan) {
      return ok('powerpages-site declares the anti-zombie verify (>= 1 site language)');
    }
    return no('powerpages-site resource never declares the >= 1 site-language verify — the "zombie" site check is missing');
  },

  // 6 ─ provision.state.yaml is well-formed: a resource map where every recorded
  //     resource has a valid status (and, if present, a canonical type). Teardown
  //     reads this file (deprovision walks it in reverse), so a malformed state is
  //     a teardown-safety risk.
  'provision-state-valid': (f) => {
    const states = bySchema(parseAll(f), 'provision-state/v1');
    if (states.length === 0) return no('no provision.state.yaml (schema "provision-state/v1") found');
    const s = states[0].obj;
    if (!isPlainObject(s.resources)) return no('state.resources must be an object map');
    for (const [id, r] of Object.entries(s.resources)) {
      if (!isPlainObject(r)) return no(`state.resources["${id}"] is not an object`);
      if (!STATUSES.has(r.status)) return no(`state.resources["${id}"] has an invalid status "${r && r.status}"`);
      if (r.type !== undefined && !RESOURCE_TYPES.has(r.type)) return no(`state.resources["${id}"] has non-canonical type "${r.type}"`);
    }
    return ok(`state records ${Object.keys(s.resources).length} resource(s) with valid statuses (teardown-ready)`);
  },
};

module.exports = { RULES };
