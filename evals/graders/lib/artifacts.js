'use strict';

// Layer 2 — Artifact static analysis rules.
//
// Ported verbatim from the original lib/assertions-artifacts.js. Each rule
// grades the ACTUAL FILES the build produced — TSX components, IoC service
// classes, PCF manifests, declarative-agent widgets, Dataverse schema payloads —
// answering "does the generated code obey each skill's hard rules?" Pure static
// analysis over strings; no build, no runtime.
//
// A rule returns { ok, reason }. `ok:false` fails the waza program grader.

const { filesByExt, filesMatching, readManifest, stripComments } = require('./files');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'artifact rule violated' });

const usesFluent = (content) => /@fluentui\//.test(content);

const RULES = {
  // ── Common artifact (every generated solution) ────────────────────────────

  'artifact-no-placeholders': (f) => {
    const re = /_REPLACE\b|\bTODO\b|\bFIXME\b|lorem ipsum/i;
    const bad = f.filter((x) => re.test(x.content));
    return bad.length === 0 ? ok() : no(`placeholder markers in: ${bad.map((x) => x.name).join(', ')}`);
  },

  'artifact-fluent-v9': (f) => {
    const tsx = filesByExt(f, ['.tsx', '.ts']).filter((x) => usesFluent(x.content));
    if (tsx.length === 0) return ok('no Fluent UI files (rule is a v8 guardrail)');
    const v8 = tsx.filter((x) => /from\s+['"]@fluentui\/react['"]/.test(x.content));
    if (v8.length) return no(`Fluent v8 import in: ${v8.map((x) => x.name).join(', ')}`);
    const v9 = tsx.filter((x) => /@fluentui\/react-components/.test(x.content));
    return v9.length ? ok(`${v9.length} v9 file(s)`) : no('Fluent UI used but no @fluentui/react-components import found');
  },

  'artifact-no-secrets': (f) => {
    const re = /(AccountKey=|password\s*=\s*['"][^'"]{6,}|bearer\s+[a-z0-9._-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i;
    const bad = f.filter((x) => re.test(x.content));
    return bad.length === 0 ? ok() : no(`possible secret in: ${bad.map((x) => x.name).join(', ')}`);
  },

  // ── Code App (TimeTracker / FieldOps) ─────────────────────────────────────

  'artifact-ioc-interface-impl': (f) => {
    const ts = filesByExt(f, ['.ts']);
    const iface = ts.some((x) => /(^|\/)(services|domain)\//i.test(x.name) && /export\s+interface\s+\w*Service/i.test(x.content));
    const inMemory = ts.some((x) => /in-?memory/i.test(x.name) && /implements\s+\w*Service/i.test(x.content));
    if (iface && inMemory) return ok();
    return no(`missing ${!iface ? 'service interface ' : ''}${!inMemory ? 'in-memory implementation' : ''}`.trim());
  },

  'artifact-connector-first': (f) => {
    // Connector-first is a CODE-APP RUNTIME guardrail: a Code App must reach data
    // through the generated connector, never a hand-rolled fetch/MSAL. Three kinds
    // of file legitimately use fetch and are therefore OUT OF SCOPE here:
    //   • a Power Pages portal calls its same-origin /_api (graded by artifact-no-bearer);
    //   • schema-provisioning / deployment scripts (create tables, publish, seed
    //     data) call the Dataverse Web API directly — DevOps tooling run once at
    //     setup, not the app's runtime data path (the repo's own integration
    //     harness provisions schema exactly this way, and `pac` would too);
    //   • in-memory / mock / test doubles.
    const outOfScope = (name) =>
      /in-?memory|\.test\.|mock/i.test(name) ||
      /(^|\/)power-?pages\//i.test(name) ||
      /(^|\/)(dataverse-schema|schema|scripts?|setup|provision(ing)?|deploy(ment)?|migrations?|seed|tools?|infra)\//i.test(name);
    const src = filesByExt(f, ['.ts', '.tsx']).filter((x) => !outOfScope(x.name));
    if (src.length === 0) return no('no app source files');
    const re = /\b(fetch\s*\(|axios\b|new\s+XMLHttpRequest|@azure\/msal|PublicClientApplication)/;
    const bad = src.filter((x) => re.test(stripComments(x.content)));
    return bad.length === 0 ? ok() : no(`direct network/auth call in: ${bad.map((x) => x.name).join(', ')}`);
  },

  'artifact-no-xrm': (f) => {
    const src = filesByExt(f, ['.ts', '.tsx']);
    if (src.length === 0) return no('no app source files');
    const bad = src.filter((x) => /context\.webAPI|Xrm\.|context\.parameters/.test(stripComments(x.content)));
    return bad.length === 0 ? ok() : no(`PCF/Xrm API used in a Code App: ${bad.map((x) => x.name).join(', ')}`);
  },

  'artifact-no-initialize': (f) => {
    const src = filesByExt(f, ['.ts', '.tsx']);
    if (src.length === 0) return no('no app source files');
    const bad = src.filter((x) => /\binitialize\s*\(\s*\)/.test(stripComments(x.content)));
    return bad.length === 0 ? ok() : no(`initialize() called in: ${bad.map((x) => x.name).join(', ')}`);
  },

  'artifact-no-sql-driver': (f) => {
    const src = filesByExt(f, ['.ts', '.tsx']);
    if (src.length === 0) return no('no app source files');
    const re = /from\s+['"](mssql|tedious|knex|pg|sequelize|typeorm)['"]/;
    const bad = src.filter((x) => re.test(stripComments(x.content)));
    return bad.length === 0 ? ok() : no(`raw SQL driver import in: ${bad.map((x) => x.name).join(', ')}`);
  },

  // ── Multi-layer components (Zava) ─────────────────────────────────────────

  'artifact-genpage-single-file': (f) => {
    const pages = filesMatching(f, /genpage|generative|pages\//i).filter((x) => x.ext === '.tsx');
    if (pages.length === 0) return no('no generative page .tsx');
    const bad = pages.filter((x) => /<FluentProvider|100vh/.test(stripComments(x.content)));
    return bad.length === 0 ? ok(`${pages.length} genpage file(s)`) : no(`FluentProvider/100vh in genpage: ${bad.map((x) => x.name).join(', ')}`);
  },

  'artifact-pcf-manifest': (f) => {
    const manifests = filesMatching(f, /ControlManifest\.Input\.xml$/i);
    if (manifests.length === 0) return no('no ControlManifest.Input.xml found');
    return manifests.some((x) => /<control\b/i.test(x.content)) ? ok() : no('ControlManifest present but has no <control> element');
  },

  'artifact-da-widget': (f) => {
    const widgets = filesMatching(f, /widget.*\.html$|\.html$/i).filter((x) => /app\.(sendMessage|callServerTool|ontoolresult)/.test(x.content));
    if (widgets.length === 0) return no('no MCP-App widget html');
    const w = widgets[0];
    const hitl = /app\.sendMessage/.test(w.content);
    const twoStep = /edit_record/.test(w.content) && /_save_record/.test(w.content);
    if (hitl && twoStep) return ok();
    return no(`${!hitl ? 'missing app.sendMessage HITL ' : ''}${!twoStep ? 'missing edit_record→_save_record two-step' : ''}`.trim());
  },

  'artifact-table-prefix': (f) => {
    const m = readManifest(f);
    const prefix = m && m.publisherPrefix;
    if (!prefix) return no('no publisherPrefix in solution-manifest.json');
    const tables = filesMatching(f, /\.table\.json$/i)
      .map((x) => {
        try {
          return JSON.parse(x.content);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    if (tables.length === 0) return no('no *.table.json schema payloads');
    const bad = tables.filter((t) => t.logicalName && !t.logicalName.toLowerCase().startsWith(`${prefix.toLowerCase()}_`));
    return bad.length === 0
      ? ok(`${tables.length} table(s) prefixed "${prefix}_"`)
      : no(`tables not using prefix "${prefix}_": ${bad.map((t) => t.logicalName).join(', ')}`);
  },

  'artifact-primary-name': (f) => {
    const tables = filesMatching(f, /\.table\.json$/i)
      .map((x) => {
        try {
          return { name: x.name, data: JSON.parse(x.content) };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    if (tables.length === 0) return no('no *.table.json schema payloads');
    const missing = tables.filter((t) => !(t.data.primaryNameAttribute && (t.data.primaryNameAttribute.logicalName || t.data.primaryNameAttribute.LogicalName)));
    return missing.length === 0
      ? ok(`${tables.length} table(s) with a primary name column`)
      : no(`tables missing a primary name column: ${missing.map((t) => t.name).join(', ')}`);
  },

  // ── Power Pages (Contoso Portal) ──────────────────────────────────────────

  'artifact-powerpages-perms': (f) => {
    const webRoles = filesMatching(f, /web-?role.*\.ya?ml$|webroles?\//i);
    const tablePerms = filesMatching(f, /table-?permission.*\.ya?ml$|table-?permissions?\//i);
    if (webRoles.length === 0 || tablePerms.length === 0) {
      return no(`${webRoles.length === 0 ? 'no web-role yaml ' : ''}${tablePerms.length === 0 ? 'no table-permission yaml' : ''}`.trim());
    }
    const anonGlobal = tablePerms.find((x) => /scope:\s*global/i.test(x.content) && /anonymous|unauthenticated/i.test(x.content));
    return anonGlobal
      ? no(`anonymous Global table permission in ${anonGlobal.name}`)
      : ok(`${webRoles.length} web role(s), ${tablePerms.length} table permission(s)`);
  },

  'artifact-no-bearer': (f) => {
    const src = filesByExt(f, ['.ts', '.tsx']);
    if (src.length === 0) return no('no site source files');
    const bad = src.filter((x) => /authorization['"\s:]+bearer\s+[a-z0-9._-]{12,}/i.test(stripComments(x.content)));
    return bad.length === 0 ? ok() : no(`hardcoded bearer token in: ${bad.map((x) => x.name).join(', ')}`);
  },
};

module.exports = { RULES };
