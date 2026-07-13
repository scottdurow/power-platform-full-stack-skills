'use strict';

// Layer 3 — Solution assembly rules.
//
// Ported verbatim from the original lib/assertions-solution.js. Each rule grades
// the WHOLE assembled solution against the reference architecture — one governed
// data core surrounded by the right experience surfaces — by reading the
// solution-manifest.json inventory the build wrote:
//   { solutionUniqueName, publisherPrefix, dataCore, tables[], surfaces[] }
// where each surface = { type, name, reads[], writes[] }.
//
// A rule returns { ok, reason }. `ok:false` fails the waza program grader.
// Shape-dependent rules read args (--shape, --min-surfaces) from the CLI.

const { readManifest } = require('./files');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'solution rule violated' });

const RULES = {
  // ── Common solution (every assembled solution) ────────────────────────────

  'solution-single-prefix': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    if (!m.publisherPrefix) return no('solution manifest has no publisherPrefix');
    const bad = (m.tables || []).filter((t) => !String(t).toLowerCase().startsWith(`${m.publisherPrefix.toLowerCase()}_`));
    return bad.length === 0 ? ok(`prefix "${m.publisherPrefix}"`) : no(`tables not sharing prefix "${m.publisherPrefix}_": ${bad.join(', ')}`);
  },

  'solution-no-orphan': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const tables = new Set((m.tables || []).map((t) => String(t).toLowerCase()));
    if (tables.size === 0) return no('manifest lists no tables');
    const orphans = (m.surfaces || []).filter((s) => {
      const reads = (s.reads || []).map((t) => String(t).toLowerCase());
      return reads.length === 0 || !reads.some((t) => tables.has(t));
    });
    return orphans.length === 0
      ? ok(`${(m.surfaces || []).length} surface(s) bound to the data core`)
      : no(`orphan surface(s): ${orphans.map((s) => s.type).join(', ')}`);
  },

  'solution-shape': (f, args) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const shape = args.shape;
    if (!shape) return no('no --shape provided');
    const surfaceTypes = new Set((m.surfaces || []).map((s) => s.type));

    if (shape === 'code-app') {
      return surfaceTypes.has('code-app') && surfaceTypes.size === 1
        ? ok('single code-app surface')
        : no(`expected a single code-app surface, got: ${[...surfaceTypes].join(', ') || 'none'}`);
    }
    if (shape === 'multi-layer-mda') {
      const min = Number(args.minSurfaces || 3);
      return surfaceTypes.has('model-driven-app') && surfaceTypes.size >= min
        ? ok(`${surfaceTypes.size} surfaces incl. model-driven-app`)
        : no(`expected a model-driven-app + >=${min} surfaces, got: ${[...surfaceTypes].join(', ') || 'none'}`);
    }
    if (shape === 'power-pages') {
      return surfaceTypes.has('power-pages') && surfaceTypes.size === 1
        ? ok('single power-pages surface')
        : no(`expected a single power-pages surface, got: ${[...surfaceTypes].join(', ') || 'none'}`);
    }
    if (shape === 'data-core') {
      return (m.surfaces || []).length === 0 && (m.tables || []).length >= 1
        ? ok(`${(m.tables || []).length} table(s), no experience surface`)
        : no(`expected tables and no surfaces, got surfaces: ${[...surfaceTypes].join(', ') || 'none'}`);
    }
    if (shape === 'component') {
      return (m.surfaces || []).length >= 1
        ? ok(`${(m.surfaces || []).length} component surface(s)`)
        : no('expected at least one component surface bound to the data core');
    }
    if (shape === 'full-stack') {
      const min = Number(args.minSurfaces || 2);
      const hasCore = (m.tables || []).length >= 1 && (m.dataCore === 'dataverse' || m.dataCore === 'hybrid');
      const hasCodeApp = surfaceTypes.has('code-app');
      const hasPortal = surfaceTypes.has('power-pages');
      const hasPlugin = (m.plugins || []).length >= 1;
      const hasServerLogic = (m.serverLogic || []).length >= 1;
      return hasCore && hasCodeApp && hasPortal && surfaceTypes.size >= min && hasPlugin && hasServerLogic
        ? ok('full-stack: data core + code-app + power-pages + plugin + server-logic')
        : no(`expected data core + code-app + power-pages + plugin + server-logic; got surfaces=[${[...surfaceTypes].join(', ') || 'none'}], plugins=${(m.plugins || []).length}, serverLogic=${(m.serverLogic || []).length}`);
    }
    return no(`unknown shape "${shape}"`);
  },

  // ── Per-scenario solution ─────────────────────────────────────────────────

  'solution-codeapp-dataverse': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const types = (m.surfaces || []).map((s) => s.type);
    const single = types.length === 1 && types[0] === 'code-app';
    const dv = m.dataCore === 'dataverse' || m.dataCore === 'hybrid';
    return single && dv ? ok() : no(`${!single ? `surfaces=${JSON.stringify(types)} ` : ''}${!dv ? `dataCore=${m.dataCore}` : ''}`.trim());
  },

  'solution-codeapp-sql': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const types = (m.surfaces || []).map((s) => s.type);
    const single = types.length === 1 && types[0] === 'code-app';
    const sql = m.dataCore === 'azure-sql' || m.dataCore === 'hybrid';
    return single && sql ? ok(`code-app over ${m.dataCore}`) : no(`${!single ? `surfaces=${JSON.stringify(types)} ` : ''}${!sql ? `dataCore=${m.dataCore} (expected azure-sql)` : ''}`.trim());
  },

  'solution-powerpages': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const surfaces = m.surfaces || [];
    const single = surfaces.length === 1 && surfaces[0].type === 'power-pages';
    const bound = single && (surfaces[0].reads || []).length > 0;
    return single && bound ? ok() : no(`expected a single, data-bound power-pages surface, got: ${JSON.stringify(surfaces.map((s) => s.type))}`);
  },

  'solution-datacore-only': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const noSurfaces = (m.surfaces || []).length === 0;
    const hasTables = (m.tables || []).length >= 1;
    return noSurfaces && hasTables ? ok(`${m.tables.length} table(s)`) : no(`expected tables + no surfaces; tables=${(m.tables || []).length}, surfaces=${(m.surfaces || []).length}`);
  },

  'solution-component-bound': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const surfaces = m.surfaces || [];
    if (surfaces.length === 0) return no('no component surface declared');
    const tables = new Set((m.tables || []).map((t) => String(t).toLowerCase()));
    const bound = surfaces.every((s) => (s.reads || []).some((t) => tables.has(String(t).toLowerCase())));
    return bound ? ok(`${surfaces.length} component(s) bound`) : no('a component reads no table in the data core');
  },

  'solution-multilayer': (f) => {
    const m = readManifest(f);
    if (!m) return no('no solution-manifest.json');
    const types = new Set((m.surfaces || []).map((s) => s.type));
    const wanted = ['model-driven-app', 'generative-page', 'pcf-control', 'declarative-agent'];
    const present = wanted.filter((w) => types.has(w));
    return present.length >= 3 ? ok(`surfaces present: ${present.join(', ')}`) : no(`only ${present.length} of the expected surfaces present: ${present.join(', ') || 'none'}`);
  },
};

module.exports = { RULES };
