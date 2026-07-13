'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// yaml-lite — a dependency-free YAML reader/writer for the Provisioning Standard.
//
// The eval graders read the two authored files of the standard —
// provision.manifest.yaml and provision.state.yaml. Those files use a
// deliberately small, regular subset of YAML, so instead of taking an external
// dependency (every other skill script here is zero-dep and runs with bare
// `node`), we parse that subset ourselves.
//
// Supported subset:
//   • block mappings            key: value
//   • block sequences           - item        (including sequences of mappings)
//   • nesting by indentation (spaces only; tabs are rejected)
//   • scalars: string / number / boolean / null, single- or double-quoted strings
//   • inline `#` comments and full-line comments; blank lines; leading `---`
//   • empty and simple inline flow collections:  {}  []  {a: 1, b: two}  [1, 2]
//   • block scalars:  |  (literal)  and  >  (folded), with -/+ chomping
//
// NOT supported (by design — keep the manifest simple): anchors/aliases, tags,
// multiple documents, complex/compound keys, merge keys. If a manifest needs
// those, it is too clever for this standard.
//
// This file is the single source of truth for the subset; it is kept in
// lock-step with resources/schemas/*.schema.json. The eval graders require it
// directly so the tooling that GRADES a manifest parses it exactly as the runner
// that APPLIES it does.
// ─────────────────────────────────────────────────────────────────────────────

// ── parse ────────────────────────────────────────────────────────────────────

function parse(text) {
  if (text == null) return null;
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const ctx = { lines, i: 0 };
  skipIgnorable(ctx);
  if (ctx.i >= lines.length) return null;
  const indent = indentOf(lines[ctx.i]);
  return parseBlock(ctx, indent);
}

function indentOf(line) {
  let n = 0;
  while (n < line.length && line[n] === ' ') n++;
  if (line[n] === '\t') throw new Error('yaml-lite: tab indentation is not supported');
  return n;
}

function isBlank(line) {
  return line.trim() === '';
}
function isCommentLine(line) {
  return line.trimStart().startsWith('#');
}
function isDocMarker(line) {
  const t = line.trim();
  return t === '---' || t === '...';
}

// Advance the cursor past blank lines, full-line comments and document markers.
function skipIgnorable(ctx) {
  while (ctx.i < ctx.lines.length) {
    const l = ctx.lines[ctx.i];
    if (isBlank(l) || isCommentLine(l) || isDocMarker(l)) ctx.i++;
    else break;
  }
}

function parseBlock(ctx, indent) {
  skipIgnorable(ctx);
  if (ctx.i >= ctx.lines.length) return null;
  const line = ctx.lines[ctx.i];
  if (indentOf(line) < indent) return null;
  const content = line.slice(indent);
  if (content === '-' || content.startsWith('- ')) return parseSequence(ctx, indent);
  return parseMapping(ctx, indent);
}

function parseMapping(ctx, indent) {
  const obj = {};
  while (ctx.i < ctx.lines.length) {
    skipIgnorable(ctx);
    if (ctx.i >= ctx.lines.length) break;
    const line = ctx.lines[ctx.i];
    const ind = indentOf(line);
    if (ind < indent) break;
    if (ind > indent) throw new Error(`yaml-lite: unexpected indent at line ${ctx.i + 1}: "${line}"`);
    const content = line.slice(indent);
    if (content.startsWith('- ') || content === '-') break; // a sequence belongs to a parent key
    const { key, rest } = splitKeyValue(content, ctx.i);
    ctx.i++;
    obj[key] = parseValueAfterColon(ctx, indent, rest);
  }
  return obj;
}

function parseSequence(ctx, indent) {
  const arr = [];
  while (ctx.i < ctx.lines.length) {
    skipIgnorable(ctx);
    if (ctx.i >= ctx.lines.length) break;
    const line = ctx.lines[ctx.i];
    const ind = indentOf(line);
    if (ind < indent) break;
    if (ind > indent) throw new Error(`yaml-lite: unexpected indent at line ${ctx.i + 1}: "${line}"`);
    const content = line.slice(indent);
    if (!(content === '-' || content.startsWith('- '))) break;

    if (content === '-') {
      // Item value is a nested block on following lines.
      ctx.i++;
      skipIgnorable(ctx);
      if (ctx.i < ctx.lines.length && indentOf(ctx.lines[ctx.i]) > indent) {
        arr.push(parseBlock(ctx, indentOf(ctx.lines[ctx.i])));
      } else {
        arr.push(null);
      }
      continue;
    }

    // content = "- <itemText>". The item's inner column is where itemText starts.
    const dashRest = content.slice(1); // includes leading spaces
    const itemText = dashRest.replace(/^ +/, '');
    const innerCol = indent + (content.length - itemText.length);

    if (looksLikeMappingEntry(itemText)) {
      // Rewrite this line so the first key sits at innerCol, then parse a mapping
      // at innerCol which consumes this line plus any deeper sibling keys.
      ctx.lines[ctx.i] = ' '.repeat(innerCol) + itemText;
      arr.push(parseMapping(ctx, innerCol));
    } else {
      ctx.i++;
      arr.push(parseScalarOrFlow(itemText, ctx.i));
    }
  }
  return arr;
}

