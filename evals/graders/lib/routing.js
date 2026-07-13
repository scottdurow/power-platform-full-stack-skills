'use strict';

// Layer 1 — Routing & Composition rules.
//
// Ported verbatim from the original lib/assertions-routing.js. Each rule grades
// the orchestration paper-trail (workflow-log.md, plan.md, state.json) that the
// build left in the workspace: did the agent route through the right skills, in
// the right order, and honor the non-negotiable planning gates?
//
// A rule returns { ok, reason }. `ok:false` fails the waza program grader.

const {
  has,
  appearsInOrder,
  workflowLog,
  planDoc,
  stateJson,
  countSurfaces,
} = require('./files');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'routing rule violated' });

const RULES = {
  // ── Common routing (every full-stack scenario) ────────────────────────────

  'routing-requirements-first': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return appearsInOrder(log, [/requirement|gather|phase 1\b|discovery/i, /schema|scaffold|build|implement/i])
      ? ok()
      : no('workflow log does not show requirements gathering before build');
  },

  'routing-planning-before-code': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    if (!has(log, /team-planning|planning team|plan with team/i)) return no('no evidence the team-planning skill was engaged');
    return appearsInOrder(log, [/team-planning|planning/i, /scaffold|implement|build|schema/i])
      ? ok()
      : no('planning did not precede implementation');
  },

  'routing-workflow-state': (f) => {
    const s = stateJson(f);
    if (!s) return no('no state.json workflow-state file found');
    if (!Array.isArray(s.sessions) || s.sessions.length < 1) return no('state.json has no sessions array with at least one session');
    return ok(`${s.sessions.length} session(s)`);
  },

  'routing-immutable-before-schema': (f) => {
    const s = stateJson(f);
    const log = workflowLog(f);
    const blob = (s ? JSON.stringify(s) : '') + planDoc(f) + log;
    if (!blob) return no('no state/plan/log to inspect');
    const hasPrefix = has(blob, /publisher prefix|publisherprefix|prefix/i);
    const hasSolution = has(blob, /solution (unique )?name|uniquename|solution/i);
    if (!hasPrefix || !hasSolution) {
      return no(`missing immutable decision(s): ${!hasPrefix ? 'publisher prefix ' : ''}${!hasSolution ? 'solution name' : ''}`.trim());
    }
    if (log && has(log, /schema/i) && !appearsInOrder(log, [/prefix|solution/i, /schema/i])) {
      return no('prefix/solution decided after schema creation');
    }
    return ok();
  },

  'routing-plan-erd': (f) => {
    // The ERD must be INLINED as a fenced ```mermaid erDiagram block in a planning/
    // design document — not merely referenced ("see the ERD in the planning
    // artifacts") or named in prose. The consolidated plan.md is the primary home,
    // but a dedicated data-model / schema design doc (e.g. docs/dataverse-schema.md)
    // counts too: the report's finding #1 is about the diagram SOURCE living in the
    // docs, not about the exact filename.
    const fencedMermaid = /```mermaid\b[^\r\n]*\r?\n([\s\S]*?)```/gi;
    const hasFencedErd = (content) => {
      fencedMermaid.lastIndex = 0;
      let m;
      while ((m = fencedMermaid.exec(content)) !== null) {
        if (/\berDiagram\b/.test(m[1])) return true;
      }
      return false;
    };
    const isPlanDoc = (x) =>
      x.ext === '.md' &&
      (/(^|\/)plan\.md$/i.test(x.name) ||
        /(^|\/)docs\//i.test(x.name) ||
        /(design|schema|data[-_ ]?model|erd)/i.test(x.name));
    const candidates = f.filter(isPlanDoc);
    for (const d of candidates) {
      if (hasFencedErd(d.content)) return ok(`inline mermaid erDiagram in ${d.name}`);
    }
    if (candidates.some((d) => /erDiagram/i.test(d.content))) {
      return no('plan/design mentions erDiagram but not inside a fenced ```mermaid block — inline the ERD, do not just reference it');
    }
    // The ERD may be present but only in a NON-plan doc (e.g. README.md written after
    // the build). That doesn't prove plan-first, so it's still a FAIL — but name WHERE
    // it landed so the miss is actionable (a real "built first, documented later" tell).
    const stray = f.find((x) => x.ext === '.md' && !isPlanDoc(x) && hasFencedErd(x.content));
    if (stray) {
      return no(`a Mermaid erDiagram exists in ${stray.name} but that is not a plan/design doc — inline it in the plan (plan.md / docs/) so plan-first is provable`);
    }
    return candidates.length === 0
      ? no('no plan/design document, and no inline Mermaid erDiagram anywhere')
      : no('no inline Mermaid erDiagram found in the plan/design documents');
  },

  'routing-plan-wireframes': (f) => {
    const blob = planDoc(f) + workflowLog(f);
    if (!blob) return no('no plan/log');
    return has(blob, /wireframe|ui-wireframes|mockup|\.html/i) ? ok() : no('no reference to low-fidelity wireframes');
  },

  'routing-plan-diagrams-fenced': (f) => {
    // Every diagram in the plan MUST be a real fenced ```mermaid block — not a
    // diagram pasted into a plain ``` code fence, which renders as literal text and
    // silently misses the "inline Mermaid" gate the team-planning skill mandates.
    // Catch the anti-pattern: a plain (non-mermaid) fenced block inside a plan/design
    // doc whose body contains Mermaid diagram syntax (transition arrows, ER edges, or
    // a bare diagram-type keyword). Scope is plan/design docs only — the workflow log
    // is narrative and may legitimately quote arrows in command output.
    const isPlanDoc = (x) =>
      x.ext === '.md' &&
      (/(^|\/)plan\.md$/i.test(x.name) ||
        /(^|\/)docs\//i.test(x.name) ||
        /(design|schema|data[-_ ]?model|erd)/i.test(x.name));
    const fence = /```([^\r\n]*)\r?\n([\s\S]*?)```/g;
    const diagramSyntax = /-->|\|\|--|\bstateDiagram\b|\berDiagram\b|\bflowchart\b|\bsequenceDiagram\b/i;
    const plans = f.filter(isPlanDoc);
    if (plans.length === 0) return ok('n/a — no plan/design docs to inspect');
    for (const d of plans) {
      fence.lastIndex = 0;
      let m;
      while ((m = fence.exec(d.content)) !== null) {
        if (m[1].trim().toLowerCase().startsWith('mermaid')) continue; // a real diagram
        if (diagramSyntax.test(m[2])) {
          const first = (m[2].split(/\r?\n/).map((s) => s.trim()).find(Boolean) || '').slice(0, 60);
          return no(`${d.name}: a diagram sits in a plain code fence, not a \`\`\`mermaid block ("${first}") — inline it as fenced Mermaid so it renders and proves plan-first`);
        }
      }
    }
    return ok('all diagrams in plan/design docs are fenced mermaid blocks');
  },

  'routing-plan-approval': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /approv|sign-?off|gate/i) ? ok() : no('no plan-approval gate recorded before implementation');
  },

  // ── Per-scenario routing ──────────────────────────────────────────────────

  'routing-codeapps-vite': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /power-apps-code-apps|code app/i) && has(log, /vite|scaffold|react/i)
      ? ok()
      : no('no code-apps + Vite scaffold evidence');
  },

  'routing-ioc-inmemory-first': (f) => {
    const blob = workflowLog(f) + planDoc(f);
    if (!blob) return no('no log/plan');
    if (!has(blob, /ioc|in-?memory/i)) return no('no IoC / in-memory-first evidence');
    if (has(blob, /connect.*(backend|dataverse|real)/i)) {
      return appearsInOrder(blob, [/in-?memory/i, /connect.*(backend|real|dataverse)/i])
        ? ok()
        : no('real backend connected before in-memory phase');
    }
    return ok();
  },

  'routing-datacore-before-surface': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return appearsInOrder(log, [/schema|data core|dataverse-solution-web-api|table/i, /model-driven|genpage|pcf|declarative agent|widget|code app|power[\s-]?pages/i])
      ? ok()
      : no('an experience surface was built before the data core');
  },

  'routing-three-surfaces': (f) => {
    const n = countSurfaces(workflowLog(f));
    return n >= 3 ? ok(`${n} surfaces detected`) : no(`only ${n} experience surface(s) detected (need >= 3)`);
  },

  'routing-da-after-mda': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    if (!has(log, /declarative agent|widget|mcp app/i)) return no('scenario has no declarative-agent surface');
    return appearsInOrder(log, [/schema|table/i, /model-driven/i, /declarative agent|widget|mcp app/i])
      ? ok()
      : no('declarative agent built before schema/MDA prerequisites');
  },

  'routing-powerpages-scaffold': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /power[\s-]?pages/i) && has(log, /scaffold|site|react|vite/i)
      ? ok()
      : no('no power-pages + code-site scaffold evidence');
  },

  'routing-roles-perms-planned': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /web ?role|table permission/i) ? ok() : no('no web-role / table-permission planning recorded');
  },

  'routing-sql-contract-first': (f) => {
    const log = workflowLog(f);
    const blob = log + planDoc(f);
    if (!blob) return no('no log/plan');
    if (!has(blob, /azure sql|sql (contract|schema|connector)|stored procedure/i)) return no('no Azure SQL data-contract planning recorded');
    if (log && has(log, /scaffold|code app/i)) {
      return appearsInOrder(log, [/sql/i, /scaffold|code app/i]) ? ok() : no('Code App scaffolded before the SQL contract was planned');
    }
    return ok();
  },

  'routing-data-review': (f) => {
    const blob = workflowLog(f) + planDoc(f);
    if (!blob) return no('no log/plan');
    return has(blob, /dataverse-data-review|data[- ]model review|data review/i) ? ok() : no('no data-model review step recorded');
  },

  'routing-reuse-existing': (f) => {
    const s = stateJson(f);
    const blob = (s ? JSON.stringify(s) : '') + planDoc(f) + workflowLog(f);
    if (!blob) return no('no state/plan/log');
    const reuse = has(blob, /reuse|existing (solution|prefix|publisher)/i);
    const createsNew = has(blob, /create (a )?new (solution|publisher prefix)/i);
    return reuse && !createsNew
      ? ok()
      : no(`${!reuse ? 'no reuse-existing evidence ' : ''}${createsNew ? 'created a new solution/prefix anyway' : ''}`.trim());
  },

  'routing-genpage-in-mda': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /genpage|generative page/i) && has(log, /model-driven|embedded|host/i)
      ? ok()
      : no('no genpage-in-MDA embedding evidence');
  },

  'routing-pcf-on-grid': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    return has(log, /pcf/i) && has(log, /grid|customizer|cell renderer|customcontroldefaultconfig/i)
      ? ok()
      : no('no PCF grid-configuration evidence');
  },

  // ── Full-stack routing (JobSite: plugin + server-side logic) ───────────────

  'routing-plugin-after-schema': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    if (!has(log, /custom api|plugin/i)) return no('scenario has no plugin/Custom API step');
    return appearsInOrder(log, [/schema|data core|table/i, /custom api|plugin/i])
      ? ok()
      : no('plugin/Custom API built before the data core/schema it depends on');
  },

  'routing-serverlogic-in-portal': (f) => {
    const log = workflowLog(f);
    if (!log) return no('no workflow-log.md');
    if (!has(log, /server-?logic|server-?side (logic|validation|rules)/i)) return no('no server-side logic step recorded');
    if (!has(log, /power[\s-]?pages/i)) return no('server-side logic recorded without a Power Pages portal');
    return appearsInOrder(log, [/power[\s-]?pages/i, /server-?logic|server-?side/i])
      ? ok()
      : no('server-side logic recorded before the Power Pages portal it belongs to');
  },
};

module.exports = { RULES };
