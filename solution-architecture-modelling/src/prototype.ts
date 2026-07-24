// Prototype contract parser (HTML parsing).
import type { Dict } from "./core.js";

const MARKERS = ["data-screen-id", "data-action-id", "data-state-id"] as const;
type Marker = (typeof MARKERS)[number];

export interface PrototypeContract {
  elements: Record<Marker, Record<string, Dict[]>>;
}

const RAWTEXT_TAGS = new Set(["script", "style"]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
};

function decodeCharrefs(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body: string) => {
    if (body[0] === "#") {
      const codePoint = body[1] === "x" || body[1] === "X"
        ? parseInt(body.slice(2), 16)
        : parseInt(body.slice(1), 10);
      if (Number.isFinite(codePoint)) {
        try {
          return String.fromCodePoint(codePoint);
        } catch {
          return match;
        }
      }
      return match;
    }
    return body in NAMED_ENTITIES ? NAMED_ENTITIES[body] : match;
  });
}

// Scans HTML start tags (including self-closing) and returns their attribute maps.
// Mirrors HTMLParser(convert_charrefs=True): lowercases attribute names, decodes charrefs
// in values, treats <script>/<style> content as raw text.
function parseStartTags(source: string): Dict[] {
  const tags: Dict[] = [];
  let i = 0;
  const length = source.length;
  while (i < length) {
    const lt = source.indexOf("<", i);
    if (lt === -1) break;
    if (source.startsWith("<!--", lt)) {
      const end = source.indexOf("-->", lt + 4);
      i = end === -1 ? length : end + 3;
      continue;
    }
    if (source[lt + 1] === "!" || source[lt + 1] === "?") {
      const end = source.indexOf(">", lt + 1);
      i = end === -1 ? length : end + 1;
      continue;
    }
    if (source[lt + 1] === "/") {
      const end = source.indexOf(">", lt + 1);
      i = end === -1 ? length : end + 1;
      continue;
    }
    const nameMatch = /^<([a-zA-Z][^\s/>]*)/.exec(source.slice(lt));
    if (!nameMatch) {
      i = lt + 1;
      continue;
    }
    const tagName = nameMatch[1].toLowerCase();
    let cursor = lt + nameMatch[0].length;
    const attributes: Dict = {};
    while (cursor < length) {
      // skip whitespace
      while (cursor < length && /\s/.test(source[cursor])) cursor++;
      if (cursor >= length) break;
      const ch = source[cursor];
      if (ch === ">") { cursor++; break; }
      if (ch === "/" && source[cursor + 1] === ">") { cursor += 2; break; }
      if (ch === "/") { cursor++; continue; }
      // attribute name
      const attrNameMatch = /^[^\s/=>]+/.exec(source.slice(cursor));
      if (!attrNameMatch) { cursor++; continue; }
      const attrName = attrNameMatch[0].toLowerCase();
      cursor += attrNameMatch[0].length;
      while (cursor < length && /\s/.test(source[cursor])) cursor++;
      let attrValue = "";
      if (source[cursor] === "=") {
        cursor++;
        while (cursor < length && /\s/.test(source[cursor])) cursor++;
        const quote = source[cursor];
        if (quote === '"' || quote === "'") {
          const end = source.indexOf(quote, cursor + 1);
          attrValue = end === -1 ? source.slice(cursor + 1) : source.slice(cursor + 1, end);
          cursor = end === -1 ? length : end + 1;
        } else {
          const valMatch = /^[^\s>]*/.exec(source.slice(cursor));
          attrValue = valMatch ? valMatch[0] : "";
          cursor += attrValue.length;
        }
        attrValue = decodeCharrefs(attrValue);
      }
      if (!(attrName in attributes)) attributes[attrName] = attrValue;
    }
    tags.push(attributes);
    i = cursor;
    if (RAWTEXT_TAGS.has(tagName)) {
      const closing = source.toLowerCase().indexOf(`</${tagName}`, i);
      i = closing === -1 ? length : closing;
    }
  }
  return tags;
}

export function prototypeContract(source: string): PrototypeContract {
  const elements: Record<Marker, Record<string, Dict[]>> = {
    "data-screen-id": {},
    "data-action-id": {},
    "data-state-id": {},
  };
  for (const attributes of parseStartTags(source)) {
    for (const marker of MARKERS) {
      const value = attributes[marker];
      if (value) {
        (elements[marker][value] ??= []).push(attributes);
      }
    }
  }
  return { elements };
}