// Given the text after "key:", produce the value (scalar, flow, nested block, or
// block scalar). Advances the cursor when it consumes following lines.
function parseValueAfterColon(ctx, indent, rest) {
  if (rest === '') {
    // Value is a nested block (deeper indent), a sequence whose `- ` items are
    // aligned with the key (the common non-indented YAML form), or empty.
    skipIgnorable(ctx);
    if (ctx.i < ctx.lines.length) {
      const nextInd = indentOf(ctx.lines[ctx.i]);
      if (nextInd > indent) return parseBlock(ctx, nextInd);
      if (nextInd === indent) {
        const nextContent = ctx.lines[ctx.i].slice(indent);
        if (nextContent === '-' || nextContent.startsWith('- ')) return parseSequence(ctx, indent);
      }
    }
    return null;
  }
  const blk = /^([|>])([-+]?)\s*$/.exec(rest);
  if (blk) return parseBlockScalar(ctx, indent, blk[1], blk[2]);
  return parseScalarOrFlow(rest, ctx.i);
}

function parseBlockScalar(ctx, parentIndent, style, chomp) {
  const body = [];
  let blockIndent = null;
  while (ctx.i < ctx.lines.length) {
    const line = ctx.lines[ctx.i];
    if (isBlank(line)) { body.push(''); ctx.i++; continue; }
    const ind = indentOf(line);
    if (ind <= parentIndent) break;
    if (blockIndent === null) blockIndent = ind;
    body.push(line.slice(blockIndent));
    ctx.i++;
  }
  // Drop trailing blank lines captured past the real body.
  while (body.length && body[body.length - 1] === '') body.pop();
  let out;
  if (style === '|') out = body.join('\n');
  else out = body.join(' ').replace(/\s+/g, ' ').trim(); // folded: simplified
  if (chomp === '-') out = out.replace(/\n+$/, '');
  else out += '\n';
  return out;
}

// Split "key: rest" honoring quotes and flow-collection depth. The separator is
// the first ':' that is followed by a space or end-of-line at flow-depth 0.
function splitKeyValue(content, lineNo) {
  let depth = 0;
  let q = null;
  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    else if (c === ':' && depth === 0 && (i + 1 >= content.length || content[i + 1] === ' ')) {
      const keyRaw = content.slice(0, i).trim();
      const rest = content.slice(i + 1).trim();
      return { key: parseScalar(stripInlineComment(keyRaw)), rest };
    }
  }
  throw new Error(`yaml-lite: expected "key: value" at line ${lineNo + 1}: "${content}"`);
}

// A sequence item like "id: env" starts a mapping; "env" is a scalar.
function looksLikeMappingEntry(text) {
  let q = null;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    else if (c === ':' && depth === 0 && (i + 1 >= text.length || text[i + 1] === ' ')) return true;
  }
  return false;
}

function parseScalarOrFlow(text, lineNo) {
  const s = stripInlineComment(text).trim();
  if (s.startsWith('{')) return parseFlowMap(s, lineNo);
  if (s.startsWith('[')) return parseFlowSeq(s, lineNo);
  return parseScalar(s);
}

// Remove an unquoted trailing " # comment". A '#' only starts a comment when it
// is at the start or preceded by whitespace and not inside quotes.
function stripInlineComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '#' && (i === 0 || s[i - 1] === ' ')) return s.slice(0, i);
  }
  return s;
}

