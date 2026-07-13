'use strict';

// Loads the post-execution workspace that waza hands to a `program` grader via
// the WAZA_WORKSPACE_DIR environment variable, and exposes the same file-query
// and text helpers the checks are written against.
//
// In STATIC mode (executor: mock) the workspace contains the reference fixture
// files listed in the task's `inputs.files`. In LIVE mode (executor:
// copilot-sdk) it contains whatever the agent actually produced. The rules are
// identical in both cases — they only ever see "a tree of files".

const fs = require('fs');
const path = require('path');

// Recursively load every file under the workspace into { name, ext, content },
// where `name` is the POSIX-style path relative to the workspace root.
function loadWorkspace(wsDir) {
  const root = wsDir || process.env.WAZA_WORKSPACE_DIR || process.cwd();
  const out = [];
  const walk = (dir, base) => {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const abs = path.join(dir, e.name);
      const rel = base ? `${base}/${e.name}` : e.name;
      if (e.isDirectory()) {
        walk(abs, rel);
      } else {
        let content = '';
        try {
          content = fs.readFileSync(abs, 'utf8');
        } catch {
          content = '';
        }
        out.push({ name: rel, ext: path.extname(e.name).toLowerCase(), content });
      }
    }
  };
  walk(root, '');
  return out;
}

// Parse the solution inventory a capture step writes for a reference solution.
function readManifest(files) {
  const f = files.find((x) => /(^|\/)solution-manifest\.json$/i.test(x.name));
  if (!f) return null;
  try {
    return JSON.parse(f.content);
  } catch {
    return null;
  }
}

// Read the first file whose relative path matches a regex, or '' if none.
function readMatching(files, re) {
  const f = files.find((x) => re.test(x.name));
  return f ? f.content : '';
}

function filesByExt(files, exts) {
  const set = new Set(exts.map((e) => e.toLowerCase()));
  return files.filter((f) => set.has(f.ext));
}

function filesMatching(files, re) {
  return files.filter((f) => re.test(f.name));
}

// Case-insensitive substring OR regex test against a text blob.
function has(text, pattern) {
  if (typeof text !== 'string' || !text) return false;
  if (pattern instanceof RegExp) return pattern.test(text);
  return text.toLowerCase().includes(String(pattern).toLowerCase());
}

// Index of the first match of `pattern` in `text`, or -1 (for ordering checks).
function indexOf(text, pattern) {
  if (typeof text !== 'string' || !text) return -1;
  if (pattern instanceof RegExp) {
    const m = pattern.exec(text);
    return m ? m.index : -1;
  }
  return text.toLowerCase().indexOf(String(pattern).toLowerCase());
}

// True when EVERY pattern appears AND they appear in the given order.
function appearsInOrder(text, patterns) {
  let cursor = 0;
  for (const p of patterns) {
    const slice = text.slice(cursor);
    const i = indexOf(slice, p);
    if (i === -1) return false;
    cursor += i + 1;
  }
  return true;
}

// The routing paper-trail documents, read by relative-path match.
function doc(files, re) {
  const f = files.find((x) => re.test(x.name));
  return f ? f.content : '';
}

function workflowLog(files) {
  return doc(files, /(^|\/)workflow-log\.md$/i);
}

function planDoc(files) {
  return doc(files, /(^|\/)plan\.md$/i);
}

function stateJson(files) {
  const raw = doc(files, /(^|\/)state\.json$/i);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Experience-surface keywords a routing log may use to prove a layer was built.
const SURFACE_KEYS = {
  'model-driven app': /model-driven app|dataverse-solution-web-api.*(form|view|sitemap)|ui-forms|ui-views|ui-app-modules/i,
  'generative page': /generative page|power-apps-genpage|genpage/i,
  'pcf control': /pcf|power-apps-pcf|controlmanifest/i,
  'declarative agent': /declarative agent|power-apps-declarative-agent|mcp app|m365 copilot/i,
  'power pages portal': /power pages|power-pages/i,
  'code app': /code app|power-apps-code-apps/i,
};

function countSurfaces(text) {
  if (!text) return 0;
  return Object.values(SURFACE_KEYS).filter((re) => re.test(text)).length;
}

// Strip comments so a "forbidden token" check doesn't fire on a comment that
// merely NAMES the forbidden API. Removes block, HTML, and `//` line comments —
// but not `//` inside a URL (`https://`), which is preceded by a colon.
function stripComments(content) {
  return String(content)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

module.exports = {
  loadWorkspace,
  readManifest,
  readMatching,
  filesByExt,
  filesMatching,
  has,
  indexOf,
  appearsInOrder,
  stripComments,
  doc,
  workflowLog,
  planDoc,
  stateJson,
  SURFACE_KEYS,
  countSurfaces,
};