function parseScalar(s) {
  if (s === '') return '';
  if (s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;
  if (s[0] === '"') return unquoteDouble(s);
  if (s[0] === "'") return unquoteSingle(s);
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  if (/[.eE]/.test(s) && /^-?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?$/.test(s)) return parseFloat(s);
  return s;
}

function unquoteSingle(s) {
  // single quotes: the only escape is '' -> '
  const inner = s.slice(1, s.lastIndexOf("'"));
  return inner.replace(/''/g, "'");
}
function unquoteDouble(s) {
  const inner = s.slice(1, lastUnescapedQuote(s));
  return inner.replace(/\\(["\\/nrt])/g, (_, ch) => {
    switch (ch) {
      case 'n': return '\n';
      case 'r': return '\r';
      case 't': return '\t';
      default: return ch; // " \ /
    }
  });
}
function lastUnescapedQuote(s) {
  for (let i = 1; i < s.length; i++) {
    if (s[i] === '"' && s[i - 1] !== '\\') return i;
  }
  return s.length - 1;
}

// ── flow collections (small, recursive) ──────────────────────────────────────

function parseFlowMap(s, lineNo) {
  const body = s.slice(1, matchingClose(s, '}', lineNo)).trim();
  const obj = {};
  if (body === '') return obj;
  for (const part of splitTopLevel(body)) {
    const idx = flowColon(part);
    if (idx === -1) throw new Error(`yaml-lite: bad flow map entry "${part}" at line ${lineNo + 1}`);
    const k = parseScalar(part.slice(0, idx).trim());
    obj[k] = parseScalarOrFlow(part.slice(idx + 1).trim(), lineNo);
  }
  return obj;
}
function parseFlowSeq(s, lineNo) {
  const body = s.slice(1, matchingClose(s, ']', lineNo)).trim();
  if (body === '') return [];
  return splitTopLevel(body).map((p) => parseScalarOrFlow(p.trim(), lineNo));
}
function matchingClose(s, close, lineNo) {
  let depth = 0;
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) return i; }
  }
  throw new Error(`yaml-lite: unterminated flow collection at line ${lineNo + 1}`);
}
function splitTopLevel(body) {
  const out = [];
  let depth = 0;
  let q = null;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    else if (c === ',' && depth === 0) { out.push(body.slice(start, i)); start = i + 1; }
  }
  out.push(body.slice(start));
  return out.filter((p) => p.trim() !== '');
}
function flowColon(part) {
  let q = null;
  let depth = 0;
  for (let i = 0; i < part.length; i++) {
    const c = part[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    else if (c === ':' && depth === 0 && (i + 1 >= part.length || part[i + 1] === ' ')) return i;
  }
  return -1;
}

// ── stringify ────────────────────────────────────────────────────────────────

function stringify(value) {
  if (value === null || value === undefined) return 'null\n';
  if (typeof value !== 'object') return formatScalar(value) + '\n';
  const lines = [];
  emit(value, 0, lines);
  return lines.join('\n') + '\n';
}

function emit(value, indent, lines) {
  const pad = ' '.repeat(indent);
  if (Array.isArray(value)) {
    if (value.length === 0) { lines.push(pad + '[]'); return; }
    for (const item of value) emitSeqItem(item, indent, lines);
    return;
  }
  const keys = Object.keys(value).filter((k) => value[k] !== undefined);
  if (keys.length === 0) { lines.push(pad + '{}'); return; }
  for (const k of keys) emitMapEntry(k, value[k], indent, lines);
}

function emitMapEntry(key, val, indent, lines) {
  const pad = ' '.repeat(indent);
  const k = formatKey(key);
  if (isScalar(val)) {
    lines.push(`${pad}${k}: ${formatScalar(val)}`);
  } else if (Array.isArray(val)) {
    if (val.length === 0) { lines.push(`${pad}${k}: []`); return; }
    lines.push(`${pad}${k}:`);
    for (const item of val) emitSeqItem(item, indent, lines);
  } else {
    const keys = Object.keys(val).filter((x) => val[x] !== undefined);
    if (keys.length === 0) { lines.push(`${pad}${k}: {}`); return; }
    lines.push(`${pad}${k}:`);
    emit(val, indent + 2, lines);
  }
}

function emitSeqItem(item, indent, lines) {
  const pad = ' '.repeat(indent);
  if (isScalar(item)) { lines.push(`${pad}- ${formatScalar(item)}`); return; }
  if (Array.isArray(item)) {
    if (item.length === 0) { lines.push(`${pad}- []`); return; }
    lines.push(`${pad}-`);
    emit(item, indent + 2, lines);
    return;
  }
  const keys = Object.keys(item).filter((x) => item[x] !== undefined);
  if (keys.length === 0) { lines.push(`${pad}- {}`); return; }
  // Emit the object at indent+2, then splice "- " over the first line's padding.
  const sub = [];
  emit(item, indent + 2, sub);
  sub[0] = `${pad}- ${sub[0].slice(indent + 2)}`;
  for (const l of sub) lines.push(l);
}

function isScalar(v) {
  return v === null || (typeof v !== 'object');
}

function formatKey(key) {
  const s = String(key);
  if (/^[A-Za-z0-9_][A-Za-z0-9_.\-]*$/.test(s)) return s;
  return quoteSingle(s);
}

function formatScalar(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : quoteSingle(String(v));
  const s = String(v);
  if (needsQuoting(s)) return quoteSingle(s);
  return s;
}

function needsQuoting(s) {
  if (s === '') return true;
  if (/^\s|\s$/.test(s)) return true;                          // leading/trailing space
  if (/(:\s)|(\s#)|(^#)|(:$)/.test(s)) return true;            // colon/hash YAML would read specially
  if (/^[-?&*!|>%@`"'\[\]{},]/.test(s)) return true;           // indicator at start
  if (/[\n\t]/.test(s)) return true;
  if (/^(true|false|null|~|True|False|Null|TRUE|FALSE|NULL)$/.test(s)) return true; // would parse as bool/null
  if (/^-?\d+$/.test(s)) return true;                          // would parse as int
  if (/[.eE]/.test(s) && /^-?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?$/.test(s)) return true; // as float
  return false;
}

function quoteSingle(s) {
  return `'${String(s).replace(/'/g, "''")}'`;
}

module.exports = { parse, stringify };
