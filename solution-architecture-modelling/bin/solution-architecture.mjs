#!/usr/bin/env node
import { createRequire as __sa_createRequire } from 'node:module';
import { fileURLToPath as __sa_fileURLToPath } from 'node:url';
import { dirname as __sa_dirname } from 'node:path';
const require = __sa_createRequire(import.meta.url);
const __filename = __sa_fileURLToPath(import.meta.url);
const __dirname = __sa_dirname(__filename);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar2(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap2;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar2;
    exports.isSeq = isSeq2;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path9) {
      const ctrl = callVisitor(key, node, visitor, path9);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path9, ctrl);
        return visit_(key, ctrl, visitor, path9);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path9 = Object.freeze(path9.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path9);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path9 = Object.freeze(path9.concat(node));
          const ck = visit_("key", node.key, visitor, path9);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path9);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path9) {
      const ctrl = await callVisitor(key, node, visitor, path9);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path9, ctrl);
        return visitAsync_(key, ctrl, visitor, path9);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path9 = Object.freeze(path9.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path9);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path9 = Object.freeze(path9.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path9);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path9);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path9) {
      if (typeof visitor === "function")
        return visitor(key, node, path9);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path9);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path9);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path9);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path9);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path9);
      return void 0;
    }
    function replaceNode(key, path9, node) {
      const parent = path9[path9.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const { anchors: anchors2, doc, maxAliasCount } = ctx;
        const source = this.resolve(doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        let data = anchors2.get(source);
        if (!data) {
          toJS.toJS(source, null, ctx);
          data = anchors2.get(source);
        }
        if (data?.res === void 0) {
          const msg = "This should not happen: Alias anchor was not resolved?";
          throw new ReferenceError(msg);
        }
        if (maxAliasCount >= 0) {
          data.count += 1;
          if (data.aliasCount === 0)
            data.aliasCount = getAliasCount(doc, source, anchors2);
          if (data.count * data.aliasCount > maxAliasCount) {
            const msg = "Excessive alias count indicates a resource exhaustion attack";
            throw new ReferenceError(msg);
          }
        }
        return data.res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path9, value) {
      let v = value;
      for (let i = path9.length - 1; i >= 0; --i) {
        const k = path9[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path9) => path9 == null || typeof path9 === "object" && !!path9[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path9, value) {
        if (isEmptyPath(path9))
          this.add(value);
        else {
          const [key, ...rest] = path9;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path9) {
        const [key, ...rest] = path9;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path9, keepScalar) {
        const [key, ...rest] = path9;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path9) {
        const [key, ...rest] = path9;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path9, value) {
        const [key, ...rest] = path9;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str += "\\x" + code.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path9, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path9, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path9) {
        if (Collection.isEmptyPath(path9)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path9) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path9, keepScalar) {
        if (Collection.isEmptyPath(path9))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path9, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path9) {
        if (Collection.isEmptyPath(path9))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path9) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path9, value) {
        if (Collection.isEmptyPath(path9)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path9), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path9, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap2 = fc.start.source === "{";
      const fcName = isMap2 ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap2 ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap2 && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap2 && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap2 && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap2) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap2 ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return foldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return foldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function foldLines(source) {
      let first, line;
      try {
        first = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
        line = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
      } catch {
        first = /(.*?)[ \t]*\r?\n/sy;
        line = /[ \t]*(.*?)[ \t]*\r?\n/sy;
      }
      let match = first.exec(source);
      if (!match)
        return source;
      let res = match[1];
      let sep = " ";
      let pos = first.lastIndex;
      line.lastIndex = pos;
      while (match = line.exec(source)) {
        if (match[1] === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + match[1];
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path9) => {
      let item = cst;
      for (const [field, index] of path9) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path9) => {
      const parent = visit.itemAtPath(cst, path9.slice(0, -1));
      const field = path9[path9.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path9, item, visitor) {
      let ctrl = visitor(item, path9);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path9.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path9);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path9) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar2 = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar2;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter2 = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter2;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs10 = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs10, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs10);
              } else {
                Object.assign(it, { key: fs10, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs10 = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs10, sep: [] });
              else if (it.sep)
                this.stack.push(fs10);
              else
                Object.assign(it, { key: fs10, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument2(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument2(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument2;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
      }
      return new _Code(code);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str;
    function addCodeArg(code, arg) {
      if (arg instanceof _Code)
        code.push(...arg._items);
      else if (arg instanceof Name)
        code.push(arg);
      else
        code.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix) {
        return new code_1.Name(this._newName(prefix));
      }
      _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
      }
      _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
          throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return this._names[prefix] = { prefix, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
      }
      getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
          if (name.scopePath === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return (0, code_1._)`${scopeName}${name.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
          if (name.value === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return name.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
          const vs = values[prefix];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
          vs.forEach((name) => {
            if (nameSet.has(name))
              return;
            nameSet.set(name, UsedValueState.Started);
            let c = valueCode(name);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
              code = (0, code_1._)`${code}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name);
            }
            nameSet.set(name, UsedValueState.Completed);
          });
        }
        return code;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code) {
        super();
        this.code = code;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i].optimizeNodes();
          if (Array.isArray(n))
            nodes.splice(i, 1, ...n);
          else if (n)
            nodes[i] = n;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i];
          if (n.optimizeNames(names, constants))
            continue;
          subtractNames(names, n.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code += "else " + this.else.render(opts);
        return code;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
          code += this.catch.render(opts);
        if (this.finally)
          code += this.finally.render(opts);
        return code;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix) {
        return this._scope.name(prefix);
      }
      // reserves unique name in the external scope
      scopeName(prefix) {
        return this._extScope.name(prefix);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
        vs.add(name);
        return name;
      }
      getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
          if (code.length > 1)
            code.push(",");
          code.push(key);
          if (key !== value || this.opts.es5) {
            code.push(":");
            (0, code_1.addCodeArg)(code, value);
          }
        }
        code.push("}");
        return new code_1._Code(code);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name, (0, code_1._)`${arr}[${i}]`);
            forBody(name);
          });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
          this.code(body).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n = 1) {
        while (n-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || N2 && n instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n) {
        const c = constants[n.str];
        if (c === void 0 || names[n.str] !== 1)
          return n;
        delete names[n.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash = {};
      for (const item of arr)
        hash[item] = true;
      return hash;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema) {
      if (typeof schema == "boolean")
        return schema;
      if (Object.keys(schema).length === 0)
        return true;
      checkUnknownRules(it, schema);
      return !schemaHasRules(schema, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema === "boolean")
        return;
      const rules = self.RULES.keywords;
      for (const key in schema) {
        if (!rules[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema, rules) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (rules[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema, RULES) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
      if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
          return schema;
        if (typeof schema == "string")
          return (0, codegen_1._)`${schema}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str) {
      return unescapeJsonPointer(decodeURIComponent(str));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str) {
      return encodeURIComponent(escapeJsonPointer(str));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str) {
      if (typeof str == "number")
        return `${str}`;
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str) {
      return str.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type;
    (function(Type2) {
      Type2[Type2["Num"] = 0] = "Num";
      Type2[Type2["Str"] = 1] = "Str";
    })(Type || (exports.Type = Type = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/ajv/dist/compile/errors.js
var require_errors2 = __commonJS({
  "node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema, validateName } = it;
      if (schema === false) {
        falseSchemaError(it, false);
      } else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema } = it;
      if (schema === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema, self }, type) {
      const group = self.RULES.types[type];
      return group && group !== true && shouldUseGroup(schema, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema, group) {
      return group.rules.some((rule) => shouldUseRule(schema, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema, rule) {
      var _a;
      return schema[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema) {
      const types = getJSONTypes(schema.type);
      const hasNull = types.includes("null");
      if (hasNull) {
        if (schema.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types.length && schema.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
          types.push("null");
      }
      return types;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types.every(rules_1.isJSONType))
        return types;
      throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types, opts.coerceTypes);
      const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types, coerceTypes) {
      return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types = (0, util_1.toHash)(dataTypes);
      if (types.array && types.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types.number)
        delete types.integer;
      for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema }) => `must be ${schema}`,
      params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._)`{type: ${schema}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it
      };
    }
  }
});

// node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema, keyword, it } = cxt;
      if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
      const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors2();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate2 = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate2);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema) : st === "object" ? schema && typeof schema == "object" && !Array.isArray(schema) : typeof schema == st || allowUndefined && typeof schema == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema, "", schema);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema && typeof schema == "object" && !Array.isArray(schema)) {
        pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema) {
          var sch = schema[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema);
          }
        }
        post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str) {
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema, limit = true) {
      if (typeof schema == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema);
      if (!limit)
        return false;
      return countKeys(schema) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema) {
      for (const key in schema) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema) {
      let count = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema, baseId) {
      if (typeof schema == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors2();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema, opts) {
      const schId = typeof schema == "object" && schema[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema, self }) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema, gen, opts } = it;
      if (opts.$comment && schema.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
      schemaKeywords(it, types, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema, errSchemaPath, opts, self } = it;
      if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema, opts } = it;
      if (schema.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
      const msg = schema.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types, typeErrors, errsCount) {
      const { gen, schema, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types.length === 1 && types[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types) {
      if (!types.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
      }
      types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules = it.self.RULES.all;
      for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type } = rule.definition;
          if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append, errorPaths);
      }
      _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments = jsonPointer.split("/");
      for (const segment of segments) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
          schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate2 = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate2 });
        validate2.errors = null;
        validate2.schema = sch.schema;
        validate2.schemaEnv = sch;
        if (sch.$async)
          validate2.$async = true;
        if (this.opts.code.source === true) {
          validate2.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate2.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate2.source)
            validate2.source.evaluated = (0, codegen_1.stringify)(validate2.evaluated);
        }
        sch.validate = validate2;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve2.call(this, root, ref);
      if (_sch === void 0) {
        const schema = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema)
          _sch = new SchemaEnv({ schema, schemaId, root, baseId });
      }
      if (_sch === void 0)
        return;
      return root.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve2(root, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
    }
    function resolveSchema(root, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
      if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema, root }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
          return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema = partSchema;
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema, schemaId, root, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[\da-z\-._~!$&'()*+,;=:@/]$/iu);
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (code === 48) {
          continue;
        }
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function consumeIsZone(buffer) {
      buffer.length = 0;
      return true;
    }
    function consumeHextets(buffer, address, output) {
      if (buffer.length) {
        const hex = stringArrayToHexStripped(buffer);
        if (hex !== "") {
          address.push(hex);
        } else {
          output.error = true;
          return false;
        }
        buffer.length = 0;
      }
      return true;
    }
    function getIPV6(input) {
      let tokenCount = 0;
      const output = { error: false, address: "", zone: "" };
      const address = [];
      const buffer = [];
      let endipv6Encountered = false;
      let endIpv6 = false;
      let consume = consumeHextets;
      for (let i = 0; i < input.length; i++) {
        const cursor = input[i];
        if (cursor === "[" || cursor === "]") {
          continue;
        }
        if (cursor === ":") {
          if (endipv6Encountered === true) {
            endIpv6 = true;
          }
          if (!consume(buffer, address, output)) {
            break;
          }
          if (++tokenCount > 7) {
            output.error = true;
            break;
          }
          if (i > 0 && input[i - 1] === ":") {
            endipv6Encountered = true;
          }
          address.push(":");
          continue;
        } else if (cursor === "%") {
          if (!consume(buffer, address, output)) {
            break;
          }
          consume = consumeIsZone;
        } else {
          buffer.push(cursor);
          continue;
        }
      }
      if (buffer.length) {
        if (consume === consumeIsZone) {
          output.zone = buffer.join("");
        } else if (endIpv6) {
          address.push(buffer.join(""));
        } else {
          address.push(stringArrayToHexStripped(buffer));
        }
      }
      output.address = address.join("");
      return output;
    }
    function normalizeIPv6(host) {
      if (findToken(host, ":") < 2) {
        return { host, isIPV6: false };
      }
      const ipv6 = getIPV6(host);
      if (!ipv6.error) {
        let newHost = ipv6.address;
        let escapedHost = ipv6.address;
        if (ipv6.zone) {
          newHost += "%" + ipv6.zone;
          escapedHost += "%25" + ipv6.zone;
        }
        return { host: newHost, isIPV6: true, escapedHost };
      } else {
        return { host, isIPV6: false };
      }
    }
    function findToken(str, token) {
      let ind = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === token) ind++;
      }
      return ind;
    }
    function removeDotSegments(path9) {
      let input = path9;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(input[i])) {
          output += input[i];
        } else {
          output += escape(input[i]);
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(component.userinfo);
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = unescape(component.host);
        if (!isIPv4(host)) {
          const ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        uriTokens.push(":");
        uriTokens.push(String(component.port));
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      escapePreservingEscapes,
      removeDotSegments,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-.:;=@]|%[\da-f]{2})+)/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const [path9, query] = wsComponent.resourceName.split("?");
        wsComponent.path = path9 && path9 !== "/" ? path9 : void 0;
        wsComponent.query = query;
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches) {
        const scheme = options.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options.nid}:${nss}`;
      options.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, escapePreservingEscapes, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    function normalize(uri, options) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve2(baseURI, relativeURI, options) {
      const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
      const resolved = resolveComponent(parse(baseURI, schemelessOptions), parse(relativeURI, schemelessOptions), schemelessOptions, true);
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base, relative, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse(serialize(base, options), options);
        relative = parse(serialize(relative, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative.scheme) {
        target.scheme = relative.scheme;
        target.userinfo = relative.userinfo;
        target.host = relative.host;
        target.port = relative.port;
        target.path = removeDotSegments(relative.path || "");
        target.query = relative.query;
      } else {
        if (relative.userinfo !== void 0 || relative.host !== void 0 || relative.port !== void 0) {
          target.userinfo = relative.userinfo;
          target.host = relative.host;
          target.port = relative.port;
          target.path = removeDotSegments(relative.path || "");
          target.query = relative.query;
        } else {
          if (!relative.path) {
            target.path = base.path;
            if (relative.query !== void 0) {
              target.query = relative.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative.path[0] === "/") {
              target.path = removeDotSegments(relative.path);
            } else {
              if ((base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0) && !base.path) {
                target.path = "/" + relative.path;
              } else if (!base.path) {
                target.path = relative.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative.path;
              }
              target.path = removeDotSegments(target.path);
            }
            target.query = relative.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative.fragment;
      return target;
    }
    function equal(uriA, uriB, options) {
      const normalizedA = normalizeComparableURI(uriA, options);
      const normalizedB = normalizeComparableURI(uriB, options);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA.toLowerCase() === normalizedB.toLowerCase();
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options = Object.assign({}, opts);
      const uriTokens = [];
      const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options);
      if (component.path !== void 0) {
        if (!options.skipEscape) {
          component.path = escapePreservingEscapes(component.path);
          if (component.scheme !== void 0) {
            component.path = component.path.split("%3A").join(":");
          }
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options.reference !== "suffix" && component.scheme) {
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = removeDotSegments(s);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", component.query);
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", component.fragment);
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    function getParseError(parsed, matches) {
      if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function parseWithStatus(uri, opts) {
      const options = Object.assign({}, opts);
      const parsed = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let isIP = false;
      if (options.reference === "suffix") {
        if (options.scheme) {
          uri = options.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed.scheme = matches[1];
        parsed.userinfo = matches[3];
        parsed.host = matches[4];
        parsed.port = parseInt(matches[5], 10);
        parsed.path = matches[6] || "";
        parsed.query = matches[7];
        parsed.fragment = matches[8];
        if (isNaN(parsed.port)) {
          parsed.port = matches[5];
        }
        const parseError = getParseError(parsed, matches);
        if (parseError !== void 0) {
          parsed.error = parsed.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed.host) {
          const ipv4result = isIPv4(parsed.host);
          if (ipv4result === false) {
            const ipv6result = normalizeIPv6(parsed.host);
            parsed.host = ipv6result.host.toLowerCase();
            isIP = ipv6result.isIPV6;
          } else {
            isIP = true;
          }
        }
        if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
          parsed.reference = "same-document";
        } else if (parsed.scheme === void 0) {
          parsed.reference = "relative";
        } else if (parsed.fragment === void 0) {
          parsed.reference = "absolute";
        } else {
          parsed.reference = "uri";
        }
        if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
          parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
        if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport)) {
          if (parsed.host && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
            try {
              parsed.host = new URL("http://" + parsed.host).hostname;
            } catch (e) {
              parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
            }
          }
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (uri.indexOf("%") !== -1) {
            if (parsed.scheme !== void 0) {
              parsed.scheme = unescape(parsed.scheme);
            }
            if (parsed.host !== void 0) {
              parsed.host = reescapeHostDelimiters(unescape(parsed.host), isIP);
            }
          }
          if (parsed.path) {
            parsed.path = normalizePathEncoding(parsed.path);
          }
          if (parsed.fragment) {
            try {
              parsed.fragment = encodeURI(decodeURIComponent(parsed.fragment));
            } catch {
              parsed.error = parsed.error || "URI malformed";
            }
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed, options);
        }
      } else {
        parsed.error = parsed.error || "URI can not be parsed.";
      }
      return { parsed, malformedAuthorityOrPort };
    }
    function parse(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed, malformedAuthorityOrPort } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort ? uri : serialize(parsed, opts),
        malformedAuthorityOrPort
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri === "string") {
        const { normalized, malformedAuthorityOrPort } = normalizeStringWithStatus(uri, opts);
        return malformedAuthorityOrPort ? void 0 : normalized;
      }
      if (typeof uri === "object") {
        return serialize(uri, opts);
      }
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve: resolve2,
      resolveComponent,
      equal,
      serialize,
      parse
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str, flags) => new RegExp(str, flags);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = /* @__PURE__ */ Object.create(null);
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema)) {
          for (const sch of schema)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema === "object") {
          const { schemaId } = this.opts;
          id = schema[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
          return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments)
            keywords = keywords[seg];
          for (const key in rules) {
            const rule = rules[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema = keywords[key];
            if ($data && schema)
              keywords[key] = schemaOrData(schema);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
          id = schema[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv.ValidationError = validation_error_1.default;
    Ajv.MissingRefError = ref_error_1.default;
    exports.default = Ajv;
    function checkOptions(checkOpts, options, msg, log = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
          this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
          this.addFormat(name, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema) {
      return { anyOf: [schema, $dataRef] };
    }
  }
});

// node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source) {
        const errs = (0, codegen_1._)`${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var util_1 = require_util();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
          const { regExp } = it.opts.code;
          const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
          const valid = gen.let("valid");
          gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
          cxt.fail$data((0, codegen_1._)`!${valid}`);
        } else {
          const regExp = (0, code_1.usePattern)(cxt, schema);
          cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
          return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || schema && typeof schema == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
          return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema === false) {
            deleteAdditional(key);
            return;
          }
          if (schema === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
      params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema = it.schema[keyword];
      return schema !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema);
    }
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js
var require_dynamicAnchor = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/dynamicAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicAnchor = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicAnchor",
      schemaType: "string",
      code: (cxt) => dynamicAnchor(cxt, cxt.schema)
    };
    function dynamicAnchor(cxt, anchor) {
      const { gen, it } = cxt;
      it.schemaEnv.root.dynamicAnchors[anchor] = true;
      const v = (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`;
      const validate2 = it.errSchemaPath === "#" ? it.validateName : _getValidate(cxt);
      gen.if((0, codegen_1._)`!${v}`, () => gen.assign(v, validate2));
    }
    exports.dynamicAnchor = dynamicAnchor;
    function _getValidate(cxt) {
      const { schemaEnv, schema, self } = cxt.it;
      const { root, baseId, localRefs, meta } = schemaEnv.root;
      const { schemaId } = self.opts;
      const sch = new compile_1.SchemaEnv({ schema, schemaId, root, baseId, localRefs, meta });
      compile_1.compileSchema.call(self, sch);
      return (0, ref_1.getValidate)(cxt, sch);
    }
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js
var require_dynamicRef = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.dynamicRef = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var ref_1 = require_ref();
    var def = {
      keyword: "$dynamicRef",
      schemaType: "string",
      code: (cxt) => dynamicRef(cxt, cxt.schema)
    };
    function dynamicRef(cxt, ref) {
      const { gen, keyword, it } = cxt;
      if (ref[0] !== "#")
        throw new Error(`"${keyword}" only supports hash fragment reference`);
      const anchor = ref.slice(1);
      if (it.allErrors) {
        _dynamicRef();
      } else {
        const valid = gen.let("valid", false);
        _dynamicRef(valid);
        cxt.ok(valid);
      }
      function _dynamicRef(valid) {
        if (it.schemaEnv.root.dynamicAnchors[anchor]) {
          const v = gen.let("_v", (0, codegen_1._)`${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`);
          gen.if(v, _callRef(v, valid), _callRef(it.validateName, valid));
        } else {
          _callRef(it.validateName, valid)();
        }
      }
      function _callRef(validate2, valid) {
        return valid ? () => gen.block(() => {
          (0, ref_1.callRef)(cxt, validate2);
          gen.let(valid, true);
        }) : () => (0, ref_1.callRef)(cxt, validate2);
      }
    }
    exports.dynamicRef = dynamicRef;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js
var require_recursiveAnchor = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/recursiveAnchor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var util_1 = require_util();
    var def = {
      keyword: "$recursiveAnchor",
      schemaType: "boolean",
      code(cxt) {
        if (cxt.schema)
          (0, dynamicAnchor_1.dynamicAnchor)(cxt, "");
        else
          (0, util_1.checkStrictMode)(cxt.it, "$recursiveAnchor: false is ignored");
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js
var require_recursiveRef = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/recursiveRef.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicRef_1 = require_dynamicRef();
    var def = {
      keyword: "$recursiveRef",
      schemaType: "string",
      code: (cxt) => (0, dynamicRef_1.dynamicRef)(cxt, cxt.schema)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/dynamic/index.js
var require_dynamic = __commonJS({
  "node_modules/ajv/dist/vocabularies/dynamic/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dynamicAnchor_1 = require_dynamicAnchor();
    var dynamicRef_1 = require_dynamicRef();
    var recursiveAnchor_1 = require_recursiveAnchor();
    var recursiveRef_1 = require_recursiveRef();
    var dynamic = [dynamicAnchor_1.default, dynamicRef_1.default, recursiveAnchor_1.default, recursiveRef_1.default];
    exports.default = dynamic;
  }
});

// node_modules/ajv/dist/vocabularies/validation/dependentRequired.js
var require_dependentRequired = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/dependentRequired.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentRequired",
      type: "object",
      schemaType: "object",
      error: dependencies_1.error,
      code: (cxt) => (0, dependencies_1.validatePropertyDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js
var require_dependentSchemas = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/dependentSchemas.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependencies_1 = require_dependencies();
    var def = {
      keyword: "dependentSchemas",
      type: "object",
      schemaType: "object",
      code: (cxt) => (0, dependencies_1.validateSchemaDeps)(cxt)
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitContains.js
var require_limitContains = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitContains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["maxContains", "minContains"],
      type: "array",
      schemaType: "number",
      code({ keyword, parentSchema, it }) {
        if (parentSchema.contains === void 0) {
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "contains" is ignored`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/next.js
var require_next = __commonJS({
  "node_modules/ajv/dist/vocabularies/next.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dependentRequired_1 = require_dependentRequired();
    var dependentSchemas_1 = require_dependentSchemas();
    var limitContains_1 = require_limitContains();
    var next = [dependentRequired_1.default, dependentSchemas_1.default, limitContains_1.default];
    exports.default = next;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js
var require_unevaluatedProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var error = {
      message: "must NOT have unevaluated properties",
      params: ({ params }) => (0, codegen_1._)`{unevaluatedProperty: ${params.unevaluatedProperty}}`
    };
    var def = {
      keyword: "unevaluatedProperties",
      type: "object",
      schemaType: ["boolean", "object"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, props } = it;
        if (props instanceof codegen_1.Name) {
          gen.if((0, codegen_1._)`${props} !== true`, () => gen.forIn("key", data, (key) => gen.if(unevaluatedDynamic(props, key), () => unevaluatedPropCode(key))));
        } else if (props !== true) {
          gen.forIn("key", data, (key) => props === void 0 ? unevaluatedPropCode(key) : gen.if(unevaluatedStatic(props, key), () => unevaluatedPropCode(key)));
        }
        it.props = true;
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function unevaluatedPropCode(key) {
          if (schema === false) {
            cxt.setParams({ unevaluatedProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (!(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            cxt.subschema({
              keyword: "unevaluatedProperties",
              dataProp: key,
              dataPropType: util_1.Type.Str
            }, valid);
            if (!allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          }
        }
        function unevaluatedDynamic(evaluatedProps, key) {
          return (0, codegen_1._)`!${evaluatedProps} || !${evaluatedProps}[${key}]`;
        }
        function unevaluatedStatic(evaluatedProps, key) {
          const ps = [];
          for (const p in evaluatedProps) {
            if (evaluatedProps[p] === true)
              ps.push((0, codegen_1._)`${key} !== ${p}`);
          }
          return (0, codegen_1.and)(...ps);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js
var require_unevaluatedItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/unevaluatedItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "unevaluatedItems",
      type: "array",
      schemaType: ["boolean", "object"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        const items = it.items || 0;
        if (items === true)
          return;
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        if (schema === false) {
          cxt.setParams({ len: items });
          cxt.fail((0, codegen_1._)`${len} > ${items}`);
        } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
          const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items}`);
          gen.if((0, codegen_1.not)(valid), () => validateItems(valid, items));
          cxt.ok(valid);
        }
        it.items = true;
        function validateItems(valid, from) {
          gen.forRange("i", from, len, (i) => {
            cxt.subschema({ keyword: "unevaluatedItems", dataProp: i, dataPropType: util_1.Type.Num }, valid);
            if (!it.allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/unevaluated/index.js
var require_unevaluated = __commonJS({
  "node_modules/ajv/dist/vocabularies/unevaluated/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var unevaluatedProperties_1 = require_unevaluatedProperties();
    var unevaluatedItems_1 = require_unevaluatedItems();
    var unevaluated = [unevaluatedProperties_1.default, unevaluatedItems_1.default];
    exports.default = unevaluated;
  }
});

// node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/ajv/dist/vocabularies/draft2020.js
var require_draft2020 = __commonJS({
  "node_modules/ajv/dist/vocabularies/draft2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var dynamic_1 = require_dynamic();
    var next_1 = require_next();
    var unevaluated_1 = require_unevaluated();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft2020Vocabularies = [
      dynamic_1.default,
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(true),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary,
      next_1.default,
      unevaluated_1.default
    ];
    exports.default = draft2020Vocabularies;
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required }) {
            return Array.isArray(required) && required.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/schema.json
var require_schema4 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/schema.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/schema",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true,
        "https://json-schema.org/draft/2020-12/vocab/applicator": true,
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true,
        "https://json-schema.org/draft/2020-12/vocab/validation": true,
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true,
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true,
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Core and Validation specifications meta-schema",
      allOf: [
        { $ref: "meta/core" },
        { $ref: "meta/applicator" },
        { $ref: "meta/unevaluated" },
        { $ref: "meta/validation" },
        { $ref: "meta/meta-data" },
        { $ref: "meta/format-annotation" },
        { $ref: "meta/content" }
      ],
      type: ["object", "boolean"],
      $comment: "This meta-schema also defines keywords that have appeared in previous drafts in order to prevent incompatible extensions as they remain in common use.",
      properties: {
        definitions: {
          $comment: '"definitions" has been replaced by "$defs".',
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          deprecated: true,
          default: {}
        },
        dependencies: {
          $comment: '"dependencies" has been split and replaced by "dependentSchemas" and "dependentRequired" in order to serve their differing semantics.',
          type: "object",
          additionalProperties: {
            anyOf: [{ $dynamicRef: "#meta" }, { $ref: "meta/validation#/$defs/stringArray" }]
          },
          deprecated: true,
          default: {}
        },
        $recursiveAnchor: {
          $comment: '"$recursiveAnchor" has been replaced by "$dynamicAnchor".',
          $ref: "meta/core#/$defs/anchorString",
          deprecated: true
        },
        $recursiveRef: {
          $comment: '"$recursiveRef" has been replaced by "$dynamicRef".',
          $ref: "meta/core#/$defs/uriReferenceString",
          deprecated: true
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json
var require_applicator2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/applicator.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/applicator",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/applicator": true
      },
      $dynamicAnchor: "meta",
      title: "Applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        prefixItems: { $ref: "#/$defs/schemaArray" },
        items: { $dynamicRef: "#meta" },
        contains: { $dynamicRef: "#meta" },
        additionalProperties: { $dynamicRef: "#meta" },
        properties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependentSchemas: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" },
          default: {}
        },
        propertyNames: { $dynamicRef: "#meta" },
        if: { $dynamicRef: "#meta" },
        then: { $dynamicRef: "#meta" },
        else: { $dynamicRef: "#meta" },
        allOf: { $ref: "#/$defs/schemaArray" },
        anyOf: { $ref: "#/$defs/schemaArray" },
        oneOf: { $ref: "#/$defs/schemaArray" },
        not: { $dynamicRef: "#meta" }
      },
      $defs: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $dynamicRef: "#meta" }
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json
var require_unevaluated2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/unevaluated.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/unevaluated",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/unevaluated": true
      },
      $dynamicAnchor: "meta",
      title: "Unevaluated applicator vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        unevaluatedItems: { $dynamicRef: "#meta" },
        unevaluatedProperties: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json
var require_content = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/content.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/content",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/content": true
      },
      $dynamicAnchor: "meta",
      title: "Content vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        contentEncoding: { type: "string" },
        contentMediaType: { type: "string" },
        contentSchema: { $dynamicRef: "#meta" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json
var require_core3 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/core.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/core",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/core": true
      },
      $dynamicAnchor: "meta",
      title: "Core vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        $id: {
          $ref: "#/$defs/uriReferenceString",
          $comment: "Non-empty fragments not allowed.",
          pattern: "^[^#]*#?$"
        },
        $schema: { $ref: "#/$defs/uriString" },
        $ref: { $ref: "#/$defs/uriReferenceString" },
        $anchor: { $ref: "#/$defs/anchorString" },
        $dynamicRef: { $ref: "#/$defs/uriReferenceString" },
        $dynamicAnchor: { $ref: "#/$defs/anchorString" },
        $vocabulary: {
          type: "object",
          propertyNames: { $ref: "#/$defs/uriString" },
          additionalProperties: {
            type: "boolean"
          }
        },
        $comment: {
          type: "string"
        },
        $defs: {
          type: "object",
          additionalProperties: { $dynamicRef: "#meta" }
        }
      },
      $defs: {
        anchorString: {
          type: "string",
          pattern: "^[A-Za-z_][-A-Za-z0-9._]*$"
        },
        uriString: {
          type: "string",
          format: "uri"
        },
        uriReferenceString: {
          type: "string",
          format: "uri-reference"
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json
var require_format_annotation = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/format-annotation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/format-annotation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/format-annotation": true
      },
      $dynamicAnchor: "meta",
      title: "Format vocabulary meta-schema for annotation results",
      type: ["object", "boolean"],
      properties: {
        format: { type: "string" }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json
var require_meta_data = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/meta-data.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/meta-data",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/meta-data": true
      },
      $dynamicAnchor: "meta",
      title: "Meta-data vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        deprecated: {
          type: "boolean",
          default: false
        },
        readOnly: {
          type: "boolean",
          default: false
        },
        writeOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json
var require_validation2 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/meta/validation.json"(exports, module) {
    module.exports = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "https://json-schema.org/draft/2020-12/meta/validation",
      $vocabulary: {
        "https://json-schema.org/draft/2020-12/vocab/validation": true
      },
      $dynamicAnchor: "meta",
      title: "Validation vocabulary meta-schema",
      type: ["object", "boolean"],
      properties: {
        type: {
          anyOf: [
            { $ref: "#/$defs/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/$defs/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        const: true,
        enum: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/$defs/nonNegativeInteger" },
        minLength: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        maxItems: { $ref: "#/$defs/nonNegativeInteger" },
        minItems: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        maxContains: { $ref: "#/$defs/nonNegativeInteger" },
        minContains: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 1
        },
        maxProperties: { $ref: "#/$defs/nonNegativeInteger" },
        minProperties: { $ref: "#/$defs/nonNegativeIntegerDefault0" },
        required: { $ref: "#/$defs/stringArray" },
        dependentRequired: {
          type: "object",
          additionalProperties: {
            $ref: "#/$defs/stringArray"
          }
        }
      },
      $defs: {
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          $ref: "#/$defs/nonNegativeInteger",
          default: 0
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      }
    };
  }
});

// node_modules/ajv/dist/refs/json-schema-2020-12/index.js
var require_json_schema_2020_12 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-2020-12/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var metaSchema = require_schema4();
    var applicator = require_applicator2();
    var unevaluated = require_unevaluated2();
    var content = require_content();
    var core = require_core3();
    var format = require_format_annotation();
    var metadata = require_meta_data();
    var validation = require_validation2();
    var META_SUPPORT_DATA = ["/properties"];
    function addMetaSchema2020($data) {
      ;
      [
        metaSchema,
        applicator,
        unevaluated,
        content,
        core,
        with$data(this, format),
        metadata,
        with$data(this, validation)
      ].forEach((sch) => this.addMetaSchema(sch, void 0, false));
      return this;
      function with$data(ajv, sch) {
        return $data ? ajv.$dataMetaSchema(sch, META_SUPPORT_DATA) : sch;
      }
    }
    exports.default = addMetaSchema2020;
  }
});

// node_modules/ajv/dist/2020.js
var require__ = __commonJS({
  "node_modules/ajv/dist/2020.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv2020 = void 0;
    var core_1 = require_core();
    var draft2020_1 = require_draft2020();
    var discriminator_1 = require_discriminator();
    var json_schema_2020_12_1 = require_json_schema_2020_12();
    var META_SCHEMA_ID = "https://json-schema.org/draft/2020-12/schema";
    var Ajv2020 = class extends core_1.default {
      constructor(opts = {}) {
        super({
          ...opts,
          dynamicRef: true,
          next: true,
          unevaluated: true
        });
      }
      _addVocabularies() {
        super._addVocabularies();
        draft2020_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        const { $data, meta } = this.opts;
        if (!meta)
          return;
        json_schema_2020_12_1.default.call(this, $data);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv2020 = Ajv2020;
    module.exports = exports = Ajv2020;
    module.exports.Ajv2020 = Ajv2020;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv2020;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate2, compare) {
      return { validate: validate2, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv;
    module.exports = exports = Ajv;
    module.exports.Ajv = Ajv;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/ajv-formats/dist/limit.js
var require_limit = __commonJS({
  "node_modules/ajv-formats/dist/limit.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatLimitDefinition = void 0;
    var ajv_1 = require_ajv();
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      formatMaximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      formatMinimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      formatExclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      formatExclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`should be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    exports.formatLimitDefinition = {
      keyword: Object.keys(KWDs),
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, keyword, it } = cxt;
        const { opts, self } = it;
        if (!opts.validateFormats)
          return;
        const fCxt = new ajv_1.KeywordCxt(it, self.RULES.all.format.definition, "format");
        if (fCxt.$data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fmt = gen.const("fmt", (0, codegen_1._)`${fmts}[${fCxt.schemaCode}]`);
          cxt.fail$data((0, codegen_1.or)((0, codegen_1._)`typeof ${fmt} != "object"`, (0, codegen_1._)`${fmt} instanceof RegExp`, (0, codegen_1._)`typeof ${fmt}.compare != "function"`, compareCode(fmt)));
        }
        function validateFormat() {
          const format = fCxt.schema;
          const fmtDef = self.formats[format];
          if (!fmtDef || fmtDef === true)
            return;
          if (typeof fmtDef != "object" || fmtDef instanceof RegExp || typeof fmtDef.compare != "function") {
            throw new Error(`"${keyword}": format "${format}" does not define "compare" function`);
          }
          const fmt = gen.scopeValue("formats", {
            key: format,
            ref: fmtDef,
            code: opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(format)}` : void 0
          });
          cxt.fail$data(compareCode(fmt));
        }
        function compareCode(fmt) {
          return (0, codegen_1._)`${fmt}.compare(${data}, ${schemaCode}) ${KWDs[keyword].fail} 0`;
        }
      },
      dependencies: ["format"]
    };
    var formatLimitPlugin = (ajv) => {
      ajv.addKeyword(exports.formatLimitDefinition);
      return ajv;
    };
    exports.default = formatLimitPlugin;
  }
});

// node_modules/ajv-formats/dist/index.js
var require_dist2 = __commonJS({
  "node_modules/ajv-formats/dist/index.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var formats_1 = require_formats();
    var limit_1 = require_limit();
    var codegen_1 = require_codegen();
    var fullName = new codegen_1.Name("fullFormats");
    var fastName = new codegen_1.Name("fastFormats");
    var formatsPlugin = (ajv, opts = { keywords: true }) => {
      if (Array.isArray(opts)) {
        addFormats(ajv, opts, formats_1.fullFormats, fullName);
        return ajv;
      }
      const [formats, exportName] = opts.mode === "fast" ? [formats_1.fastFormats, fastName] : [formats_1.fullFormats, fullName];
      const list = opts.formats || formats_1.formatNames;
      addFormats(ajv, list, formats, exportName);
      if (opts.keywords)
        (0, limit_1.default)(ajv);
      return ajv;
    };
    formatsPlugin.get = (name, mode = "full") => {
      const formats = mode === "fast" ? formats_1.fastFormats : formats_1.fullFormats;
      const f = formats[name];
      if (!f)
        throw new Error(`Unknown format "${name}"`);
      return f;
    };
    function addFormats(ajv, list, fs10, exportName) {
      var _a;
      var _b;
      (_a = (_b = ajv.opts.code).formats) !== null && _a !== void 0 ? _a : _b.formats = (0, codegen_1._)`require("ajv-formats/dist/formats").${exportName}`;
      for (const f of list)
        ajv.addFormat(f, fs10[f]);
    }
    module.exports = exports = formatsPlugin;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = formatsPlugin;
  }
});

// src/cli.ts
import fs9 from "node:fs";
import path8 from "node:path";
import { EOL as EOL3 } from "node:os";
import { pathToFileURL } from "node:url";

// src/core.ts
import crypto from "node:crypto";
import fs2 from "node:fs";

// src/paths.ts
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
function findRoot() {
  const start = path.dirname(fileURLToPath(import.meta.url));
  let dir = start;
  for (let i = 0; i < 10; i += 1) {
    if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return start;
}
var ROOT = findRoot();
var SCHEMA_PATH = path.join(ROOT, "semantic-model.schema.json");
var PACKAGE_JSON_PATH = path.join(ROOT, "package.json");

// src/core.ts
function sha256Hex(content) {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}
function safe(value) {
  let out = "";
  for (const character of String(value)) {
    out += /[\p{L}\p{N}]/u.test(character) || character === "_" ? character : "_";
  }
  return out;
}
function esc(value) {
  return String(value).replace(/"/g, "'").replace(/\n/g, " ");
}
function short(value, limit = 100) {
  const collapsed = String(value).split(/\s+/).filter((part) => part.length > 0).join(" ");
  return collapsed.length <= limit ? collapsed : collapsed.slice(0, limit - 1) + "\u2026";
}
var PyFloat = class {
  constructor(value) {
    this.value = value;
  }
};
function pyFloat(value) {
  return new PyFloat(value);
}
function pyFloatRepr(value) {
  if (!Number.isFinite(value)) {
    return Number.isNaN(value) ? "NaN" : value > 0 ? "Infinity" : "-Infinity";
  }
  if (Number.isInteger(value)) return `${value}.0`;
  return String(value);
}
var PYFLOAT_SENTINEL_PREFIX = "@PF:";
var PYFLOAT_SENTINEL_SUFFIX = "";
var PYFLOAT_SENTINEL_RE = /"\\u0001@PF:([0-9eE.+\-]+)\\u0001"/g;
function pyStringify(value, indent) {
  const json = JSON.stringify(
    value,
    (_key, item) => item instanceof PyFloat ? PYFLOAT_SENTINEL_PREFIX + pyFloatRepr(item.value) + PYFLOAT_SENTINEL_SUFFIX : item,
    indent
  );
  return json.replace(PYFLOAT_SENTINEL_RE, "$1");
}
function canonicalize(value) {
  if (value === null || value === void 0 || typeof value !== "object") return value;
  if (value instanceof PyFloat) return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const out = {};
  for (const key of Object.keys(value).sort()) {
    out[key] = canonicalize(value[key]);
  }
  return out;
}
function canonicalDigest(value) {
  return sha256Hex(pyStringify(canonicalize(value)));
}
function toolVersion() {
  if (!fs2.existsSync(PACKAGE_JSON_PATH)) return "unknown";
  const parsed = JSON.parse(fs2.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  return String(parsed.version ?? "unknown");
}
function browserRevision(payload, profileDocument) {
  return canonicalDigest({
    payload,
    profile: profileDocument ?? {}
  });
}
function schemaFields(schema) {
  const out = {};
  for (const field of schema.fields ?? []) {
    if (field && field.id) out[field.id] = field;
  }
  return out;
}
function criterionId(criterion) {
  return criterion && typeof criterion === "object" ? criterion.id ?? null : null;
}
function criterionStatement(criterion) {
  if (criterion && typeof criterion === "object") return String(criterion.statement ?? "");
  return String(criterion);
}
function dependencyOrder(records) {
  const byId = {};
  for (const record of records) byId[record.id] = record;
  const indegree = {};
  for (const id of Object.keys(byId)) indegree[id] = 0;
  const dependants = {};
  for (const record of records) {
    for (const dependency of record.dependsOn ?? []) {
      if (dependency in byId) {
        indegree[record.id] += 1;
        (dependants[dependency] ??= []).push(record.id);
      }
    }
  }
  const queue = Object.keys(indegree).filter((id) => indegree[id] === 0).sort();
  const ordered = [];
  while (queue.length) {
    const recordId = queue.shift();
    ordered.push(byId[recordId]);
    for (const dependant of [...dependants[recordId] ?? []].sort()) {
      indegree[dependant] -= 1;
      if (indegree[dependant] === 0) queue.push(dependant);
    }
  }
  const cyclic = Object.keys(indegree).filter((id) => indegree[id] > 0).sort();
  return { ordered, cyclic };
}
function selectorTargets(selector, attribute, recordId) {
  if (!selector) return false;
  const match = /^\[([A-Za-z0-9_-]+)=(?:"([^"]+)"|'([^']+)')\]$/.exec(selector.trim());
  if (!match) return false;
  return match[1] === attribute && (match[2] ?? match[3]) === recordId;
}

// src/constants.ts
var ARRAYS = [
  "stakeholders",
  "concerns",
  "requirements",
  "capabilities",
  "journeys",
  "triggers",
  "scenarios",
  "stateModels",
  "components",
  "relationships",
  "realizations",
  "dataSchemas",
  "choiceSets",
  "dataFlows",
  "prototypes",
  "uiScreens",
  "storyboards",
  "boundaries",
  "crossings",
  "businessUnits",
  "securityRoles",
  "teams",
  "views",
  "decisions",
  "references",
  "assumptions",
  "risks",
  "qualityScenarios",
  "fitnessChecks",
  "deploymentSettings",
  "contracts",
  "accessRules",
  "testCases",
  "implementationArtifacts",
  "workItems",
  "legacyExceptions",
  "validationRules"
];
var SUPPORTED_VIEW_TYPES = /* @__PURE__ */ new Set([
  "planTraceability",
  "solutionContext",
  "solutionOverview",
  "capabilityResponsibility",
  "runtimeSequence",
  "technologyTraceability",
  "logicDeterminism",
  "dataModel",
  "dataverseErd",
  "dataFlow",
  "scenarioStoryboard",
  "focusedComponentDetail",
  "deployment",
  "securityBoundary"
]);
var PROBABILISTIC_COMPONENT_TYPES = /* @__PURE__ */ new Set([
  "copilotStudioAgent",
  "aiBuilderPrompt",
  "aiClassifier",
  "foundryAgent",
  "foundryModel",
  "foundryPromptFlow"
]);
var BUILT_IN_VALIDATION_RULES = /* @__PURE__ */ new Set([
  "actor-only-raci",
  "choice-set-integrity",
  "complete-stage-realization",
  "data-flow-schema",
  "dataverse-erd-completeness",
  "dataverse-key-integrity",
  "dataverse-table-schema-bijection",
  "dynamic-trigger-lineage",
  "external-contract-safety",
  "mermaid-view-mapping",
  "no-prohibited-platforms",
  "no-single-item-folders",
  "overview-readable",
  "prototype-storyboard-trace",
  "relationship-field-integrity",
  "scenario-accountability",
  "security-crossing-completeness",
  "stage-requirement-trace",
  "storyboard-stage-completeness",
  "technology-policy",
  "technology-purpose-trace",
  "technology-rationale",
  "view-connectivity",
  "view-reference-integrity"
]);
var ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
var LEGACY_KEYS = /* @__PURE__ */ new Set([
  "uml",
  "umlAlignment",
  "umlMapping",
  "umlMappings",
  "plantuml",
  "puml"
]);
var DATAVERSE_FIELD_TYPES = /* @__PURE__ */ new Set([
  "guid",
  "string",
  "multiline",
  "email",
  "boolean",
  "integer",
  "decimal",
  "money",
  "date",
  "datetime",
  "choice",
  "choices",
  "lookup",
  "customer",
  "owner",
  "file",
  "image",
  "json"
]);
var GENERATED_TABLE_MARKDOWN_HEADER = "<!-- markdownlint-disable MD033 MD060 -->\n\n";

// src/model.ts
var import_yaml = __toESM(require_dist(), 1);
import fs3 from "node:fs";
import path2 from "node:path";
import { EOL } from "node:os";
function parseYaml(content) {
  try {
    const value = (0, import_yaml.parse)(content, { version: "1.1", merge: true, uniqueKeys: true });
    return value ?? {};
  } catch (error) {
    if (error && error.code === "DUPLICATE_KEY" && Array.isArray(error.pos)) {
      const start = error.pos[0];
      let end = start;
      while (end < content.length && content[end] !== ":" && content[end] !== "\n" && content[end] !== "\r") {
        end += 1;
      }
      const key = content.slice(start, end).trim();
      throw new Error(`while constructing a mapping
found duplicate key '${key}'`);
    }
    throw error;
  }
}
function readYaml(filePath) {
  return parseYaml(fs3.readFileSync(filePath, "utf8"));
}
function writeYaml(filePath, data) {
  fs3.mkdirSync(path2.dirname(filePath), { recursive: true });
  const text = (0, import_yaml.stringify)(data, { lineWidth: 120, sortMapEntries: false });
  fs3.writeFileSync(filePath, EOL === "\n" ? text : text.replace(/\n/g, EOL), "utf8");
}
function isRelativeTo(child, parent) {
  const rel = path2.relative(parent, child);
  return rel === "" || !rel.startsWith("..") && !path2.isAbsolute(rel);
}
function resolveContainedPath(root, base, relativePath, label) {
  if (path2.isAbsolute(relativePath)) {
    throw new Error(`${label} must use a relative path inside ${path2.resolve(root)}: ${relativePath}`);
  }
  const trustedRoot = path2.resolve(root);
  const resolved = path2.resolve(base, relativePath);
  if (!isRelativeTo(resolved, trustedRoot)) {
    throw new Error(`${label} escapes trusted root ${trustedRoot}: ${relativePath}`);
  }
  return resolved;
}
function readProfileDocument(modelDir, semantic) {
  const profilePath = semantic.profile?.path;
  if (!profilePath) return { profile: {} };
  const resolved = resolveContainedPath(modelDir, modelDir, profilePath, "profile path");
  if (!fs3.existsSync(resolved) || !fs3.statSync(resolved).isFile()) {
    throw new Error(`Missing profile ${resolved}`);
  }
  return readYaml(resolved);
}
function resolvePrototypePath(modelDir, uri) {
  return resolveContainedPath(path2.dirname(modelDir), modelDir, uri, "prototype URI");
}
function flattenComponents(items, inheritedParent = null) {
  const flattened = [];
  for (const raw of items ?? []) {
    const component = { ...raw };
    const children = component.components ?? [];
    delete component.components;
    if (inheritedParent && !component.parent) component.parent = inheritedParent;
    flattened.push(component);
    flattened.push(...flattenComponents(children, component.id ?? null));
  }
  return flattened;
}
function sortKey(p) {
  return process.platform === "win32" ? p.replace(/\\/g, "/").toLowerCase() : p;
}
function walkYaml(dir) {
  const results = [];
  for (const entry of fs3.readdirSync(dir, { withFileTypes: true })) {
    const full = path2.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkYaml(full));
    } else if (entry.isFile() && entry.name.endsWith(".yaml")) {
      results.push(full);
    }
  }
  return results;
}
function loadModel(modelDir) {
  const rootPath = path2.join(modelDir, "model.yaml");
  if (!fs3.existsSync(rootPath)) {
    throw new Error(`Missing ${rootPath}`);
  }
  const rootDoc = readYaml(rootPath);
  const semantic = { ...rootDoc.model ?? rootDoc.semanticModel ?? rootDoc };
  for (const key of ARRAYS) {
    semantic[key] = key === "components" ? flattenComponents(semantic[key] ?? []) : [...semantic[key] ?? []];
  }
  const loadedDocs = [{ path: rootPath, document: rootDoc }];
  const allYaml = walkYaml(modelDir).sort((a, b) => {
    const ka = sortKey(a);
    const kb = sortKey(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  for (const filePath of allYaml) {
    if (filePath === rootPath) continue;
    const rel = path2.relative(modelDir, filePath);
    if (rel.split(path2.sep).includes("generated")) continue;
    const document = readYaml(filePath);
    loadedDocs.push({ path: filePath, document });
    for (const key of ARRAYS) {
      const values = document[key] ?? [];
      const additions = key === "components" ? flattenComponents(values) : values;
      semantic[key].push(...additions);
    }
  }
  return { model: { semanticModel: semantic }, loadedDocs };
}
function indexModel(semantic) {
  const result = {};
  for (const key of ARRAYS) {
    const bucket = {};
    for (const item of semantic[key] ?? []) {
      if (item && typeof item === "object" && item.id) bucket[item.id] = item;
    }
    result[key] = bucket;
  }
  return result;
}
function iterAddressableRecords(semantic) {
  const records = [];
  const add = (record, recordType, owner = null) => {
    if (record && typeof record === "object" && !Array.isArray(record)) {
      records.push({ id: record.id ?? null, type: recordType, record, owner });
    }
  };
  for (const collection of ARRAYS) {
    for (const record of semantic[collection] ?? []) add(record, collection);
  }
  for (const requirement of semantic.requirements ?? []) {
    for (const criterion of requirement.acceptanceCriteria ?? []) add(criterion, "acceptanceCriteria", requirement.id ?? null);
  }
  for (const scenario of semantic.scenarios ?? []) {
    for (const stage of scenario.stages ?? []) add(stage, "stages", scenario.id ?? null);
  }
  for (const schema of semantic.dataSchemas ?? []) {
    for (const relationship of schema.relationships ?? []) add(relationship, "schemaRelationships", schema.id ?? null);
  }
  for (const screen of semantic.uiScreens ?? []) {
    for (const action of screen.actions ?? []) add(action, "actions", screen.id ?? null);
    for (const state of screen.states ?? []) add(state, "uiStates", screen.id ?? null);
  }
  for (const stateModel of semantic.stateModels ?? []) {
    for (const state of stateModel.states ?? []) add(state, "lifecycleStates", stateModel.id ?? null);
    for (const transition of stateModel.transitions ?? []) add(transition, "stateTransitions", stateModel.id ?? null);
  }
  for (const contract of semantic.contracts ?? []) {
    for (const operation of contract.operations ?? []) add(operation, "contractOperations", contract.id ?? null);
  }
  return records;
}
function stageIndex(semantic) {
  const stages = {};
  const owner = {};
  for (const scenario of semantic.scenarios ?? []) {
    for (const stage of scenario.stages ?? []) {
      if (stage.id) {
        stages[stage.id] = stage;
        owner[stage.id] = scenario.id;
      }
    }
  }
  return { stages, owner };
}
function actionIndex(semantic) {
  const result = {};
  for (const screen of semantic.uiScreens ?? []) {
    for (const raw of screen.actions ?? []) {
      const action = { ...raw, screen: screen.id };
      if (action.id) result[action.id] = action;
    }
  }
  return result;
}
function stateIndex(semantic) {
  const result = {};
  for (const screen of semantic.uiScreens ?? []) {
    for (const raw of screen.states ?? []) {
      const state = { ...raw, screen: screen.id };
      if (state.id) result[state.id] = state;
    }
  }
  return result;
}

// src/validate.ts
var ajv2020Module = __toESM(require__(), 1);
var ajvFormatsModule = __toESM(require_dist2(), 1);
import fs4 from "node:fs";
import path3 from "node:path";

// src/dataverse.ts
function sortedDifference(a, b) {
  return [...a].filter((value) => !b.has(value)).sort();
}
function validateDataverseSemantics(semantic, index, errors, warnings) {
  const components = index.components;
  const schemas = index.dataSchemas;
  const choiceSets = index.choiceSets;
  const tables = {};
  for (const [itemId, item] of Object.entries(components)) {
    if (item.type === "table") tables[itemId] = item;
  }
  const entitySchemas = {};
  for (const [itemId, item] of Object.entries(schemas)) {
    if (item.kind === "entity") entitySchemas[itemId] = item;
  }
  const mappedByComponent = {};
  const logicalNames = {};
  const relationshipIds = /* @__PURE__ */ new Set();
  for (const [schemaId, schema] of Object.entries(entitySchemas)) {
    const componentId = schema.component;
    if (!(componentId in tables)) {
      errors.push(`Dataverse entity schema ${schemaId} must map to a table component, found ${componentId}`);
    } else {
      (mappedByComponent[componentId] ??= []).push(schemaId);
    }
    const dataverse = schema.dataverse ?? {};
    const logicalName = dataverse.logicalName;
    if (!logicalName) {
      errors.push(`Dataverse entity schema ${schemaId} missing dataverse.logicalName`);
    } else if (logicalName in logicalNames) {
      errors.push(`duplicate Dataverse logical name ${logicalName} in ${logicalNames[logicalName]} and ${schemaId}`);
    } else {
      logicalNames[logicalName] = schemaId;
    }
    if (dataverse.ownership !== "organization" && dataverse.ownership !== "user-or-team") {
      errors.push(`Dataverse entity schema ${schemaId} has invalid ownership ${dataverse.ownership}`);
    }
    if (typeof dataverse.auditing !== "boolean") {
      errors.push(`Dataverse entity schema ${schemaId} must explicitly set dataverse.auditing true or false`);
    }
    const fields = schemaFields(schema);
    const primaryKeys = Object.values(fields).filter((field) => field.key === "primary");
    if (primaryKeys.length !== 1) {
      errors.push(`Dataverse entity schema ${schemaId} must have exactly one primary key, found ${primaryKeys.length}`);
    }
    const primaryName = dataverse.primaryNameField;
    if (!(primaryName in fields)) {
      errors.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} does not exist`);
    } else if (fields[primaryName].type !== "string" && fields[primaryName].type !== "multiline") {
      errors.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} must be text`);
    } else if (!fields[primaryName].required) {
      warnings.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} is optional`);
    }
    const alternateKeys = /* @__PURE__ */ new Set();
    const foreignKeys = /* @__PURE__ */ new Set();
    for (const [fieldId, field] of Object.entries(fields)) {
      const fieldType = field.type;
      if (!DATAVERSE_FIELD_TYPES.has(fieldType)) {
        errors.push(`Dataverse entity schema ${schemaId} field ${fieldId} has unsupported type ${fieldType}`);
      }
      if (field.key === "alternate") {
        if (alternateKeys.has(fieldId)) {
          errors.push(`Dataverse entity schema ${schemaId} duplicate alternate key ${fieldId}`);
        }
        alternateKeys.add(fieldId);
        if (!field.required) {
          warnings.push(`Dataverse entity schema ${schemaId} alternate key ${fieldId} is optional`);
        }
      }
      if (field.key === "foreign") {
        foreignKeys.add(fieldId);
      }
      if (fieldType === "choice") {
        const choiceSet = field.choiceSet;
        const values = field.values;
        if (!choiceSet && !values) {
          errors.push(`Dataverse entity schema ${schemaId} choice field ${fieldId} has no choiceSet or values`);
        }
        if (choiceSet && !(choiceSet in choiceSets)) {
          errors.push(`Dataverse entity schema ${schemaId} choice field ${fieldId} references unknown choice set ${choiceSet}`);
        }
      }
    }
    const usedForeignKeys = /* @__PURE__ */ new Set();
    for (const relation of schema.relationships ?? []) {
      const relationId = relation.id;
      if (!relationId) {
        errors.push(`Dataverse entity schema ${schemaId} relationship missing id`);
      } else if (relationshipIds.has(relationId)) {
        errors.push(`duplicate Dataverse relationship id ${relationId}`);
      } else {
        relationshipIds.add(relationId);
      }
      const targetId = relation.to;
      if (!(targetId in entitySchemas)) {
        errors.push(`Dataverse entity schema ${schemaId} relationship ${relationId} targets unknown entity schema ${targetId}`);
        continue;
      }
      const sourceField = relation.sourceField;
      const targetField = relation.targetField;
      const targetFields = schemaFields(entitySchemas[targetId]);
      if (!(sourceField in fields)) {
        errors.push(`Dataverse relationship ${relationId} source field ${schemaId}.${sourceField} does not exist`);
      } else {
        usedForeignKeys.add(sourceField);
        if (fields[sourceField].key !== "foreign") {
          errors.push(`Dataverse relationship ${relationId} source field ${schemaId}.${sourceField} is not marked foreign`);
        }
      }
      if (!(targetField in targetFields)) {
        errors.push(`Dataverse relationship ${relationId} target field ${targetId}.${targetField} does not exist`);
      } else if (targetFields[targetField].key !== "primary" && targetFields[targetField].key !== "alternate") {
        errors.push(`Dataverse relationship ${relationId} target field ${targetId}.${targetField} is not a primary or alternate key`);
      }
      if (sourceField in fields && targetField in targetFields) {
        const sourceType = fields[sourceField].type;
        const targetType = targetFields[targetField].type;
        const compatible = sourceType === targetType || ["lookup", "customer", "owner"].includes(sourceType) && targetType === "guid";
        if (!compatible) {
          errors.push(`Dataverse relationship ${relationId} field types do not match: ${fields[sourceField].type} vs ${targetFields[targetField].type}`);
        }
      }
      if (!["many-to-one", "one-to-many", "one-to-one", "many-to-many"].includes(relation.cardinality)) {
        errors.push(`Dataverse relationship ${relationId} has invalid cardinality ${relation.cardinality}`);
      }
    }
    const unusedForeignKeys = sortedDifference(foreignKeys, usedForeignKeys);
    for (const fieldId of unusedForeignKeys) {
      errors.push(`Dataverse entity schema ${schemaId} foreign key ${fieldId} has no relationship`);
    }
  }
  for (const tableId of Object.keys(tables)) {
    const mapped = mappedByComponent[tableId] ?? [];
    if (mapped.length !== 1) {
      errors.push(`Dataverse table component ${tableId} must map to exactly one entity schema, found ${mapped.length}`);
    }
  }
  for (const [schemaId, schema] of Object.entries(schemas)) {
    if (schema.kind === "message" && schema.component) {
      errors.push(`message schema ${schemaId} must not map directly to persistent component ${schema.component}`);
    }
  }
  const erdViews = (semantic.views ?? []).filter((view) => view.type === "dataverseErd");
  const requiredErds = erdViews.filter((view) => view.required);
  if (Object.keys(tables).length && requiredErds.length !== 1) {
    errors.push(`Dataverse-backed model must contain exactly one required dataverseErd view, found ${requiredErds.length}`);
  }
  if (requiredErds.length) {
    const actual = new Set(requiredErds[0].schemas ?? []);
    const expected = new Set(Object.keys(entitySchemas));
    const missing = sortedDifference(expected, actual);
    const extra = sortedDifference(actual, expected);
    if (missing.length) {
      errors.push(`required Dataverse ERD missing entity schemas: ${missing.join(", ")}`);
    }
    if (extra.length) {
      errors.push(`required Dataverse ERD includes non-entity or unknown schemas: ${extra.join(", ")}`);
    }
  }
}

// src/prototype.ts
var MARKERS = ["data-screen-id", "data-action-id", "data-state-id"];
var RAWTEXT_TAGS = /* @__PURE__ */ new Set(["script", "style"]);
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\xA0"
};
function decodeCharrefs(value) {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body[0] === "#") {
      const codePoint = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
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
function parseStartTags(source) {
  const tags = [];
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
    const attributes = {};
    while (cursor < length) {
      while (cursor < length && /\s/.test(source[cursor])) cursor++;
      if (cursor >= length) break;
      const ch = source[cursor];
      if (ch === ">") {
        cursor++;
        break;
      }
      if (ch === "/" && source[cursor + 1] === ">") {
        cursor += 2;
        break;
      }
      if (ch === "/") {
        cursor++;
        continue;
      }
      const attrNameMatch = /^[^\s/=>]+/.exec(source.slice(cursor));
      if (!attrNameMatch) {
        cursor++;
        continue;
      }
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
function prototypeContract(source) {
  const elements = {
    "data-screen-id": {},
    "data-action-id": {},
    "data-state-id": {}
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

// src/validate.ts
function legacyReferences(value, currentPath = "") {
  const findings = [];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      const childPath = currentPath ? `${currentPath}.${key}` : String(key);
      if (LEGACY_KEYS.has(key)) findings.push(childPath);
      if (key === "renderer" && String(child).toLowerCase() === "plantuml") findings.push(childPath);
      findings.push(...legacyReferences(child, childPath));
    }
  } else if (Array.isArray(value)) {
    value.forEach((child, index) => {
      findings.push(...legacyReferences(child, `${currentPath}[${index}]`));
    });
  } else if (typeof value === "string") {
    const lowered = value.toLowerCase();
    if (lowered.includes("plantuml") || lowered.includes(".puml")) findings.push(currentPath || "value");
  }
  return findings;
}
var cachedValidator = null;
function schemaValidator() {
  if (cachedValidator) return cachedValidator;
  const Ajv2020 = ajv2020Module.default ?? ajv2020Module;
  const addFormats = ajvFormatsModule.default ?? ajvFormatsModule;
  const schema = JSON.parse(fs4.readFileSync(SCHEMA_PATH, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  cachedValidator = ajv.compile(schema);
  return cachedValidator;
}
function pointerToDotted(instancePath) {
  if (!instancePath) return "semanticModel";
  const segments = instancePath.split("/").slice(1).map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  return segments.join(".") || "semanticModel";
}
function resolvePointer(document, instancePath) {
  if (!instancePath) return document;
  const segments = instancePath.split("/").slice(1).map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = document;
  for (const segment of segments) {
    if (current == null) return void 0;
    if (Array.isArray(current)) current = current[Number(segment)];
    else if (typeof current === "object") current = current[segment];
    else return void 0;
  }
  return current;
}
function pyRepr(value) {
  if (typeof value === "string") {
    const hasSingle = value.includes("'");
    const hasDouble = value.includes('"');
    const quote = hasSingle && !hasDouble ? '"' : "'";
    let body = value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
    body = quote === "'" ? body.replace(/'/g, "\\'") : body.replace(/"/g, '\\"');
    return quote + body + quote;
  }
  if (value === null || value === void 0) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  if (Array.isArray(value)) return "[" + value.map(pyRepr).join(", ") + "]";
  if (typeof value === "object") {
    return "{" + Object.entries(value).map(([key, child]) => `${pyRepr(key)}: ${pyRepr(child)}`).join(", ") + "}";
  }
  return String(value);
}
function jsonschemaMessage(error, document) {
  const params = error.params ?? {};
  if (error.keyword === "required") {
    return `'${params.missingProperty}' is a required property`;
  }
  if (error.keyword === "format") {
    const value = resolvePointer(document, error.instancePath ?? "");
    return `${pyRepr(value)} is not a '${params.format}'`;
  }
  if ((error.keyword === "minItems" || error.keyword === "minLength" || error.keyword === "minProperties") && params.limit === 1) {
    const value = resolvePointer(document, error.instancePath ?? "");
    return `${pyRepr(value)} should be non-empty`;
  }
  return error.message ?? "";
}
function validateJsonShape(document, errors) {
  if (!fs4.existsSync(SCHEMA_PATH)) {
    errors.push(`semantic model JSON Schema missing at ${SCHEMA_PATH}`);
    return;
  }
  const validate2 = schemaValidator();
  const valid = validate2(document);
  if (valid) return;
  const findings = [...validate2.errors ?? []].map((error) => ({
    dotted: pointerToDotted(error.instancePath ?? ""),
    message: jsonschemaMessage(error, document),
    sortKey: error.instancePath ?? ""
  }));
  findings.sort((a, b) => a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0);
  for (const finding of findings) {
    errors.push(`schema shape error at ${finding.dotted}: ${finding.message}`);
  }
}
function removePrefix(value, prefix) {
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}
function sortedDiff(a, b) {
  return [...a].filter((value) => !b.has(value)).sort();
}
function setEquals(a, b) {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}
function validate(document, profileDocument, loadedDocs, modelDir) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages, owner: stageOwner } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const states = stateIndex(semantic);
  const errors = [];
  const warnings = [];
  const seen = {};
  validateJsonShape(document, errors);
  const modelId = semantic.id;
  if (modelId) seen[String(modelId)] = "semantic model";
  for (const { id: itemId, type: recordType, owner } of iterAddressableRecords(semantic)) {
    const location = owner ? `${recordType} in ${owner}` : recordType;
    if (!itemId) {
      errors.push(`${location}: record missing id`);
    } else if (!ID_PATTERN.test(String(itemId))) {
      errors.push(`${location}: record has invalid id ${itemId}`);
    } else if (itemId in seen) {
      errors.push(`duplicate id ${itemId} used by ${seen[itemId]} and ${location}`);
    } else {
      seen[itemId] = location;
    }
  }
  const allIds = new Set(Object.keys(seen));
  const mermaidIds = {};
  for (const itemId of allIds) {
    const encoded = safe(itemId);
    if (encoded in mermaidIds && mermaidIds[encoded] !== itemId) {
      errors.push(`Mermaid node ID collision between ${mermaidIds[encoded]} and ${itemId}`);
    } else {
      mermaidIds[encoded] = itemId;
    }
  }
  const components = index.components;
  const actors = new Set(Object.entries(components).filter(([, item]) => item.type === "actor").map(([id]) => id));
  const relationships = index.relationships;
  const scenarios = index.scenarios;
  const triggers = index.triggers;
  const decisions = index.decisions;
  const requirements = index.requirements;
  const schemas = index.dataSchemas;
  const flows = index.dataFlows;
  const screens = index.uiScreens;
  const prototypes = index.prototypes;
  const storyboards = index.storyboards;
  const stakeholders = index.stakeholders;
  const concerns = index.concerns;
  const risks = index.risks;
  const qualityScenarios = index.qualityScenarios;
  const fitnessChecks = index.fitnessChecks;
  const contracts = index.contracts;
  const accessRules = index.accessRules;
  const testCases = index.testCases;
  const implementationArtifacts = index.implementationArtifacts;
  const workItems = index.workItems;
  const stateModels = index.stateModels;
  const deploymentSettings = index.deploymentSettings;
  const legacyExceptions = index.legacyExceptions;
  for (const rule of Object.values(index.validationRules)) {
    const implementation = rule.implementation;
    if (implementation === "human-review") {
      warnings.push(`validation rule ${rule.id} requires human review and is not enforced by the linter`);
    } else if (!BUILT_IN_VALIDATION_RULES.has(implementation)) {
      errors.push(`validation rule ${rule.id} has unknown implementation ${implementation}`);
    }
  }
  for (const component of Object.values(components)) {
    const parent = component.parent;
    if (parent && !(parent in components)) {
      errors.push(`component ${component.id} missing parent ${parent}`);
    }
    for (const step of component.pluginSteps ?? []) {
      const primaryTable = step.primaryTable;
      if (primaryTable && !(primaryTable in components)) {
        errors.push(`component ${component.id} plug-in step references unknown table ${primaryTable}`);
      }
    }
  }
  for (const relationship of Object.values(relationships)) {
    if (!allIds.has(relationship.from)) {
      errors.push(`relationship ${relationship.id} missing source ${relationship.from}`);
    }
    if (!allIds.has(relationship.to)) {
      errors.push(`relationship ${relationship.id} missing target ${relationship.to}`);
    }
  }
  const profile = profileDocument.profile ?? {};
  const rules = profile.validation ?? {};
  const planningRules = profile.planningReadiness ?? {};
  const technologyPolicy = profile.technologyPolicy ?? {};
  const forbiddenTerms = (profile.forbiddenScenarioTerms ?? []).map((term) => term.toLowerCase());
  const realizationByStage = /* @__PURE__ */ new Map();
  for (const realization of semantic.realizations ?? []) {
    const key = realization.stage;
    if (!realizationByStage.has(key)) realizationByStage.set(key, []);
    realizationByStage.get(key).push(realization);
  }
  for (const collection of planningRules.requiredCollections ?? []) {
    if (!ARRAYS.includes(collection)) {
      errors.push(`profile requires unknown planning collection ${collection}`);
    } else if (!(semantic[collection] && semantic[collection].length)) {
      errors.push(`planning profile requires at least one ${collection} record`);
    }
  }
  const legacyByComponent = /* @__PURE__ */ new Map();
  for (const exception of Object.values(legacyExceptions)) {
    for (const field of ["technology", "reason", "owner", "replacement", "retirementPlan", "targetDate", "status"]) {
      if (!exception[field]) errors.push(`legacy exception ${exception.id} missing ${field}`);
    }
    if (!allIds.has(exception.owner)) {
      errors.push(`legacy exception ${exception.id} has unknown owner ${exception.owner}`);
    }
    if (!(exception.affectedComponents && exception.affectedComponents.length)) {
      errors.push(`legacy exception ${exception.id} has no affected components`);
    }
    for (const componentId of exception.affectedComponents ?? []) {
      if (!(componentId in components)) {
        errors.push(`legacy exception ${exception.id} references unknown component ${componentId}`);
      }
      if (!legacyByComponent.has(componentId)) legacyByComponent.set(componentId, []);
      legacyByComponent.get(componentId).push(exception);
    }
  }
  const prohibitedTypes = new Set(technologyPolicy.prohibitedComponentTypes ?? []);
  const prohibitedProducts = (technologyPolicy.prohibitedTechnologyTerms ?? []).map((item) => item.toLowerCase());
  for (const component of Object.values(components)) {
    const productText = Object.values(component.technology ?? {}).map((value) => String(value)).join(" ").toLowerCase();
    const violations = [];
    if (prohibitedTypes.has(component.type)) violations.push(`component type ${component.type}`);
    for (const term of prohibitedProducts) if (productText.includes(term)) violations.push(term);
    if (!violations.length) continue;
    const activeExceptions = (legacyByComponent.get(component.id) ?? []).filter(
      (exception) => exception.status === "approved" || exception.status === "temporary"
    );
    if (!activeExceptions.length) {
      errors.push(`component ${component.id} uses prohibited new-design technology ${violations.join(", ")} without an approved legacy exception`);
    }
  }
  if (planningRules.requireProvenance) {
    const provenance = semantic.provenance ?? {};
    for (const field of ["authorship", "humanOwner", "reviewStatus"]) {
      if (!provenance[field]) errors.push(`model provenance missing ${field}`);
    }
    if (provenance.humanOwner && !allIds.has(provenance.humanOwner)) {
      errors.push(`model provenance has unknown human owner ${provenance.humanOwner}`);
    }
  }
  for (const stakeholder of Object.values(stakeholders)) {
    if (!stakeholder.name || !stakeholder.role) {
      errors.push(`stakeholder ${stakeholder.id} missing name or role`);
    }
    if (!(stakeholder.concerns && stakeholder.concerns.length)) {
      errors.push(`stakeholder ${stakeholder.id} has no declared concerns`);
    }
    for (const concernId of stakeholder.concerns ?? []) {
      if (!(concernId in concerns)) {
        errors.push(`stakeholder ${stakeholder.id} references unknown concern ${concernId}`);
      }
    }
  }
  const concernStakeholders = /* @__PURE__ */ new Map();
  for (const stakeholder of Object.values(stakeholders)) {
    for (const concernId of stakeholder.concerns ?? []) {
      if (!concernStakeholders.has(concernId)) concernStakeholders.set(concernId, /* @__PURE__ */ new Set());
      concernStakeholders.get(concernId).add(stakeholder.id);
    }
  }
  for (const concern of Object.values(concerns)) {
    if (!concern.statement || !concern.priority) {
      errors.push(`concern ${concern.id} missing statement or priority`);
    }
    if (!concernStakeholders.get(concern.id)?.size) {
      errors.push(`concern ${concern.id} is not assigned to a stakeholder`);
    }
    const addressed = concern.addressedBy ?? {};
    const referenceSets = {
      requirements,
      qualityScenarios,
      risks,
      views: index.views,
      decisions
    };
    if (!Object.keys(referenceSets).some((field) => addressed[field] && addressed[field].length)) {
      errors.push(`concern ${concern.id} has no planning response`);
    }
    for (const [field, records] of Object.entries(referenceSets)) {
      for (const reference of addressed[field] ?? []) {
        if (!(reference in records)) {
          errors.push(`concern ${concern.id} references unknown ${field} record ${reference}`);
        }
      }
    }
  }
  for (const risk of Object.values(risks)) {
    if (!risk.statement || !risk.likelihood || !risk.impact) {
      errors.push(`risk ${risk.id} missing statement, likelihood, or impact`);
    }
    const riskOwner = risk.owner;
    if (!allIds.has(riskOwner)) {
      errors.push(`risk ${risk.id} has unknown owner ${riskOwner}`);
    }
    if (risk.asset && !(risk.asset in components)) {
      errors.push(`risk ${risk.id} has unknown asset ${risk.asset}`);
    }
    for (const controlId of risk.controls ?? []) {
      if (!allIds.has(controlId)) errors.push(`risk ${risk.id} has unknown control ${controlId}`);
    }
    if (!risk.response) errors.push(`risk ${risk.id} has no response`);
    for (const target of risk.affects ?? []) {
      if (!allIds.has(target)) errors.push(`risk ${risk.id} affects unknown target ${target}`);
    }
    for (const verification of risk.verification ?? []) {
      if (!(verification in testCases) && !(verification in fitnessChecks)) {
        errors.push(`risk ${risk.id} has unknown verification ${verification}`);
      }
    }
    if (risk.status === "open" && (risk.impact === "high" || risk.impact === "critical")) {
      warnings.push(`risk ${risk.id} remains open with ${risk.impact} impact`);
    }
  }
  for (const quality of Object.values(qualityScenarios)) {
    for (const field of ["source", "stimulus", "environment", "artifact", "response", "measure"]) {
      if (!quality[field]) errors.push(`quality scenario ${quality.id} missing ${field}`);
    }
    for (const requirementId of quality.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`quality scenario ${quality.id} references unknown requirement ${requirementId}`);
      }
    }
    for (const concernId of quality.concerns ?? []) {
      if (!(concernId in concerns)) {
        errors.push(`quality scenario ${quality.id} references unknown concern ${concernId}`);
      }
    }
    for (const stakeholderId of quality.stakeholders ?? []) {
      if (!(stakeholderId in stakeholders)) {
        errors.push(`quality scenario ${quality.id} references unknown stakeholder ${stakeholderId}`);
      }
    }
    if (planningRules.requireFitnessCoverage && !Object.values(fitnessChecks).some((check) => check.qualityScenario === quality.id)) {
      errors.push(`quality scenario ${quality.id} has no fitness check`);
    }
  }
  for (const stateModel of Object.values(stateModels)) {
    const schemaId = stateModel.schema;
    if (!(schemaId in schemas)) {
      errors.push(`state model ${stateModel.id} references unknown schema ${schemaId}`);
    } else {
      const fieldIds = new Set((schemas[schemaId].fields ?? []).map((field) => field.id));
      if (!fieldIds.has(stateModel.stateField)) {
        errors.push(`state model ${stateModel.id} references unknown state field ${schemaId}.${stateModel.stateField}`);
      }
    }
    const declaredStates = new Set((stateModel.states ?? []).map((state) => state.id));
    if (!declaredStates.has(stateModel.initialState)) {
      errors.push(`state model ${stateModel.id} has unknown initial state ${stateModel.initialState}`);
    }
    const transitionIds = /* @__PURE__ */ new Set();
    for (const transition of stateModel.transitions ?? []) {
      const transitionId = transition.id;
      if (!transitionId) {
        errors.push(`state model ${stateModel.id} has transition without id`);
      } else if (transitionIds.has(transitionId)) {
        errors.push(`state model ${stateModel.id} has duplicate transition ${transitionId}`);
      }
      transitionIds.add(transitionId);
      for (const endpoint of ["from", "to"]) {
        if (!declaredStates.has(transition[endpoint])) {
          errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown ${endpoint} state ${transition[endpoint]}`);
        }
      }
      if (transition.failureState && !declaredStates.has(transition.failureState)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown failure state ${transition.failureState}`);
      }
      if (!allIds.has(transition.trigger)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown trigger ${transition.trigger}`);
      }
      if (!(transition.authorizedBy && transition.authorizedBy.length)) {
        errors.push(`state model ${stateModel.id} transition ${transitionId} has no authorizedBy`);
      }
      for (const subject of transition.authorizedBy ?? []) {
        if (!allIds.has(subject)) {
          errors.push(`state model ${stateModel.id} transition ${transitionId} has unknown authorized subject ${subject}`);
        }
      }
    }
  }
  if (planningRules.requireLifecycleStateModels) {
    for (const [schemaId, schema] of Object.entries(schemas)) {
      if (schema.lifecycleRequired && !Object.values(stateModels).some((model) => model.schema === schemaId)) {
        errors.push(`schema ${schemaId} has no required state model`);
      }
    }
  }
  for (const check of Object.values(fitnessChecks)) {
    if (!(check.qualityScenario in qualityScenarios)) {
      errors.push(`fitness check ${check.id} references unknown quality scenario ${check.qualityScenario}`);
    }
    if (!check.method || !check.threshold) {
      errors.push(`fitness check ${check.id} missing method or threshold`);
    }
    if (!allIds.has(check.owner)) {
      errors.push(`fitness check ${check.id} has unknown owner ${check.owner}`);
    }
    for (const evidenceId of check.evidence ?? []) {
      if (!(evidenceId in index.references)) {
        errors.push(`fitness check ${check.id} references unknown evidence ${evidenceId}`);
      }
    }
  }
  const externalComponents = new Set(
    Object.entries(components).filter(([, item]) => item.type === "externalSystem").map(([id]) => id)
  );
  for (const contract of Object.values(contracts)) {
    if (!contract.provider || !contract.consumers || !contract.operations) {
      errors.push(`contract ${contract.id} missing provider, consumers, or operations`);
    }
    if (!(contract.provider in components)) {
      errors.push(`contract ${contract.id} has unknown provider ${contract.provider}`);
    }
    for (const consumer of contract.consumers ?? []) {
      if (!(consumer in components)) {
        errors.push(`contract ${contract.id} has unknown consumer ${consumer}`);
      }
    }
    for (const flowId of contract.dataFlows ?? []) {
      if (!(flowId in flows)) {
        errors.push(`contract ${contract.id} references unknown data flow ${flowId}`);
      }
    }
    if (contract.sourceReference && !(contract.sourceReference in index.references)) {
      errors.push(`contract ${contract.id} references unknown source evidence ${contract.sourceReference}`);
    }
    for (const assumptionId of contract.assumptions ?? []) {
      if (!(assumptionId in index.assumptions)) {
        errors.push(`contract ${contract.id} references unknown assumption ${assumptionId}`);
      }
    }
    const externalProvider = externalComponents.has(contract.provider);
    if (externalProvider && planningRules.requireExternalContracts) {
      for (const field of ["version", "authentication"]) {
        if (!contract[field]) errors.push(`external contract ${contract.id} missing ${field}`);
      }
      if (!contract.sourceReference && !(contract.assumptions && contract.assumptions.length)) {
        errors.push(`external contract ${contract.id} has no source evidence or explicit assumptions`);
      }
    }
    for (const operation of contract.operations ?? []) {
      if (!operation.id || !operation.intent) {
        errors.push(`contract ${contract.id} has operation without id or intent`);
      }
      for (const schemaId of [...operation.requestSchemas ?? [], ...operation.responseSchemas ?? []]) {
        if (!(schemaId in schemas)) {
          errors.push(`contract ${contract.id} operation ${operation.id} references unknown schema ${schemaId}`);
        }
      }
      if (externalProvider && planningRules.requireExternalContracts) {
        for (const field of ["errors", "timeout", "retry", "idempotency"]) {
          if (!operation[field]) {
            errors.push(`external contract ${contract.id} operation ${operation.id} missing ${field} semantics`);
          }
        }
      }
    }
  }
  for (const flow of Object.values(flows)) {
    if ([flow.from, flow.to].some((endpoint) => externalComponents.has(endpoint))) {
      if (planningRules.requireExternalContracts && !Object.values(contracts).some((contract) => (contract.dataFlows ?? []).includes(flow.id))) {
        errors.push(`external data flow ${flow.id} has no contract`);
      }
    }
  }
  for (const rule of Object.values(accessRules)) {
    if (!allIds.has(rule.subject)) {
      errors.push(`access rule ${rule.id} has unknown subject ${rule.subject}`);
    }
    if (!allIds.has(rule.resource)) {
      errors.push(`access rule ${rule.id} has unknown resource ${rule.resource}`);
    }
    if (!rule.operations || !rule.scope || !rule.enforcement) {
      errors.push(`access rule ${rule.id} missing operations, scope, or enforcement`);
    }
    for (const testId of rule.testCases ?? []) {
      if (!(testId in testCases)) {
        errors.push(`access rule ${rule.id} references unknown test case ${testId}`);
      }
    }
  }
  const criterionIds = {};
  for (const requirement of Object.values(requirements)) {
    for (const criterion of requirement.acceptanceCriteria ?? []) {
      const currentId = criterionId(criterion);
      if (planningRules.requireStructuredAcceptanceCriteria && !currentId) {
        errors.push(`requirement ${requirement.id} has acceptance criterion without id`);
      }
      if (currentId) {
        if (currentId in criterionIds) {
          errors.push(`duplicate acceptance criterion id ${currentId}`);
        }
        criterionIds[currentId] = requirement.id;
      }
      if (!criterionStatement(criterion)) {
        errors.push(`requirement ${requirement.id} has empty acceptance criterion`);
      }
    }
  }
  const coveredCriteria = /* @__PURE__ */ new Set();
  const usabilityStoryboards = /* @__PURE__ */ new Set();
  for (const test of Object.values(testCases)) {
    if (!test.name || !test.type || !test.expectedResults) {
      errors.push(`test case ${test.id} missing name, type, or expected results`);
    }
    for (const requirementId of test.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`test case ${test.id} references unknown requirement ${requirementId}`);
      }
    }
    for (const currentId of test.acceptanceCriteria ?? []) {
      if (!(currentId in criterionIds)) {
        errors.push(`test case ${test.id} references unknown acceptance criterion ${currentId}`);
      }
      coveredCriteria.add(currentId);
    }
    for (const qualityId of test.qualityScenarios ?? []) {
      if (!(qualityId in qualityScenarios)) {
        errors.push(`test case ${test.id} references unknown quality scenario ${qualityId}`);
      }
    }
    for (const riskId of test.risks ?? []) {
      if (!(riskId in risks)) {
        errors.push(`test case ${test.id} references unknown risk ${riskId}`);
      }
    }
    if (test.scenario && !(test.scenario in scenarios)) {
      errors.push(`test case ${test.id} references unknown scenario ${test.scenario}`);
    }
    if (test.storyboard) {
      if (!(test.storyboard in storyboards)) {
        errors.push(`test case ${test.id} references unknown storyboard ${test.storyboard}`);
      } else if (test.type === "usability") {
        usabilityStoryboards.add(test.storyboard);
      }
    }
    if (test.actor && !actors.has(test.actor)) {
      errors.push(`test case ${test.id} references unknown actor ${test.actor}`);
    }
    for (const step of test.steps ?? []) {
      if (step.screen && !(step.screen in screens)) {
        errors.push(`test case ${test.id} references unknown screen ${step.screen}`);
      }
      if (step.action && !(step.action in actions)) {
        errors.push(`test case ${test.id} references unknown action ${step.action}`);
      }
      if (step.state && !(step.state in states)) {
        errors.push(`test case ${test.id} references unknown UI state ${step.state}`);
      }
    }
  }
  if (planningRules.requireAcceptanceTestCoverage) {
    for (const currentId of Object.keys(criterionIds)) {
      if (!coveredCriteria.has(currentId)) {
        errors.push(`acceptance criterion ${currentId} has no test case`);
      }
    }
  }
  if (planningRules.requireUsabilityCoverage) {
    for (const storyboardId of Object.keys(storyboards)) {
      if (!usabilityStoryboards.has(storyboardId)) {
        errors.push(`storyboard ${storyboardId} has no usability test case`);
      }
    }
  }
  for (const artifact of Object.values(implementationArtifacts)) {
    if (!artifact.name || !artifact.artifactType || !artifact.sourceRoot) {
      errors.push(`implementation artifact ${artifact.id} missing name, artifactType, or sourceRoot`);
    }
    if (artifact.component && !(artifact.component in components)) {
      errors.push(`implementation artifact ${artifact.id} references unknown component ${artifact.component}`);
    }
    for (const dependency of artifact.dependsOn ?? []) {
      if (!(dependency in implementationArtifacts)) {
        errors.push(`implementation artifact ${artifact.id} depends on unknown artifact ${dependency}`);
      }
    }
    for (const contractId of artifact.contracts ?? []) {
      if (!(contractId in contracts)) {
        errors.push(`implementation artifact ${artifact.id} references unknown contract ${contractId}`);
      }
    }
    for (const testId of artifact.testCases ?? []) {
      if (!(testId in testCases)) {
        errors.push(`implementation artifact ${artifact.id} references unknown test case ${testId}`);
      }
    }
  }
  const { cyclic: artifactCycles } = dependencyOrder(Object.values(implementationArtifacts));
  if (artifactCycles.length) {
    errors.push(`implementation artifact dependency cycle: ${artifactCycles.join(", ")}`);
  }
  const artifactWorkItems = /* @__PURE__ */ new Map();
  for (const workItem of Object.values(workItems)) {
    if (!workItem.name || !workItem.objective || !workItem.owner) {
      errors.push(`work item ${workItem.id} missing name, objective, or owner`);
    }
    if (!allIds.has(workItem.owner)) {
      errors.push(`work item ${workItem.id} has unknown owner ${workItem.owner}`);
    }
    for (const dependency of workItem.dependsOn ?? []) {
      if (!(dependency in workItems)) {
        errors.push(`work item ${workItem.id} depends on unknown work item ${dependency}`);
      }
    }
    for (const artifactId of workItem.artifacts ?? []) {
      if (!(artifactId in implementationArtifacts)) {
        errors.push(`work item ${workItem.id} references unknown artifact ${artifactId}`);
      }
      if (!artifactWorkItems.has(artifactId)) artifactWorkItems.set(artifactId, []);
      artifactWorkItems.get(artifactId).push(workItem.id);
    }
    for (const testId of workItem.acceptanceTests ?? []) {
      if (!(testId in testCases)) {
        errors.push(`work item ${workItem.id} references unknown acceptance test ${testId}`);
      }
    }
  }
  const { cyclic: workItemCycles } = dependencyOrder(Object.values(workItems));
  if (workItemCycles.length) {
    errors.push(`work item dependency cycle: ${workItemCycles.join(", ")}`);
  }
  if (planningRules.requireImplementationCoverage) {
    for (const artifactId of Object.keys(implementationArtifacts)) {
      if (!artifactWorkItems.get(artifactId)?.length) {
        errors.push(`implementation artifact ${artifactId} has no work item`);
      }
    }
  }
  if (planningRules.requireProvisionableDataverse) {
    for (const choiceSet of Object.values(index.choiceSets)) {
      if (!choiceSet.schemaName) {
        errors.push(`choice set ${choiceSet.id} missing schemaName`);
      }
      const values = choiceSet.values ?? [];
      if (values.some((value) => !(value && typeof value === "object") || value.value === void 0 || value.value === null)) {
        errors.push(`choice set ${choiceSet.id} must use stable numeric values`);
      }
      const numericValues = values.filter((value) => value && typeof value === "object").map((value) => value.value);
      if (numericValues.length !== new Set(numericValues).size) {
        errors.push(`choice set ${choiceSet.id} has duplicate numeric values`);
      }
    }
    for (const [schemaId, schema] of Object.entries(schemas)) {
      if (schema.kind !== "entity") continue;
      const dataverse = schema.dataverse ?? {};
      for (const field of ["schemaName", "displayName", "displayCollectionName"]) {
        if (!dataverse[field]) errors.push(`Dataverse entity schema ${schemaId} missing dataverse.${field}`);
      }
      for (const field of schema.fields ?? []) {
        for (const metadataField of ["logicalName", "schemaName", "displayName"]) {
          if (!field[metadataField]) {
            errors.push(`Dataverse entity schema ${schemaId} field ${field.id} missing ${metadataField}`);
          }
        }
        if (["string", "multiline", "email"].includes(field.type) && !field.maxLength) {
          errors.push(`Dataverse entity schema ${schemaId} text field ${field.id} missing maxLength`);
        }
        if (["lookup", "customer", "owner"].includes(field.type) && !field.lookupTarget) {
          errors.push(`Dataverse entity schema ${schemaId} lookup field ${field.id} missing lookupTarget`);
        }
        if (field.type === "lookup" && field.key === "foreign" && !(field.lookupTarget in schemas)) {
          errors.push(`Dataverse entity schema ${schemaId} lookup field ${field.id} has unknown lookupTarget ${field.lookupTarget}`);
        }
        if (field.type === "file" && !field.fileMaxSizeMb) {
          errors.push(`Dataverse entity schema ${schemaId} file field ${field.id} missing fileMaxSizeMb`);
        }
        if (["date", "datetime"].includes(field.type) && !field.dateBehavior) {
          errors.push(`Dataverse entity schema ${schemaId} date field ${field.id} missing dateBehavior`);
        }
      }
      for (const relation of schema.relationships ?? []) {
        if (!relation.schemaName || !relation.cascade) {
          errors.push(`Dataverse relationship ${relation.id} missing schemaName or cascade behavior`);
        }
      }
    }
  }
  if (planningRules.requireDeploymentSettings) {
    if (!Object.keys(deploymentSettings).length) {
      errors.push("planning profile requires deployment settings");
    }
    for (const settings of Object.values(deploymentSettings)) {
      for (const field of ["solutionUniqueName", "publisherUniqueName", "publisherPrefix", "versionStrategy", "sourceRoot", "pipeline", "importMode", "rollback"]) {
        if (!settings[field]) errors.push(`deployment settings ${settings.id} missing ${field}`);
      }
      const prefix = String(settings.publisherPrefix ?? "");
      if (prefix && !/^[a-z]{2,8}$/.test(prefix)) {
        errors.push(`deployment settings ${settings.id} has invalid publisher prefix ${prefix}`);
      }
      if (!(settings.pipeline in components)) {
        errors.push(`deployment settings ${settings.id} has unknown pipeline ${settings.pipeline}`);
      }
      for (const environmentId of settings.environments ?? []) {
        if (!(environmentId in components) || components[environmentId].type !== "environment") {
          errors.push(`deployment settings ${settings.id} references unknown environment ${environmentId}`);
        }
      }
      for (const variable of settings.environmentVariables ?? []) {
        if (!variable.schemaName || !variable.purpose || !variable.valueSource) {
          errors.push(`deployment settings ${settings.id} has incomplete environment variable`);
        }
        if (variable.secret && variable.defaultValue) {
          errors.push(`deployment settings ${settings.id} secret variable ${variable.schemaName} must not have a default value`);
        }
      }
      for (const connection of settings.connectionReferences ?? []) {
        if (!connection.logicalName || !connection.connector || !connection.ownerIdentity) {
          errors.push(`deployment settings ${settings.id} has incomplete connection reference`);
        }
        if (!(connection.connector in components)) {
          errors.push(`deployment settings ${settings.id} connection references unknown connector ${connection.connector}`);
        }
        if (!(connection.ownerIdentity in components)) {
          errors.push(`deployment settings ${settings.id} connection references unknown identity ${connection.ownerIdentity}`);
        }
      }
      if (!(settings.qualityGates && settings.qualityGates.length)) {
        errors.push(`deployment settings ${settings.id} has no quality gates`);
      }
    }
  }
  const guardRelationshipsByTarget = /* @__PURE__ */ new Map();
  for (const relationship of Object.values(relationships)) {
    if (relationship.type !== "guards") continue;
    const sourceId = relationship.from;
    const targetId = relationship.to;
    const claim = relationship.guard ?? {};
    if (!guardRelationshipsByTarget.has(targetId)) guardRelationshipsByTarget.set(targetId, []);
    guardRelationshipsByTarget.get(targetId).push(relationship);
    const source = components[sourceId];
    const target = components[targetId];
    if (!source || !target) {
      errors.push(`guard relationship ${relationship.id} must connect two components`);
      continue;
    }
    if ((source.logic ?? {}).determinism !== "deterministic") {
      errors.push(`guard relationship ${relationship.id} source ${sourceId} must declare deterministic logic`);
    }
    const targetDeterminism = (target.logic ?? {}).determinism;
    if (targetDeterminism !== "probabilistic" && targetDeterminism !== "hybrid") {
      errors.push(`guard relationship ${relationship.id} target ${targetId} is not probabilistic or hybrid`);
    }
    const outputContract = claim.outputContract;
    if (!(outputContract in schemas)) {
      errors.push(`guard relationship ${relationship.id} has unknown output contract ${outputContract}`);
    } else if (outputContract !== (target.logic ?? {}).outputContract) {
      errors.push(`guard relationship ${relationship.id} output contract does not match ${targetId}`);
    }
    const enforcementId = claim.enforcementPoint;
    const enforcement = flows[enforcementId];
    if (!enforcement) {
      errors.push(`guard relationship ${relationship.id} has invalid enforcement point ${enforcementId}`);
    } else {
      const flowPath = [enforcement.from, ...enforcement.via ?? [], enforcement.to];
      const participants = new Set(flowPath);
      for (const [participant, role] of [[sourceId, "guard"], [targetId, "guarded component"]]) {
        if (!participants.has(participant)) {
          errors.push(`guard relationship ${relationship.id} enforcement flow ${enforcementId} does not contain ${role} ${participant}`);
        }
      }
      if (participants.has(sourceId) && participants.has(targetId)) {
        const guardPosition = flowPath.indexOf(sourceId);
        const guardedPosition = flowPath.indexOf(targetId);
        if (guardPosition <= guardedPosition) {
          errors.push(`guard relationship ${relationship.id} guard must follow guarded component ${targetId} on enforcement flow ${enforcementId}`);
        }
        if (guardPosition === flowPath.length - 1) {
          errors.push(`guard relationship ${relationship.id} guard must precede enforcement flow ${enforcementId} sink`);
        }
      }
      if (!(enforcement.schemas ?? []).includes(outputContract)) {
        errors.push(`guard relationship ${relationship.id} enforcement flow ${enforcementId} does not carry output contract ${outputContract}`);
      }
    }
  }
  const declaredComponentTypes = new Set(Object.keys(profile.semanticLabels ?? {}));
  for (const component of Object.values(components)) {
    if (!declaredComponentTypes.has(component.type)) {
      errors.push(`component ${component.id} uses undeclared component type ${component.type}`);
    }
    if (component.type === "table") {
      const parent = components[component.parent] ?? {};
      if (parent.type !== "dataverse") {
        errors.push(`Dataverse table component ${component.id} must be a child of a dataverse component`);
      }
    }
    const logic = component.logic;
    if (PROBABILISTIC_COMPONENT_TYPES.has(component.type) && !logic) {
      errors.push(`probabilistic-capable component ${component.id} must declare logic determinism explicitly`);
    }
    if (!logic) continue;
    if (PROBABILISTIC_COMPONENT_TYPES.has(component.type) && logic.determinism === "deterministic") {
      errors.push(`AI-capable component ${component.id} cannot declare deterministic logic`);
    }
    if (logic.determinism === "deterministic" && [
      "prompt",
      "agent",
      "classification",
      "extraction",
      "generation",
      "ai-builder-prompt",
      "foundry-agent",
      "foundry-model",
      "foundry-prompt-flow"
    ].includes(logic.mechanism)) {
      errors.push(`component ${component.id} cannot declare deterministic ${logic.mechanism} logic`);
    }
    if (logic.determinism === "probabilistic" || logic.determinism === "hybrid") {
      const requiredClaims = /* @__PURE__ */ new Set(["task-quality", "authority-boundary"]);
      const coveredClaims = /* @__PURE__ */ new Set();
      if (!(logic.evaluationRefs && logic.evaluationRefs.length)) {
        errors.push(`probabilistic component ${component.id} has no evaluation references`);
      }
      for (const reference of logic.evaluationRefs ?? []) {
        if (!(reference in testCases) && !(reference in fitnessChecks) && !(reference in index.references)) {
          errors.push(`probabilistic component ${component.id} has unknown evaluation reference ${reference}`);
        } else if (reference in index.references) {
          const evidence = index.references[reference];
          if (evidence.status !== "verified") {
            errors.push(`probabilistic component ${component.id} evaluation reference ${reference} is not verified`);
          }
          if (evidence.target !== component.id) {
            errors.push(`probabilistic component ${component.id} evaluation reference ${reference} targets ${evidence.target}`);
          }
          for (const claim of evidence.claims ?? []) coveredClaims.add(claim);
        } else if (reference in testCases || reference in fitnessChecks) {
          const evaluation = testCases[reference] ?? fitnessChecks[reference];
          if (!(evaluation.evaluatedComponents ?? []).includes(component.id)) {
            errors.push(`evaluation ${reference} does not evaluate component ${component.id}`);
          }
          const claims = new Set(evaluation.evaluationClaims ?? []);
          if (!claims.size) {
            errors.push(`evaluation ${reference} has no evaluation claims`);
          }
          for (const claim of claims) coveredClaims.add(claim);
        }
      }
      const missingClaims = sortedDiff(requiredClaims, coveredClaims);
      if (missingClaims.length) {
        errors.push(`probabilistic component ${component.id} missing evaluation claims: ${missingClaims.join(", ")}`);
      }
      if (!(logic.guardComponents && logic.guardComponents.length)) {
        errors.push(`probabilistic component ${component.id} has no deterministic guard component`);
      }
      const declaredGuards = new Set(logic.guardComponents ?? []);
      const relatedGuards = guardRelationshipsByTarget.get(component.id) ?? [];
      const relationshipGuards = new Set(relatedGuards.map((item) => item.from));
      if (!setEquals(declaredGuards, relationshipGuards)) {
        errors.push(`probabilistic component ${component.id} guardComponents do not match guard relationships`);
      }
      const duplicateGuardSources = [...relationshipGuards].filter(
        (guardId) => relatedGuards.filter((item) => item.from === guardId).length !== 1
      );
      if (duplicateGuardSources.length) {
        errors.push(`probabilistic component ${component.id} has duplicate guard relationships: ${[...duplicateGuardSources].sort().join(", ")}`);
      }
      for (const guardId of logic.guardComponents ?? []) {
        const guard = components[guardId];
        if (!guard) {
          errors.push(`probabilistic component ${component.id} has unknown guard component ${guardId}`);
        } else if ((guard.logic ?? {}).determinism !== "deterministic") {
          errors.push(`probabilistic component ${component.id} guard ${guardId} must declare deterministic logic`);
        }
      }
      if (!(logic.prohibitedUses && logic.prohibitedUses.length)) {
        errors.push(`probabilistic component ${component.id} has no prohibited consequential uses`);
      }
      if (!logic.outputContract) {
        errors.push(`probabilistic component ${component.id} has no output contract`);
      } else if (!(logic.outputContract in schemas)) {
        errors.push(`probabilistic component ${component.id} has unknown output contract ${logic.outputContract}`);
      }
    }
  }
  for (const [collectionName, evaluations] of [["test case", testCases], ["fitness check", fitnessChecks]]) {
    for (const evaluation of Object.values(evaluations)) {
      for (const componentId of evaluation.evaluatedComponents ?? []) {
        if (!(componentId in components)) {
          errors.push(`${collectionName} ${evaluation.id} evaluates unknown component ${componentId}`);
        }
      }
    }
  }
  for (const requirement of Object.values(requirements)) {
    if (!requirement.statement) errors.push(`requirement ${requirement.id} missing statement`);
    if (!requirement.rationale) errors.push(`requirement ${requirement.id} missing rationale`);
    if (!(requirement.acceptanceCriteria && requirement.acceptanceCriteria.length)) {
      errors.push(`requirement ${requirement.id} missing acceptance criteria`);
    }
  }
  const journeys = index.journeys;
  for (const journey of Object.values(journeys)) {
    for (const capabilityId of journey.capabilities ?? []) {
      if (!(capabilityId in index.capabilities)) {
        errors.push(`journey ${journey.id} references unknown capability ${capabilityId}`);
      }
    }
    for (const scenarioId of journey.scenarios ?? []) {
      if (!(scenarioId in scenarios)) {
        errors.push(`journey ${journey.id} references unknown scenario ${scenarioId}`);
      } else if (scenarios[scenarioId].journey !== journey.id) {
        errors.push(`journey ${journey.id} includes scenario ${scenarioId}, which declares journey ${scenarios[scenarioId].journey}`);
      }
    }
  }
  for (const trigger of Object.values(triggers)) {
    const actorId = trigger.actor;
    const sourceId = trigger.source;
    if (actorId && !actors.has(actorId)) {
      errors.push(`trigger ${trigger.id} references unknown actor ${actorId}`);
    }
    if (sourceId && !(sourceId in components)) {
      errors.push(`trigger ${trigger.id} references unknown source component ${sourceId}`);
    }
  }
  for (const scenario of Object.values(scenarios)) {
    const count = (scenario.stages ?? []).length;
    const minimum = rules.scenarioStageMinimum ?? 3;
    const maximum = rules.scenarioStageMaximum ?? 7;
    if (!(minimum <= count && count <= maximum)) {
      errors.push(`scenario ${scenario.id} has ${count} stages`);
    }
    if (!(scenario.rootTrigger in triggers)) {
      errors.push(`scenario ${scenario.id} missing root trigger`);
    }
    if (!(scenario.capability in index.capabilities)) {
      errors.push(`scenario ${scenario.id} unknown capability ${scenario.capability}`);
    }
    const journeyId = scenario.journey;
    if (!(journeyId in journeys)) {
      errors.push(`scenario ${scenario.id} unknown journey ${journeyId}`);
    } else if (!(journeys[journeyId].scenarios ?? []).includes(scenario.id)) {
      errors.push(`scenario ${scenario.id} is not listed by journey ${journeyId}`);
    }
    for (const requirement of scenario.requirements ?? []) {
      if (!(requirement in requirements)) {
        errors.push(`scenario ${scenario.id} unknown requirement ${requirement}`);
      }
    }
    for (const stage of scenario.stages ?? []) {
      const stageId = stage.id ?? "<unknown>";
      const accountable = stage.accountable;
      if (!actors.has(accountable)) {
        errors.push(`stage ${stageId} accountable must reference an actor, found ${accountable}`);
      }
      const raciRoles = {
        responsible: stage.responsible ?? [],
        consulted: stage.consulted ?? [],
        informed: stage.informed ?? []
      };
      if (planningRules.requireRaciPerStage) {
        for (const role of Object.keys(raciRoles)) {
          if (!(role in stage)) {
            errors.push(`stage ${stageId} missing explicit RACI role ${role}`);
          }
        }
        if (!raciRoles.responsible.length) {
          errors.push(`stage ${stageId} must name at least one responsible actor`);
        }
      }
      for (const [role, roleActors] of Object.entries(raciRoles)) {
        if (roleActors.length !== new Set(roleActors).size) {
          errors.push(`stage ${stageId} has duplicate ${role} actors`);
        }
        for (const actorId of roleActors) {
          if (!actors.has(actorId)) {
            errors.push(`stage ${stageId} ${role} must reference actors, found ${actorId}`);
          }
        }
      }
      const assignments = /* @__PURE__ */ new Map();
      if (accountable) {
        if (!assignments.has(accountable)) assignments.set(accountable, /* @__PURE__ */ new Set());
        assignments.get(accountable).add("accountable");
      }
      for (const [role, roleActors] of Object.entries(raciRoles)) {
        for (const actorId of roleActors) {
          if (!assignments.has(actorId)) assignments.set(actorId, /* @__PURE__ */ new Set());
          assignments.get(actorId).add(role);
        }
      }
      for (const [actorId, assignedRoles] of assignments) {
        if (assignedRoles.size > 1 && !setEquals(assignedRoles, /* @__PURE__ */ new Set(["accountable", "responsible"]))) {
          errors.push(`stage ${stageId} actor ${actorId} has conflicting RACI roles ${[...assignedRoles].sort().join(", ")}`);
        }
      }
      const performers = stage.performedBy ?? [];
      if (!performers.length) {
        errors.push(`stage ${stageId} missing performedBy`);
      }
      for (const performer of performers) {
        if (!(performer in components)) {
          errors.push(`stage ${stageId} unknown performer ${performer}`);
        }
      }
      const text = `${stage.name ?? ""} ${stage.outcome ?? ""}`.toLowerCase();
      const hits = forbiddenTerms.filter((term) => text.includes(term));
      if (hits.length) {
        errors.push(`stage ${stageId} leaks technical terms: ${hits.join(", ")}`);
      }
      const stageRequirements = stage.requirements ?? [];
      if (!stageRequirements.length) {
        errors.push(`stage ${stageId} missing direct requirements`);
      }
      for (const requirementId of stageRequirements) {
        if (!(requirementId in requirements)) {
          errors.push(`stage ${stageId} unknown requirement ${requirementId}`);
        } else if (!(scenario.requirements ?? []).includes(requirementId)) {
          errors.push(`stage ${stageId} requirement ${requirementId} is not declared by scenario ${scenario.id}`);
        }
      }
      if (rules.requireRealizationPerStage ?? true) {
        const matches = realizationByStage.get(stageId) ?? [];
        if (matches.length !== 1) {
          errors.push(`stage ${stageId} must have exactly one realization, found ${matches.length}`);
        }
      }
    }
  }
  for (const requirement of Object.values(requirements)) {
    for (const capability of requirement.capabilities ?? []) {
      if (!(capability in index.capabilities)) {
        errors.push(`requirement ${requirement.id} unknown capability ${capability}`);
      }
    }
    for (const scenario of requirement.scenarios ?? []) {
      if (!(scenario in scenarios)) {
        errors.push(`requirement ${requirement.id} unknown scenario ${scenario}`);
      }
    }
  }
  for (const decision of Object.values(decisions)) {
    if (!decision.rationale) errors.push(`decision ${decision.id} missing rationale`);
    if (!decision.status) errors.push(`decision ${decision.id} missing status`);
    if (!(decision.requirements && decision.requirements.length)) {
      warnings.push(`decision ${decision.id} has no requirement trace`);
    }
    if (!(decision.targets && decision.targets.length)) {
      warnings.push(`decision ${decision.id} has no target trace`);
    }
    for (const requirementId of decision.requirements ?? []) {
      if (!(requirementId in requirements)) {
        errors.push(`decision ${decision.id} unknown requirement ${requirementId}`);
      }
    }
    for (const target of decision.targets ?? []) {
      if (!allIds.has(target)) {
        errors.push(`decision ${decision.id} unknown target ${target}`);
      }
    }
    if (planningRules.requireDecisionLifecycle) {
      for (const field of ["context", "alternatives", "consequences", "owner", "reviewTriggers"]) {
        if (!decision[field]) errors.push(`decision ${decision.id} missing lifecycle field ${field}`);
      }
      if (decision.owner && !allIds.has(decision.owner)) {
        errors.push(`decision ${decision.id} has unknown owner ${decision.owner}`);
      }
      if (decision.status === "accepted") {
        if (!decision.approver || !decision.decidedAt) {
          errors.push(`accepted decision ${decision.id} missing approver or decidedAt`);
        } else if (!allIds.has(decision.approver)) {
          errors.push(`decision ${decision.id} has unknown approver ${decision.approver}`);
        }
      }
      for (const evidenceId of decision.evidence ?? []) {
        if (!(evidenceId in index.references)) {
          errors.push(`decision ${decision.id} references unknown evidence ${evidenceId}`);
        }
      }
    }
  }
  if (planningRules.blockAcceptedDecisionsOnAssumptions) {
    const unresolvedAssumptionTargets = /* @__PURE__ */ new Set();
    for (const assumption of Object.values(index.assumptions)) {
      if (assumption.status === "unverified" || assumption.status === "to-validate") {
        for (const target of assumption.affects ?? []) unresolvedAssumptionTargets.add(target);
      }
    }
    for (const decision of Object.values(decisions)) {
      const blockedTargets = [...new Set(decision.targets ?? [])].filter((target) => unresolvedAssumptionTargets.has(target)).sort();
      if (decision.status === "accepted" && blockedTargets.length) {
        errors.push(`accepted decision ${decision.id} depends on unresolved assumptions affecting ${blockedTargets.join(", ")}`);
      }
    }
  }
  for (const reference of Object.values(index.references)) {
    if (!allIds.has(reference.target)) {
      errors.push(`reference ${reference.id} unknown target ${reference.target}`);
    }
    if (reference.verifiedBy && !allIds.has(reference.verifiedBy)) {
      errors.push(`reference ${reference.id} has unknown verifier ${reference.verifiedBy}`);
    }
    if (reference.status === "verified" && !["verifiedBy", "verifiedAt", "contentHash"].every((field) => reference[field])) {
      errors.push(`verified reference ${reference.id} missing verifier, date, or content hash`);
    }
  }
  for (const assumption of Object.values(index.assumptions)) {
    for (const target of assumption.affects ?? []) {
      if (!allIds.has(target)) {
        errors.push(`assumption ${assumption.id} unknown affected target ${target}`);
      }
    }
    if (planningRules.requireAssumptionLifecycle && (assumption.status === "unverified" || assumption.status === "to-validate")) {
      for (const field of ["owner", "validation", "fallback"]) {
        if (!assumption[field]) errors.push(`assumption ${assumption.id} missing lifecycle field ${field}`);
      }
      if (assumption.owner && !allIds.has(assumption.owner)) {
        errors.push(`assumption ${assumption.id} has unknown owner ${assumption.owner}`);
      }
    }
    for (const evidenceId of assumption.evidence ?? []) {
      if (!(evidenceId in index.references)) {
        errors.push(`assumption ${assumption.id} references unknown evidence ${evidenceId}`);
      }
    }
  }
  for (const realization of Object.values(index.realizations)) {
    const scenarioId = realization.scenario;
    const stageId = realization.stage;
    if (!(scenarioId in scenarios)) {
      errors.push(`realization ${realization.id} unknown scenario ${scenarioId}`);
    }
    if (!(stageId in stages)) {
      errors.push(`realization ${realization.id} unknown stage ${stageId}`);
    } else if (scenarioId && stageOwner[stageId] !== scenarioId) {
      errors.push(`realization ${realization.id} stage ${stageId} belongs to ${stageOwner[stageId]}`);
    }
    const implementations = realization.implementations ?? [];
    if (!implementations.length) {
      errors.push(`realization ${realization.id} has no implementations`);
    }
    for (const implementation of implementations) {
      const component = implementation.component;
      if (!(component in components)) {
        errors.push(`realization ${realization.id} unknown component ${component}`);
      }
      if (!implementation.role || !implementation.why) {
        errors.push(`realization ${realization.id} component ${component} missing role or why`);
      }
      if (!(implementation.decisions && implementation.decisions.length)) {
        errors.push(`realization ${realization.id} component ${component} missing decisions`);
      }
      for (const decision of implementation.decisions ?? []) {
        if (!(decision in decisions)) {
          errors.push(`realization ${realization.id} unknown decision ${decision}`);
        }
      }
    }
    for (const flow of realization.dataFlows ?? []) {
      if (!(flow in flows)) errors.push(`realization ${realization.id} unknown data flow ${flow}`);
    }
    for (const screen of realization.uiScreens ?? []) {
      if (!(screen in screens)) errors.push(`realization ${realization.id} unknown UI screen ${screen}`);
    }
  }
  for (const schema of Object.values(schemas)) {
    if (schema.component && !(schema.component in components)) {
      errors.push(`schema ${schema.id} unknown component ${schema.component}`);
    }
    const fieldIds = /* @__PURE__ */ new Set();
    for (const field of schema.fields ?? []) {
      const fieldId = field.id;
      if (!fieldId) {
        errors.push(`schema ${schema.id} has field without id`);
      } else if (fieldIds.has(fieldId)) {
        errors.push(`schema ${schema.id} duplicate field ${fieldId}`);
      }
      fieldIds.add(fieldId);
    }
    for (const relation of schema.relationships ?? []) {
      if (!(relation.to in schemas)) {
        errors.push(`schema ${schema.id} unknown related schema ${relation.to}`);
      }
    }
  }
  validateDataverseSemantics(semantic, index, errors, warnings);
  for (const flow of Object.values(flows)) {
    for (const endpoint of ["from", "to"]) {
      if (!(flow[endpoint] in components)) {
        errors.push(`data flow ${flow.id} unknown ${endpoint} ${flow[endpoint]}`);
      }
    }
    for (const via of flow.via ?? []) {
      if (!(via in components)) errors.push(`data flow ${flow.id} unknown via component ${via}`);
    }
    if (!(flow.schemas && flow.schemas.length)) {
      errors.push(`data flow ${flow.id} has no schemas`);
    }
    for (const schemaId of flow.schemas ?? []) {
      if (!(schemaId in schemas)) errors.push(`data flow ${flow.id} unknown schema ${schemaId}`);
    }
    if (flow.scenario && !(flow.scenario in scenarios)) {
      errors.push(`data flow ${flow.id} unknown scenario ${flow.scenario}`);
    }
    if (flow.trigger && !(flow.trigger in triggers)) {
      errors.push(`data flow ${flow.id} unknown trigger ${flow.trigger}`);
    }
    if (flow.stage && !(flow.stage in stages)) {
      errors.push(`data flow ${flow.id} unknown stage ${flow.stage}`);
    }
    if (flow.scenario && flow.stage in stages && stageOwner[flow.stage] !== flow.scenario) {
      errors.push(`data flow ${flow.id} stage ${flow.stage} does not belong to scenario ${flow.scenario}`);
    }
    for (const scenarioId of flow.usedByScenarios ?? []) {
      if (!(scenarioId in scenarios)) {
        errors.push(`data flow ${flow.id} unknown usedByScenarios reference ${scenarioId}`);
      }
    }
    for (const stageId of flow.usedByStages ?? []) {
      if (!(stageId in stages)) {
        errors.push(`data flow ${flow.id} unknown usedByStages reference ${stageId}`);
      } else if (flow.usedByScenarios && flow.usedByScenarios.length && !(flow.usedByScenarios ?? []).includes(stageOwner[stageId])) {
        errors.push(`data flow ${flow.id} stage ${stageId} belongs to scenario ${stageOwner[stageId]}, which is not in usedByScenarios`);
      }
    }
  }
  const referencedSchemas = /* @__PURE__ */ new Set();
  for (const flow of Object.values(flows)) {
    for (const schemaId of flow.schemas ?? []) referencedSchemas.add(schemaId);
  }
  for (const screen of Object.values(screens)) {
    for (const binding of screen.dataBindings ?? []) referencedSchemas.add(binding.schema);
  }
  for (const board of Object.values(storyboards)) {
    for (const frame of board.frames ?? []) {
      for (const schemaId of frame.dataSchemas ?? []) referencedSchemas.add(schemaId);
    }
  }
  for (const view of semantic.views ?? []) {
    for (const schemaId of view.schemas ?? []) referencedSchemas.add(schemaId);
  }
  for (const schemaId of Object.keys(schemas)) {
    if (!referencedSchemas.has(schemaId)) {
      warnings.push(`data schema ${schemaId} is not used by a flow, UI binding, storyboard, or data view`);
    }
  }
  const usedChoiceSets = /* @__PURE__ */ new Set();
  for (const schema of Object.values(schemas)) {
    for (const field of schema.fields ?? []) {
      if (field.choiceSet) usedChoiceSets.add(field.choiceSet);
    }
  }
  for (const choiceSetId of Object.keys(index.choiceSets)) {
    if (!usedChoiceSets.has(choiceSetId)) {
      warnings.push(`choice set ${choiceSetId} is declared but unused`);
    }
  }
  const decisionTargets = /* @__PURE__ */ new Set();
  for (const decision of Object.values(decisions)) {
    for (const target of decision.targets ?? []) decisionTargets.add(target);
  }
  const realizedComponents = /* @__PURE__ */ new Set();
  for (const realization of Object.values(index.realizations)) {
    for (const implementation of realization.implementations ?? []) realizedComponents.add(implementation.component);
  }
  const flowComponents = /* @__PURE__ */ new Set();
  for (const flow of Object.values(flows)) {
    for (const componentId of [flow.from, flow.to, ...flow.via ?? []]) flowComponents.add(componentId);
  }
  const uiComponents = /* @__PURE__ */ new Set();
  for (const screen of Object.values(screens)) uiComponents.add(screen.component);
  const legacyExceptionTargets = /* @__PURE__ */ new Set();
  for (const exception of Object.values(legacyExceptions)) {
    if (exception.status === "approved" || exception.status === "temporary") {
      for (const componentId of exception.affectedComponents ?? []) legacyExceptionTargets.add(componentId);
    }
  }
  for (const component of Object.values(components)) {
    if (!component.technology) continue;
    if (!component.purpose) {
      errors.push(`technology component ${component.id} missing purpose`);
    }
    const traced = decisionTargets.has(component.id) || realizedComponents.has(component.id) || flowComponents.has(component.id) || uiComponents.has(component.id) || legacyExceptionTargets.has(component.id);
    if (!traced) {
      errors.push(`technology component ${component.id} has no trace to a decision, realization, data flow, UI screen, or approved legacy exception`);
    }
  }
  const prototypeText = {};
  const prototypeContracts = {};
  for (const prototype of Object.values(prototypes)) {
    const uri = prototype.uri ?? "";
    if (uri && !["http://", "https://", "repo://", "docs://"].some((scheme) => uri.startsWith(scheme))) {
      let prototypePath;
      try {
        prototypePath = resolvePrototypePath(modelDir, uri);
      } catch (error) {
        errors.push(`prototype ${prototype.id} ${error.message}`);
        continue;
      }
      if (!fs4.existsSync(prototypePath)) {
        errors.push(`prototype ${prototype.id} missing file ${prototypePath}`);
      } else if ([".html", ".htm"].includes(path3.extname(prototypePath).toLowerCase())) {
        prototypeText[prototype.id] = fs4.readFileSync(prototypePath, "utf8");
        prototypeContracts[prototype.id] = prototypeContract(prototypeText[prototype.id]);
      }
    }
  }
  for (const screen of Object.values(screens)) {
    if (!(screen.prototype in prototypes)) {
      errors.push(`screen ${screen.id} unknown prototype ${screen.prototype}`);
    }
    if (!(screen.component in components)) {
      errors.push(`screen ${screen.id} unknown component ${screen.component}`);
    }
    for (const actor of screen.actors ?? []) {
      if (!actors.has(actor)) errors.push(`screen ${screen.id} unknown actor ${actor}`);
    }
    for (const binding of screen.dataBindings ?? []) {
      const schemaId = binding.schema;
      if (!(schemaId in schemas)) {
        errors.push(`screen ${screen.id} unknown schema ${schemaId}`);
      } else if (!new Set((schemas[schemaId].fields ?? []).map((f) => f.id)).has(binding.field)) {
        errors.push(`screen ${screen.id} unknown field ${schemaId}.${binding.field}`);
      }
    }
    const source = prototypeText[screen.prototype] ?? "";
    const contract = prototypeContracts[screen.prototype];
    if (source && contract) {
      const screenElements = contract.elements["data-screen-id"][screen.id] ?? [];
      if (!screenElements.length) {
        errors.push(`prototype for screen ${screen.id} does not contain matching data-screen-id`);
      } else if (screenElements.length > 1) {
        errors.push(`prototype for screen ${screen.id} contains duplicate data-screen-id elements`);
      }
      if (!selectorTargets(screen.selector, "data-screen-id", screen.id)) {
        errors.push(`screen ${screen.id} selector does not target its data-screen-id`);
      }
      if (screenElements.length) {
        const physicalRoute = screenElements[0]["data-route"];
        const validRoutes = /* @__PURE__ */ new Set([removePrefix(screen.id, "screen-")]);
        if (physicalRoute) validRoutes.add(removePrefix(physicalRoute, "#"));
        if (!validRoutes.has(removePrefix(String(screen.route ?? ""), "#"))) {
          errors.push(`screen ${screen.id} route ${screen.route} does not match its physical prototype route`);
        }
      }
    }
    for (const action of screen.actions ?? []) {
      if (action.stage && !(action.stage in stages)) {
        errors.push(`action ${action.id} unknown stage ${action.stage}`);
      }
      if (action.trigger && !(action.trigger in triggers)) {
        errors.push(`action ${action.id} unknown trigger ${action.trigger}`);
      }
      if (action.invokes && !(action.invokes in components)) {
        errors.push(`action ${action.id} unknown component ${action.invokes}`);
      }
      if (source && contract) {
        const actionElements = contract.elements["data-action-id"][action.id] ?? [];
        if (!actionElements.length) {
          errors.push(`prototype for action ${action.id} does not contain matching data-action-id`);
        } else if (actionElements.length > 1) {
          errors.push(`prototype for action ${action.id} contains duplicate data-action-id elements`);
        }
      }
    }
    if (planningRules.requireUiStates && !(screen.states && screen.states.length)) {
      errors.push(`screen ${screen.id} has no modeled UI states`);
    }
    for (const state of screen.states ?? []) {
      if (source && contract) {
        const stateElements = contract.elements["data-state-id"][state.id] ?? [];
        if (!stateElements.length) {
          errors.push(`prototype for UI state ${state.id} does not contain matching data-state-id`);
        } else if (stateElements.length > 1) {
          errors.push(`prototype for UI state ${state.id} contains duplicate data-state-id elements`);
        }
        if (!selectorTargets(state.selector, "data-state-id", state.id)) {
          errors.push(`UI state ${state.id} selector does not target its data-state-id`);
        }
      }
    }
  }
  for (const storyboard of Object.values(storyboards)) {
    if (!(storyboard.scenario in scenarios)) {
      errors.push(`storyboard ${storyboard.id} unknown scenario ${storyboard.scenario}`);
    }
    if (!(storyboard.prototype in prototypes)) {
      errors.push(`storyboard ${storyboard.id} unknown prototype ${storyboard.prototype}`);
    }
    if (!actors.has(storyboard.actor)) {
      errors.push(`storyboard ${storyboard.id} unknown actor ${storyboard.actor}`);
    }
    const sequences = [];
    for (const frame of storyboard.frames ?? []) {
      sequences.push(frame.sequence);
      if (!(frame.stage in stages)) {
        errors.push(`storyboard ${storyboard.id} unknown stage ${frame.stage}`);
      }
      if (!(frame.screen in screens)) {
        errors.push(`storyboard ${storyboard.id} unknown screen ${frame.screen}`);
      }
      if (frame.action && !(frame.action in actions)) {
        errors.push(`storyboard ${storyboard.id} unknown action ${frame.action}`);
      } else if (frame.action) {
        const validScreenActions = frame.screen in screens ? new Set((screens[frame.screen].actions ?? []).map((item) => item.id)) : /* @__PURE__ */ new Set();
        if (!validScreenActions.has(frame.action)) {
          errors.push(`storyboard ${storyboard.id} action ${frame.action} does not belong to screen ${frame.screen}`);
        }
        const actionStage = actions[frame.action].stage;
        if (actionStage && actionStage !== frame.stage) {
          if (!["attempt", "handoff"].includes(frame.stageAlignment) || !frame.stageAlignmentReason) {
            errors.push(`storyboard ${storyboard.id} action ${frame.action} belongs to stage ${actionStage}, not ${frame.stage}, without explicit attempt or handoff semantics`);
          }
        } else if (frame.stageAlignment) {
          errors.push(`storyboard ${storyboard.id} frame ${frame.sequence} declares unnecessary stageAlignment`);
        }
      }
      if (frame.state && !(frame.state in states)) {
        errors.push(`storyboard ${storyboard.id} unknown UI state ${frame.state}`);
      } else if (frame.state && states[frame.state].screen !== frame.screen) {
        errors.push(`storyboard ${storyboard.id} UI state ${frame.state} does not belong to screen ${frame.screen}`);
      }
      for (const schemaId of frame.dataSchemas ?? []) {
        if (!(schemaId in schemas)) {
          errors.push(`storyboard ${storyboard.id} unknown schema ${schemaId}`);
        }
      }
    }
    const sortedSequences = [...sequences].sort((a, b) => a - b);
    const isOrdered = sequences.every((value, i) => value === sortedSequences[i]);
    if (!isOrdered || sequences.length !== new Set(sequences).size) {
      errors.push(`storyboard ${storyboard.id} frame sequence is not unique and ordered`);
    }
    const scenarioId = storyboard.scenario;
    if (scenarioId in scenarios) {
      const expected = new Set((scenarios[scenarioId].stages ?? []).map((stage) => stage.id));
      const actual = new Set((storyboard.frames ?? []).map((frame) => frame.stage));
      const missing = sortedDiff(expected, actual);
      const extra = sortedDiff(actual, expected);
      if (missing.length) {
        errors.push(`storyboard ${storyboard.id} missing scenario stages: ${missing.join(", ")}`);
      }
      if (extra.length) {
        errors.push(`storyboard ${storyboard.id} contains stages from another scenario: ${extra.join(", ")}`);
      }
    }
  }
  const storyboardScenarios = /* @__PURE__ */ new Set();
  for (const storyboard of Object.values(storyboards)) storyboardScenarios.add(storyboard.scenario);
  for (const scenarioId of Object.keys(scenarios)) {
    if (!storyboardScenarios.has(scenarioId)) {
      errors.push(`scenario ${scenarioId} has no storyboard`);
    }
  }
  let requiredPlan = false;
  let requiredOverview = false;
  const logicViewElements = /* @__PURE__ */ new Set();
  const allRelationships = semantic.relationships ?? [];
  const reportOrphans = (viewId, label, nodeIds, explicit) => {
    const nodeSet = new Set(nodeIds.filter(Boolean));
    if (nodeSet.size < 2) return;
    const connected = /* @__PURE__ */ new Set();
    const edges = explicit !== void 0 && explicit !== null ? allRelationships.filter((rel) => explicit.includes(rel.id)) : allRelationships.filter((rel) => nodeSet.has(rel.from) && nodeSet.has(rel.to));
    for (const edge of edges) {
      connected.add(edge.from);
      connected.add(edge.to);
    }
    for (const id of nodeSet) {
      const parent = components[id]?.parent;
      if (parent && nodeSet.has(parent)) {
        connected.add(id);
        connected.add(parent);
      }
    }
    for (const id of nodeSet) {
      if (!connected.has(id)) {
        errors.push(
          `view ${viewId} element ${id} is not connected to anything else in the ${label} \u2014 add a relationship or place it in a container`
        );
      }
    }
  };
  for (const view of semantic.views ?? []) {
    const viewId = view.id ?? "<unknown>";
    const kind = view.type;
    if (!SUPPORTED_VIEW_TYPES.has(kind)) {
      errors.push(`view ${viewId} has unsupported Mermaid view type ${kind}`);
    }
    if (planningRules.requireViewAudiences) {
      if (!(view.audiences && view.audiences.length) || !(view.concerns && view.concerns.length)) {
        errors.push(`view ${viewId} missing audiences or concerns`);
      }
      for (const stakeholderId of view.audiences ?? []) {
        if (!(stakeholderId in stakeholders)) {
          errors.push(`view ${viewId} references unknown stakeholder ${stakeholderId}`);
        }
      }
      for (const concernId of view.concerns ?? []) {
        if (!(concernId in concerns)) {
          errors.push(`view ${viewId} references unknown concern ${concernId}`);
        }
      }
    }
    if (String(view.notation ?? "mermaid").toLowerCase() !== "mermaid" || String(view.renderer ?? "mermaid").toLowerCase() !== "mermaid") {
      errors.push(`view ${viewId} must use Mermaid`);
    }
    if (kind === "planTraceability" && view.required) requiredPlan = true;
    if (kind === "solutionOverview" && view.required) {
      requiredOverview = true;
      const primaryCount = (view.groups ?? []).reduce((sum, group) => sum + (group.elements ?? []).length, 0);
      const limit = view.presentation?.maximumPrimaryElements ?? (rules.overviewMaximumPrimaryElements ?? 16);
      if (primaryCount > limit) {
        errors.push(`overview ${viewId} has ${primaryCount} elements, maximum ${limit}`);
      }
    }
    if (kind === "solutionContext") {
      reportOrphans(viewId, "solution context", [...view.actors ?? [], view.system, ...view.externalSystems ?? []]);
    }
    if (kind === "solutionOverview") {
      reportOrphans(
        viewId,
        "whole-solution overview",
        (view.groups ?? []).flatMap((group) => group.elements ?? []),
        view.includeRelationships
      );
    }
    if (kind === "deployment") {
      reportOrphans(viewId, "deployment view", view.nodes ?? [], view.includeRelationships);
    }
    if (kind === "logicDeterminism") {
      for (const element of view.includeElements ?? []) logicViewElements.add(element);
      for (const componentId of view.includeElements ?? []) {
        if (componentId in components && !components[componentId].logic) {
          errors.push(`logic determinism view ${viewId} includes component without logic metadata ${componentId}`);
        }
      }
    }
    if (view.dynamic) {
      const lineage = view.triggerLineage ?? {};
      if (!lineage.required) {
        errors.push(`dynamic view ${viewId} missing trigger lineage`);
      }
      if (kind !== "capabilityResponsibility" && kind !== "scenarioStoryboard") {
        if (!(lineage.rootTrigger in triggers)) {
          errors.push(`dynamic view ${viewId} has unknown root trigger`);
        }
        if (!(lineage.path && lineage.path.length)) {
          errors.push(`dynamic view ${viewId} has empty lineage`);
        }
        for (const reference of lineage.path ?? []) {
          if (!allIds.has(reference)) {
            errors.push(`dynamic view ${viewId} has unknown lineage element ${reference}`);
          }
        }
      }
    }
    const refFields = [
      ["actors", "components"],
      ["externalSystems", "components"],
      ["nodes", "components"],
      ["includeElements", "components"],
      ["includeRelationships", "relationships"],
      ["requirements", "requirements"],
      ["scenarios", "scenarios"],
      ["schemas", "dataSchemas"],
      ["dataFlows", "dataFlows"],
      ["storyboards", "storyboards"],
      ["boundaries", "boundaries"],
      ["crossings", "crossings"]
    ];
    for (const [field, collection] of refFields) {
      for (const reference of view[field] ?? []) {
        if (!(reference in index[collection])) {
          errors.push(`view ${viewId} unknown ${collection} reference ${reference}`);
        }
      }
    }
    if (view.system && !(view.system in components)) {
      errors.push(`view ${viewId} unknown system ${view.system}`);
    }
    if (view.scenario && !(view.scenario in scenarios)) {
      errors.push(`view ${viewId} unknown scenario ${view.scenario}`);
    }
    for (const group of view.groups ?? []) {
      for (const element of group.elements ?? []) {
        if (!(element in components)) {
          errors.push(`view ${viewId} unknown group element ${element}`);
        }
      }
    }
    if (kind === "runtimeSequence") {
      const participants = view.sequence?.participants ?? [];
      for (const participant of view.sequence?.participants ?? []) {
        if (!(participant in components)) {
          errors.push(`view ${viewId} unknown participant ${participant}`);
        }
      }
      for (const message of view.sequence?.messages ?? []) {
        for (const endpoint of ["from", "to"]) {
          if (!participants.includes(message[endpoint])) {
            errors.push(`view ${viewId} sequence message has unknown ${endpoint} participant ${message[endpoint]}`);
          }
        }
      }
    }
  }
  for (const requiredKind of planningRules.requiredViewTypes ?? []) {
    if (!(semantic.views ?? []).some((view) => view.type === requiredKind)) {
      errors.push(`planning profile requires a ${requiredKind} view`);
    }
  }
  if (!requiredPlan) errors.push("required plan traceability view missing");
  if (!requiredOverview) errors.push("required whole-solution overview missing");
  const declaredLogicComponents = new Set(
    Object.entries(components).filter(([, component]) => component.logic).map(([id]) => id)
  );
  const probabilisticComponents = new Set(
    [...declaredLogicComponents].filter((componentId) => {
      const determinism = (components[componentId].logic ?? {}).determinism;
      return determinism === "probabilistic" || determinism === "hybrid";
    })
  );
  if (declaredLogicComponents.size) {
    const missingLogicView = sortedDiff(declaredLogicComponents, logicViewElements);
    if (missingLogicView.length) {
      errors.push(`logic determinism view missing declared logic components: ${missingLogicView.join(", ")}`);
    }
  }
  if (probabilisticComponents.size) {
    const realizedComponentsByStage = /* @__PURE__ */ new Map();
    for (const realization of semantic.realizations ?? []) {
      for (const implementation of realization.implementations ?? []) {
        const key = implementation.component;
        if (!realizedComponentsByStage.has(key)) realizedComponentsByStage.set(key, []);
        realizedComponentsByStage.get(key).push(realization.stage);
      }
    }
    for (const componentId of [...probabilisticComponents].sort()) {
      if (!realizedComponentsByStage.get(componentId)?.length) {
        errors.push(`probabilistic component ${componentId} has no realized stage for RACI traceability`);
      }
      const guards = new Set((components[componentId].logic ?? {}).guardComponents ?? []);
      const missingGuards = sortedDiff(guards, logicViewElements);
      if (missingGuards.length) {
        errors.push(`logic determinism view missing guards for ${componentId}: ${missingGuards.join(", ")}`);
      }
    }
  }
  for (const boundary of Object.values(index.boundaries)) {
    for (const reference of boundary.contains ?? []) {
      if (!(reference in components)) {
        errors.push(`boundary ${boundary.id} unknown component ${reference}`);
      }
    }
  }
  for (const crossing of Object.values(index.crossings)) {
    if (!(crossing.edge in relationships)) {
      errors.push(`crossing ${crossing.id} unknown edge`);
    }
    if (!(crossing.boundary in index.boundaries)) {
      errors.push(`crossing ${crossing.id} unknown boundary`);
    }
    if (!(crossing.authentication ?? {}).method) {
      errors.push(`crossing ${crossing.id} missing authentication`);
    }
    if (!(crossing.authorization ?? {}).model) {
      errors.push(`crossing ${crossing.id} missing authorization`);
    }
    if (!(crossing.identity ?? {}).effectiveIdentity) {
      errors.push(`crossing ${crossing.id} missing effective identity`);
    }
    for (const flow of crossing.dataFlows ?? []) {
      if (!(flow in flows)) errors.push(`crossing ${crossing.id} unknown data flow ${flow}`);
    }
  }
  const businessUnits = index.businessUnits;
  const securityRoles = index.securityRoles;
  const teams = index.teams;
  if (Object.keys(businessUnits).length) {
    const roots = Object.values(businessUnits).filter((unit) => !unit.parent);
    if (roots.length !== 1) {
      errors.push(`business units require exactly one root, found ${roots.length}`);
    }
    for (const unit of Object.values(businessUnits)) {
      const parent = unit.parent;
      if (parent && !(parent in businessUnits)) {
        errors.push(`business unit ${unit.id} unknown parent ${parent}`);
      }
      const chain = /* @__PURE__ */ new Set();
      let cursor = parent;
      while (cursor) {
        if (cursor === unit.id || chain.has(cursor)) {
          errors.push(`business unit ${unit.id} has a cyclic parent chain`);
          break;
        }
        chain.add(cursor);
        cursor = (businessUnits[cursor] ?? {}).parent;
      }
    }
  }
  for (const role of Object.values(securityRoles)) {
    for (const privilege of role.tablePrivileges ?? []) {
      if (!(privilege.schema in schemas)) {
        errors.push(`security role ${role.id} references unknown table ${privilege.schema}`);
      }
    }
  }
  for (const team of Object.values(teams)) {
    const membership = team.membership ?? {};
    if (membership.source === "entraGroup" && !membership.entraGroup) {
      errors.push(`team ${team.id} declares an Entra group source without naming the group`);
    } else if (membership.source !== "entraGroup") {
      warnings.push(`team ${team.id} is not backed by a Microsoft Entra ID group; prefer Entra group teams that carry roles`);
    }
    if (team.teamType === "access" && (team.roleAssignments && team.roleAssignments.length)) {
      errors.push(`access team ${team.id} must not carry security role assignments`);
    }
    for (const assignment of team.roleAssignments ?? []) {
      if (!(assignment.role in securityRoles)) {
        errors.push(`team ${team.id} references unknown security role ${assignment.role}`);
      }
      if (!(assignment.businessUnit in businessUnits)) {
        errors.push(`team ${team.id} references unknown business unit ${assignment.businessUnit}`);
      }
    }
  }
  for (const [schemaId, schema] of Object.entries(schemas)) {
    const ownershipType = schema.ownershipType;
    const owningUnit = schema.owningBusinessUnit;
    const owningTeam = schema.owningTeam;
    if (owningUnit && !(owningUnit in businessUnits)) {
      errors.push(`data schema ${schemaId} references unknown owning business unit ${owningUnit}`);
    }
    if (owningTeam && !(owningTeam in teams)) {
      errors.push(`data schema ${schemaId} references unknown owning team ${owningTeam}`);
    }
    if (ownershipType === "organization" && (owningUnit || owningTeam)) {
      errors.push(`organization-owned data schema ${schemaId} must not declare an owning business unit or team`);
    }
    if (ownershipType === "team" && !owningTeam) {
      errors.push(`team-owned data schema ${schemaId} must declare an owning team`);
    }
  }
  if (planningRules.requireExternalCrossingCoverage) {
    const crossingFlows = /* @__PURE__ */ new Set();
    for (const crossing of Object.values(index.crossings)) {
      for (const flowId of crossing.dataFlows ?? []) crossingFlows.add(flowId);
    }
    for (const flow of Object.values(flows)) {
      if ([flow.from, flow.to].some((endpoint) => externalComponents.has(endpoint)) && !crossingFlows.has(flow.id)) {
        errors.push(`external data flow ${flow.id} has no security crossing`);
      }
    }
  }
  if (rules.forbidSingleItemLeafFolders ?? true) {
    const directories = [];
    const walkDirs = (dir) => {
      for (const entry of fs4.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const full = path3.join(dir, entry.name);
          directories.push(full);
          walkDirs(full);
        }
      }
    };
    walkDirs(modelDir);
    directories.sort((a, b) => {
      const ka = process.platform === "win32" ? a.replace(/\\/g, "/").toLowerCase() : a;
      const kb = process.platform === "win32" ? b.replace(/\\/g, "/").toLowerCase() : b;
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
    for (const directory of directories) {
      const entries = fs4.readdirSync(directory, { withFileTypes: true });
      const directYaml = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".yaml"));
      const directDirs = entries.filter((entry) => entry.isDirectory());
      if (directYaml.length === 1 && !directDirs.length) {
        errors.push(`single-item leaf folder is redundant: ${path3.relative(modelDir, directory)}`);
      }
    }
  }
  for (const { path: docPath, document: rawDocument } of loadedDocs) {
    for (const finding of [...new Set(legacyReferences(rawDocument))].sort()) {
      errors.push(`legacy PlantUML or UML setting in ${docPath}: ${finding}`);
    }
  }
  for (const finding of [...new Set(legacyReferences(profileDocument))].sort()) {
    errors.push(`legacy PlantUML or UML setting in profile: ${finding}`);
  }
  for (const assumption of semantic.assumptions ?? []) {
    if (assumption.status === "unverified" || assumption.status === "to-validate") {
      warnings.push(`assumption ${assumption.id} remains ${assumption.status}`);
    }
  }
  return { errors, warnings };
}

// src/lint.ts
var import_yaml2 = __toESM(require_dist(), 1);
import fs5 from "node:fs";
import path4 from "node:path";
function issueCode(message) {
  const lowered = message.toLowerCase();
  const patterns = [
    ["duplicate", "REF001"],
    ["missing source", "REF002"],
    ["missing target", "REF003"],
    ["unknown", "REF004"],
    ["dataverse", "DAT001"],
    ["choice", "DAT002"],
    ["foreign key", "DAT003"],
    ["relationship", "DAT004"],
    ["storyboard", "UI001"],
    ["prototype", "UI002"],
    ["technology", "TEC001"],
    ["realization", "TRC001"],
    ["requirement", "TRC002"],
    ["security", "SEC001"],
    ["crossing", "SEC002"],
    ["view", "VIEW001"],
    ["single-item", "LAY001"],
    ["assumption", "REV001"]
  ];
  for (const [fragment, code] of patterns) {
    if (lowered.includes(fragment)) return code;
  }
  return "SEM001";
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function toPosix(value) {
  return value.split(path4.sep).join("/");
}
function recordOriginMap(semantic, loadedDocs, modelDir) {
  const knownIds = /* @__PURE__ */ new Set();
  for (const entry of iterAddressableRecords(semantic)) {
    if (entry.id) knownIds.add(entry.id);
  }
  const origins = {};
  const packageRoot = path4.dirname(path4.resolve(modelDir));
  function idNodes(node, lineCounter) {
    const found = [];
    if ((0, import_yaml2.isMap)(node)) {
      for (const item of node.items) {
        if ((0, import_yaml2.isScalar)(item.key) && String(item.key.value) === "id" && (0, import_yaml2.isScalar)(item.value)) {
          const range = item.value.range;
          const line = range ? lineCounter.linePos(range[0]).line : 1;
          found.push({ value: String(item.value.value), line });
        }
        found.push(...idNodes(item.value ?? null, lineCounter));
      }
    } else if ((0, import_yaml2.isSeq)(node)) {
      for (const child of node.items) {
        found.push(...idNodes(child, lineCounter));
      }
    }
    return found;
  }
  for (const { path: docPath } of loadedDocs) {
    const resolved = path4.resolve(docPath);
    let uri;
    const rel = path4.relative(packageRoot, resolved);
    if (rel && !rel.startsWith("..") && !path4.isAbsolute(rel)) {
      uri = toPosix(rel);
    } else {
      uri = path4.basename(docPath);
    }
    const content = fs5.readFileSync(docPath, "utf8");
    const lineCounter = new import_yaml2.LineCounter();
    const doc = (0, import_yaml2.parseDocument)(content, { lineCounter, version: "1.1", merge: true, uniqueKeys: false });
    for (const idNode of idNodes(doc.contents ?? null, lineCounter)) {
      if (knownIds.has(idNode.value) && !(idNode.value in origins)) {
        origins[idNode.value] = { uri, line: idNode.line };
      }
    }
  }
  return origins;
}
function issueLocation(message, origins) {
  const matches = [];
  for (const recordId of Object.keys(origins)) {
    const pattern = new RegExp(`(?<![A-Za-z0-9._-])${escapeRegExp(recordId)}(?![A-Za-z0-9._-])`);
    if (pattern.test(message)) matches.push(recordId);
  }
  if (!matches.length) return null;
  let best = matches[0];
  for (const candidate of matches) {
    if (candidate.length > best.length) best = candidate;
  }
  return origins[best];
}
function lintReport(semantic, errors, warnings, origins = null) {
  const resolvedOrigins = origins ?? {};
  const issue = (level, message) => {
    const result = { level, code: issueCode(message), message };
    const location = issueLocation(message, resolvedOrigins);
    if (location) result.location = location;
    return result;
  };
  const issues = [
    ...errors.map((item) => issue("error", item)),
    ...warnings.map((item) => issue("warning", item))
  ];
  return {
    model: semantic.id ?? null,
    name: semantic.name ?? null,
    summary: { errors: errors.length, warnings: warnings.length, issues: issues.length },
    issues,
    meaning: {
      errors: "Provable structural, referential, or cross-layer inconsistencies.",
      warnings: "Likely omissions or facts that require human confirmation.",
      scope: "A clean lint result proves internal consistency, not business truth or product suitability."
    }
  };
}
function lintMarkdown(report) {
  const lines = [
    `# Model lint report: ${report.name}`,
    "",
    `- **Errors:** ${report.summary.errors}`,
    `- **Warnings:** ${report.summary.warnings}`,
    "",
    report.meaning.scope,
    "",
    "## Findings",
    ""
  ];
  if (!report.issues.length) {
    lines.push("No findings.");
  } else {
    for (const issue of report.issues) {
      const location = issue.location;
      const suffix = location ? ` (${location.uri}:${location.line})` : "";
      lines.push(`- **${issue.level.toUpperCase()} ${issue.code}:** ${issue.message}${suffix}`);
    }
  }
  return lines.join("\n") + "\n";
}
function lintSarif(report) {
  const rules = {};
  const results = [];
  for (const issue of report.issues) {
    if (!(issue.code in rules)) {
      rules[issue.code] = { id: issue.code, shortDescription: { text: issue.code } };
    }
    const result = { ruleId: issue.code, level: issue.level, message: { text: issue.message } };
    if (issue.location) {
      const location = issue.location;
      result.locations = [{
        physicalLocation: {
          artifactLocation: { uri: location.uri },
          region: { startLine: location.line }
        }
      }];
    }
    results.push(result);
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{ tool: { driver: { name: "solution-architecture-lint", rules: Object.values(rules) } }, results }]
  };
}

// src/mermaid.ts
import { spawnSync } from "node:child_process";
import fs6 from "node:fs";
import path5 from "node:path";
function uniq(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}
function semanticLabel(profile, componentType) {
  return profile?.semanticLabels?.[componentType]?.label ?? componentType;
}
function technologyLabel(component) {
  const tech = component.technology ?? {};
  const product = tech.product;
  const platform = tech.platform;
  if (product && platform && !platform.toLowerCase().includes(product.toLowerCase())) {
    return `${product} \xB7 ${platform}`;
  }
  return product || platform || "";
}
var PLUGIN_STAGE_LABELS = {
  PreValidation: "Pre-validation",
  PreOperation: "Pre-operation",
  MainOperation: "Main operation",
  PostOperation: "Post-operation"
};
var PLUGIN_MODE_LABELS = { Synchronous: "Sync", Asynchronous: "Async" };
function pluginStepLabel(step) {
  const parts = [step.message];
  const stage = PLUGIN_STAGE_LABELS[step.stage ?? ""] ?? (step.stage ?? "");
  if (stage) parts.push(stage);
  const mode = PLUGIN_MODE_LABELS[step.mode ?? ""] ?? (step.mode ?? "");
  if (mode) parts.push(mode);
  return parts.join(" \xB7 ");
}
function pluginStepsDetail(component) {
  const steps = component.pluginSteps || [];
  if (!steps.length) return "";
  if (steps.length === 1) return `Step: ${pluginStepLabel(steps[0])}`;
  return `${steps.length} steps: ` + steps.map((step) => pluginStepLabel(step)).join("; ");
}
function componentNode(component, profile, showTechnology = false) {
  let label = `${esc(component.name)}<br/>\xAB${esc(semanticLabel(profile, component.type))}\xBB`;
  if (showTechnology && technologyLabel(component)) {
    label += `<br/>${esc(technologyLabel(component))}`;
  }
  const nodeId = safe(component.id);
  const shape = profile?.semanticLabels?.[component.type]?.shape;
  if (shape === "actor" || component.type === "actor") {
    return `${nodeId}(["${label}"])`;
  }
  if (shape === "database" || component.type === "dataverse" || component.type === "table") {
    return `${nodeId}[("${label}")]`;
  }
  if (shape === "interface" || component.type === "customApi") {
    return `${nodeId}{"${label}"}`;
  }
  return `${nodeId}["${label}"]`;
}
function relationshipsFor(semantic, nodeIds, explicit) {
  if (explicit !== void 0 && explicit !== null) {
    const selected = new Set(explicit);
    return semantic.relationships.filter((item) => selected.has(item.id));
  }
  const ids = new Set(nodeIds);
  return semantic.relationships.filter((item) => ids.has(item.from) && ids.has(item.to));
}
function resolve(view, semantic) {
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const base = { view: view.id, kind: view.type, name: view.name, purpose: view.purpose };
  const kind = view.type;
  const components = index.components;
  if (kind === "planTraceability") {
    const reqs = view.requirements.map((item) => index.requirements[item]);
    const caps = [...new Set(reqs.flatMap((req) => req.capabilities ?? []))].sort();
    const scens = [...new Set(reqs.flatMap((req) => req.scenarios ?? []))].sort();
    return {
      ...base,
      requirements: reqs,
      capabilities: caps.map((item) => index.capabilities[item]),
      scenarios: scens.map((item) => index.scenarios[item])
    };
  }
  if (kind === "solutionContext") {
    const ids = [...view.actors, view.system, ...view.externalSystems];
    return {
      ...base,
      nodes: ids.map((item) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      groups: [
        { name: "People", elements: view.actors },
        { name: "Solution", elements: [view.system] },
        { name: "External systems", elements: view.externalSystems }
      ]
    };
  }
  if (kind === "solutionOverview") {
    const ids = view.groups.flatMap((group) => group.elements);
    return {
      ...base,
      nodes: ids.map((item) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      groups: view.groups,
      showTechnology: view.presentation?.showTechnology ?? false
    };
  }
  if (kind === "capabilityResponsibility") {
    return {
      ...base,
      scenarios: view.scenarios.map((item) => ({
        scenario: index.scenarios[item],
        trigger: index.triggers[index.scenarios[item].rootTrigger]
      })),
      components
    };
  }
  if (kind === "runtimeSequence") {
    const ids = view.sequence.participants;
    return {
      ...base,
      nodes: ids.map((item) => components[item]),
      messages: view.sequence.messages,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage
    };
  }
  if (kind === "technologyTraceability") {
    const records = semantic.realizations.filter((item) => item.scenario === view.scenario);
    return {
      ...base,
      scenario: index.scenarios[view.scenario],
      realizations: records,
      stages,
      components,
      decisions: index.decisions,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage
    };
  }
  if (kind === "logicDeterminism") {
    const selected = new Set(view.includeElements);
    const records = semantic.realizations.filter(
      (realization) => (realization.implementations ?? []).some((item) => selected.has(item.component)) && (!view.scenario || realization.scenario === view.scenario)
    );
    const evaluationIds = /* @__PURE__ */ new Set();
    for (const componentId of selected) {
      for (const reference of components[componentId]?.logic?.evaluationRefs ?? []) {
        evaluationIds.add(reference);
      }
    }
    const evaluations = {};
    for (const reference of evaluationIds) {
      evaluations[reference] = index.testCases[reference] ?? index.fitnessChecks[reference] ?? index.references[reference] ?? void 0;
    }
    return {
      ...base,
      nodes: view.includeElements.map((item) => components[item]),
      realizations: records,
      stages,
      components,
      decisions: index.decisions,
      evaluations
    };
  }
  if (kind === "dataModel" || kind === "dataverseErd") {
    return {
      ...base,
      schemas: view.schemas.map((item) => index.dataSchemas[item]),
      presentation: view.presentation ?? {}
    };
  }
  if (kind === "dataFlow") {
    const records = view.dataFlows.map((item) => index.dataFlows[item]);
    const ids = uniq(records.flatMap((flow) => [flow.from, ...flow.via ?? [], flow.to]));
    return {
      ...base,
      flows: records,
      schemas: index.dataSchemas,
      nodes: ids.map((item) => components[item]),
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage
    };
  }
  if (kind === "scenarioStoryboard") {
    return {
      ...base,
      storyboards: view.storyboards.map((item) => index.storyboards[item]),
      scenarios: index.scenarios,
      screens: index.uiScreens,
      prototypes: index.prototypes,
      schemas: index.dataSchemas,
      actions,
      components
    };
  }
  if (kind === "focusedComponentDetail") {
    const ids = view.includeElements;
    return {
      ...base,
      nodes: ids.map((item) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships),
      focus: view.focus,
      trigger: index.triggers[view.triggerLineage.rootTrigger],
      lineage: view.triggerLineage
    };
  }
  if (kind === "deployment") {
    const ids = view.nodes;
    return {
      ...base,
      nodes: ids.map((item) => components[item]),
      edges: relationshipsFor(semantic, ids, view.includeRelationships)
    };
  }
  if (kind === "securityBoundary") {
    const boundaries = view.boundaries.map((item) => index.boundaries[item]);
    const crossings = view.crossings.map((item) => index.crossings[item]);
    const edgeIds = crossings.map((item) => item.edge);
    const ids = [];
    for (const boundary of boundaries) {
      ids.push(...boundary.contains ?? []);
    }
    for (const edgeId of edgeIds) {
      ids.push(index.relationships[edgeId].from, index.relationships[edgeId].to);
    }
    const uniqueIds = uniq(ids);
    return {
      ...base,
      nodes: uniqueIds.map((item) => components[item]),
      edges: relationshipsFor(semantic, uniqueIds, edgeIds),
      boundaries,
      crossings,
      dataFlows: index.dataFlows
    };
  }
  throw new Error(`Unsupported view type: ${kind}`);
}
function crossingIdentityTransitions(crossings, relationships) {
  const incoming = {};
  for (const crossing of crossings) {
    const relationship = relationships[crossing.edge] ?? {};
    const target = relationship.to;
    const identity = crossing.identity?.effectiveIdentity;
    if (target && identity && !(target in incoming)) {
      incoming[target] = identity;
    }
  }
  const transitions = {};
  for (const crossing of crossings) {
    const relationship = relationships[crossing.edge] ?? {};
    const source = relationship.from;
    const identityTo = crossing.identity?.effectiveIdentity ?? "";
    const identityFrom = incoming[source];
    let kind;
    if (!identityFrom) {
      kind = "establishes";
    } else if (identityFrom !== identityTo) {
      kind = "changes";
    } else {
      kind = "carries";
    }
    transitions[crossing.edge] = { kind, from: identityFrom || "", to: identityTo };
  }
  return transitions;
}
function renderMermaid(resolved, profile) {
  const kind = resolved.kind;
  if (kind === "planTraceability") {
    const lines2 = ["flowchart LR"];
    for (const req of resolved.requirements) {
      lines2.push(`  ${safe(req.id)}["${esc(req.id)}<br/>${esc(short(req.statement, 85))}"]:::requirement`);
    }
    for (const cap of resolved.capabilities) {
      lines2.push(`  ${safe(cap.id)}(["${esc(cap.name)}<br/>\xABCapability\xBB"])`);
    }
    for (const scenario of resolved.scenarios) {
      lines2.push(`  ${safe(scenario.id)}["${esc(scenario.name)}<br/>\xABScenario\xBB"]`);
    }
    for (const req of resolved.requirements) {
      for (const cap of req.capabilities ?? []) {
        lines2.push(`  ${safe(req.id)} -->|"requires"| ${safe(cap)}`);
      }
      for (const scenario of req.scenarios ?? []) {
        lines2.push(`  ${safe(req.id)} -.->|"verified by"| ${safe(scenario)}`);
      }
    }
    for (const scenario of resolved.scenarios) {
      lines2.push(`  ${safe(scenario.capability)} -->|"expressed as"| ${safe(scenario.id)}`);
    }
    lines2.push("  classDef requirement fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  if (kind === "capabilityResponsibility") {
    const outputs = [];
    const components = resolved.components;
    for (const entry of resolved.scenarios) {
      const scenario = entry.scenario;
      const lines2 = [
        "flowchart LR",
        `  trigger["Trigger: ${esc(entry.trigger.name)}<br/>${esc(scenario.lineageSummary ?? "")}"]:::note`
      ];
      let previous = "trigger";
      for (const stage of scenario.stages) {
        const accountable = components[stage.accountable].name;
        const responsible = (stage.responsible ?? []).map((item) => components[item].name).join(", ") || "None";
        const consulted = (stage.consulted ?? []).map((item) => components[item].name).join(", ") || "None";
        const informed = (stage.informed ?? []).map((item) => components[item].name).join(", ") || "None";
        const performers = (stage.performedBy ?? []).map((item) => components[item].name).join(", ");
        const label = `${stage.name}<br/><b>R:</b> ${responsible}<br/><b>A:</b> ${accountable}<br/><b>C:</b> ${consulted}<br/><b>I:</b> ${informed}<br/><b>Performed by:</b> ${performers}<br/><b>Outcome:</b> ${short(stage.outcome, 125)}`;
        lines2.push(`  ${safe(stage.id)}["${esc(label)}"]`);
        lines2.push(`  ${previous} --> ${safe(stage.id)}`);
        previous = safe(stage.id);
      }
      lines2.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
      outputs.push([`${resolved.view}-${scenario.id}`, lines2.join("\n") + "\n"]);
    }
    return outputs;
  }
  if (kind === "runtimeSequence") {
    const firstId = safe(resolved.nodes[0].id);
    const lastId = safe(resolved.nodes[resolved.nodes.length - 1].id);
    const lines2 = [
      "sequenceDiagram",
      "  autonumber",
      `  Note over ${firstId},${lastId}: Trigger: ${esc(resolved.trigger.name)}`
    ];
    for (const node of resolved.nodes) {
      const declaration = node.type === "actor" ? "actor" : "participant";
      lines2.push(`  ${declaration} ${safe(node.id)} as ${esc(node.name)} \xB7 ${esc(semanticLabel(profile, node.type))}`);
    }
    for (const message of resolved.messages) {
      const arrow = message.async ? "-)" : "->>";
      lines2.push(`  ${safe(message.from)} ${arrow} ${safe(message.to)}: ${esc(message.label)}`);
    }
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  if (kind === "technologyTraceability") {
    const lines2 = ["flowchart LR", `  trigger["Trigger: ${esc(resolved.trigger.name)}"]:::note`];
    const decisionIds = /* @__PURE__ */ new Set();
    for (const realization of resolved.realizations) {
      const stage = resolved.stages[realization.stage];
      const stageId = safe(stage.id);
      lines2.push(
        `  ${stageId}(["${esc(stage.name)}<br/>Accountable: ${esc(resolved.components[stage.accountable].name)}"])`
      );
      for (const implementation of realization.implementations) {
        const component = resolved.components[implementation.component];
        const implId = safe(realization.id + "__" + component.id);
        const tech = technologyLabel(component) || semanticLabel(profile, component.type);
        lines2.push(`  ${implId}["${esc(component.name)}<br/>${esc(tech)}<br/>${esc(implementation.role)}"]`);
        lines2.push(`  ${stageId} -->|"${esc(short(implementation.why, 72))}"| ${implId}`);
        for (const decisionId of implementation.decisions ?? []) {
          decisionIds.add(decisionId);
          lines2.push(`  ${implId} -.->|"explained by"| ${safe(decisionId)}`);
        }
      }
    }
    for (const decisionId of [...decisionIds].sort()) {
      const decision = resolved.decisions[decisionId];
      lines2.push(`  ${safe(decisionId)}["${decisionId}<br/>${esc(short(decision.decision, 80))}"]:::decision`);
    }
    const firstStage = safe(resolved.scenario.stages[0].id);
    lines2.push(`  trigger --> ${firstStage}`);
    lines2.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    lines2.push("  classDef decision fill:#f5f3ff,stroke:#6d5cae,color:#20242a;");
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  if (kind === "logicDeterminism") {
    const lines2 = ["flowchart LR"];
    const declared2 = new Set(resolved.nodes.map((component) => component.id));
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      const style = logic.determinism === "probabilistic" || logic.determinism === "hybrid" ? "probabilistic" : "deterministic";
      const label = `${component.name}<br/>${logic.determinism ?? "unspecified"} \xB7 ${logic.mechanism ?? "unspecified"}`;
      lines2.push(`  ${safe(component.id)}["${esc(label)}"]:::${style}`);
    }
    for (const realization of resolved.realizations) {
      const stage = resolved.stages[realization.stage];
      const stageId = safe(stage.id);
      const accountable = resolved.components[stage.accountable].name;
      const responsible = (stage.responsible ?? []).map((item) => resolved.components[item].name).join(", ") || "None";
      const consulted = (stage.consulted ?? []).map((item) => resolved.components[item].name).join(", ") || "None";
      const informed = (stage.informed ?? []).map((item) => resolved.components[item].name).join(", ") || "None";
      lines2.push(
        `  ${stageId}(["${esc(stage.name)}<br/>R: ${esc(responsible)}<br/>A: ${esc(accountable)}<br/>C: ${esc(consulted)}<br/>I: ${esc(informed)}"])`
      );
      for (const implementation of realization.implementations ?? []) {
        const componentId = implementation.component;
        if (declared2.has(componentId)) {
          lines2.push(`  ${safe(componentId)} -->|"${esc(short(implementation.role ?? "realizes", 52))}"| ${stageId}`);
        }
      }
    }
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      for (const guardId of logic.guardComponents ?? []) {
        if (declared2.has(guardId)) {
          lines2.push(`  ${safe(component.id)} -.->|"deterministically guarded by"| ${safe(guardId)}`);
        }
      }
      for (const evaluationId of logic.evaluationRefs ?? []) {
        const evaluation = resolved.evaluations[evaluationId] ?? {};
        lines2.push(`  ${safe(evaluationId)}["${esc(evaluation.name ?? evaluationId)}"]:::evaluation`);
        lines2.push(`  ${safe(component.id)} -.->|"evaluated by"| ${safe(evaluationId)}`);
      }
    }
    lines2.push("  classDef deterministic fill:#f8fafc,stroke:#475569,color:#20242a;");
    lines2.push("  classDef probabilistic fill:#f5d0fe,stroke:#7c3aed,color:#20242a,stroke-width:3px;");
    lines2.push("  classDef evaluation fill:#eff6ff,stroke:#2563eb,color:#20242a;");
    return [[resolved.view, uniq(lines2).join("\n") + "\n"]];
  }
  if (kind === "dataModel" || kind === "dataverseErd") {
    const lines2 = ["erDiagram"];
    const aliases = {};
    for (const schema of resolved.schemas) {
      aliases[schema.id] = safe(schema.name).toUpperCase();
    }
    const typeMap = {
      multiline: "string",
      email: "string",
      choice: "string",
      "file[]": "array",
      file: "binary",
      json: "json"
    };
    for (const schema of resolved.schemas) {
      const alias = aliases[schema.id];
      const logical = schema.dataverse?.logicalName;
      lines2.push(`  %% ${schema.name}` + (logical ? ` (${logical})` : ""));
      lines2.push(`  ${alias} {`);
      for (const field of schema.fields ?? []) {
        const ftype = typeMap[field.type] ?? safe(field.type ?? "string");
        const key = { primary: "PK", foreign: "FK", alternate: "UK" }[field.key] ?? "";
        const required = field.required ? "required" : "optional";
        const suffix = key ? ` ${key}` : "";
        lines2.push(`    ${ftype} ${safe(field.id)}${suffix} "${required}"`);
      }
      lines2.push("  }");
    }
    const card = {
      "many-to-one": "}o--||",
      "one-to-many": "||--o{",
      "one-to-one": "||--||",
      "many-to-many": "}o--o{"
    };
    for (const schema of resolved.schemas) {
      for (const relation of schema.relationships ?? []) {
        if (relation.to in aliases) {
          const join = `${relation.sourceField ?? "?"} \u2192 ${relation.targetField ?? "?"}`;
          const label = `${relation.label ?? "relates to"} \xB7 ${join}`;
          lines2.push(
            `  ${aliases[schema.id]} ${card[relation.cardinality] ?? "}o--||"} ${aliases[relation.to]} : "${esc(label)}"`
          );
        }
      }
    }
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  if (kind === "dataFlow") {
    const lines2 = ["flowchart LR", `  trigger["Trigger: ${esc(resolved.trigger.name)}"]:::note`];
    for (const node of resolved.nodes) {
      lines2.push("  " + componentNode(node, profile, true));
    }
    for (const flow of resolved.flows) {
      const flowPath = [flow.from, ...flow.via ?? [], flow.to];
      const schemaNames = (flow.schemas ?? []).map((item) => resolved.schemas[item].name).join(", ");
      const label = `${flow.name}<br/>Schemas: ${schemaNames}<br/>${flow.transport ?? ""}`;
      for (let idx = 0; idx < flowPath.length - 1; idx++) {
        const edgeLabel = idx === 0 ? label : "via";
        lines2.push(`  ${safe(flowPath[idx])} -->|"${esc(edgeLabel)}"| ${safe(flowPath[idx + 1])}`);
      }
    }
    lines2.push(`  trigger -.-> ${safe(resolved.flows[0].from)}`);
    lines2.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  if (kind === "scenarioStoryboard") {
    const outputs = [];
    for (const storyboard of resolved.storyboards) {
      const scenario = resolved.scenarios[storyboard.scenario];
      const prototype = resolved.prototypes[storyboard.prototype];
      const lines2 = ["flowchart LR", `  proto["Prototype: ${esc(prototype.name)}<br/>${esc(prototype.uri)}"]:::note`];
      let previous = "proto";
      const frames = [...storyboard.frames ?? []].sort((a, b) => a.sequence - b.sequence);
      for (const frame of frames) {
        const screen = resolved.screens[frame.screen];
        const action = resolved.actions[frame.action] ?? {};
        const stage = scenario.stages.find((item) => item.id === frame.stage);
        const schemaNames = (frame.dataSchemas ?? []).map((item) => resolved.schemas[item].name).join(", ");
        const label = `${frame.sequence}. ${screen.name}<br/><b>Stage:</b> ${stage.name}<br/><b>Action:</b> ${action.label ?? "Observe result"}<br/><b>Data:</b> ${schemaNames}<br/><b>Outcome:</b> ${frame.expectedOutcome}`;
        const frameId = safe(storyboard.id + "__" + String(frame.sequence));
        lines2.push(`  ${frameId}["${esc(label)}"]`);
        lines2.push(`  ${previous} --> ${frameId}`);
        previous = frameId;
      }
      lines2.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
      outputs.push([`${resolved.view}-${storyboard.id}`, lines2.join("\n") + "\n"]);
    }
    return outputs;
  }
  if (kind === "deployment") {
    const lines2 = ["flowchart LR"];
    const nodes2 = {};
    for (const node of resolved.nodes ?? []) {
      nodes2[node.id] = node;
    }
    const children = {};
    for (const node of Object.values(nodes2)) {
      if (node.parent in nodes2) {
        (children[node.parent] ??= []).push(node.id);
      }
    }
    const containerTypes = /* @__PURE__ */ new Set(["tenant", "environmentGroup", "environment"]);
    const declared2 = /* @__PURE__ */ new Set();
    const renderContainer = (nodeId, indent = "  ") => {
      const node = nodes2[nodeId];
      const label = `${node.name}<br/>\xAB${profile?.semanticLabels?.[node.type]?.label ?? node.type ?? "Component"}\xBB`;
      lines2.push(`${indent}subgraph sg_${safe(nodeId)}["${esc(label)}"]`);
      lines2.push(`${indent}  direction TB`);
      for (const childId of children[nodeId] ?? []) {
        const child = nodes2[childId];
        if (containerTypes.has(child.type)) {
          renderContainer(childId, indent + "  ");
        } else {
          lines2.push(indent + "  " + componentNode(child, profile, true));
          declared2.add(childId);
        }
      }
      lines2.push(`${indent}end`);
      declared2.add(nodeId);
    };
    const roots = (resolved.nodes ?? []).filter((node) => !(node.parent in nodes2));
    for (const node of roots) {
      if (containerTypes.has(node.type)) {
        renderContainer(node.id);
      }
    }
    for (const node of roots) {
      if (!containerTypes.has(node.type)) {
        lines2.push("  " + componentNode(node, profile, true));
        declared2.add(node.id);
      }
    }
    for (const node of resolved.nodes ?? []) {
      if (!declared2.has(node.id) && !containerTypes.has(node.type)) {
        lines2.push("  " + componentNode(node, profile, true));
        declared2.add(node.id);
      }
    }
    for (const relationship of resolved.edges ?? []) {
      if (relationship.from in nodes2 && relationship.to in nodes2) {
        lines2.push(`  ${safe(relationship.from)} -->|"${esc(relationship.label ?? relationship.type)}"| ${safe(relationship.to)}`);
      }
    }
    lines2.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
    return [[resolved.view, lines2.join("\n") + "\n"]];
  }
  const lines = ["flowchart LR"];
  const nodes = {};
  for (const node of resolved.nodes ?? []) {
    nodes[node.id] = node;
  }
  const declared = /* @__PURE__ */ new Set();
  if (kind === "securityBoundary") {
    for (const boundary of resolved.boundaries) {
      lines.push(`  subgraph ${safe(boundary.id)}["${esc(boundary.name)} \xB7 ${esc(boundary.type)}"]`);
      for (const nodeId of boundary.contains ?? []) {
        if (nodeId in nodes) {
          lines.push("    " + componentNode(nodes[nodeId], profile, true));
          declared.add(nodeId);
        }
      }
      lines.push("  end");
    }
  } else {
    for (const group of resolved.groups ?? []) {
      lines.push(`  subgraph ${safe(group.name)}["${esc(group.name)}"]`);
      for (const nodeId of group.elements ?? []) {
        lines.push("    " + componentNode(nodes[nodeId], profile, resolved.showTechnology ?? false));
        declared.add(nodeId);
      }
      lines.push("  end");
    }
  }
  for (const node of resolved.nodes ?? []) {
    if (!declared.has(node.id)) {
      lines.push(
        "  " + componentNode(node, profile, resolved.showTechnology ?? (kind === "deployment" || kind === "securityBoundary"))
      );
    }
  }
  if (resolved.lineage) {
    lines.push(`  lineage["Trigger lineage: ${esc((resolved.lineage.path ?? []).join(" \u2192 "))}"]:::note`);
  }
  const crossingByEdge = {};
  for (const item of resolved.crossings ?? []) {
    crossingByEdge[item.edge] = item;
  }
  const edgeRelationships = {};
  for (const edge of resolved.edges ?? []) {
    edgeRelationships[edge.id] = edge;
  }
  const identityTransitions = crossingIdentityTransitions(resolved.crossings ?? [], edgeRelationships);
  const identityChangeLinks = [];
  const edges = resolved.edges ?? [];
  for (let linkIndex = 0; linkIndex < edges.length; linkIndex++) {
    const relationship = edges[linkIndex];
    let label = relationship.label ?? relationship.type;
    if (relationship.id in crossingByEdge) {
      const crossing = crossingByEdge[relationship.id];
      const transition = identityTransitions[relationship.id] ?? {};
      let identityLine;
      if (transition.kind === "changes") {
        identityLine = `\u26A0 Identity change: ${transition.from} \u2192 ${transition.to}`;
        identityChangeLinks.push(linkIndex);
      } else if (transition.kind === "establishes") {
        identityLine = `Identity established: ${transition.to}`;
      } else {
        identityLine = `Identity carried: ${transition.to || crossing.identity.effectiveIdentity}`;
      }
      label += `<br/>AuthN: ${crossing.authentication.method}<br/>AuthZ: ${crossing.authorization.model}<br/>${identityLine}`;
      if (crossing.dataFlows && crossing.dataFlows.length) {
        label += "<br/>Data: " + crossing.dataFlows.map((item) => resolved.dataFlows[item].name).join(", ");
      }
    }
    lines.push(`  ${safe(relationship.from)} -->|"${esc(label)}"| ${safe(relationship.to)}`);
  }
  for (const linkIndex of identityChangeLinks) {
    lines.push(`  linkStyle ${linkIndex} stroke:#d97706,stroke-width:2.5px;`);
  }
  lines.push("  classDef note fill:#fffbea,stroke:#64748b,color:#20242a;");
  return [[resolved.view, lines.join("\n") + "\n"]];
}
function markdownFor(name, purpose, mermaid) {
  return `# ${name}

${purpose}

\`\`\`mermaid
${mermaid.replace(/\s+$/, "")}
\`\`\`
`;
}
function renderImage(source, output) {
  fs6.mkdirSync(path5.dirname(output), { recursive: true });
  const result = spawnSync("npx", ["--no-install", "mmdc", "-i", source, "-o", output, "-b", "transparent"], {
    encoding: "utf8"
  });
  if (result.status !== 0) {
    throw new Error((result.stderr || "").trim() || (result.stdout || "").trim() || "Mermaid rendering failed");
  }
}

// src/reports.ts
function uniq2(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}
function truthy(value) {
  if (value === void 0 || value === null || value === false) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "string") return value.length > 0;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return Boolean(value);
}
function subsetOf(a, b) {
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}
function intersect(a, b) {
  const out = /* @__PURE__ */ new Set();
  for (const x of a) {
    if (b.has(x)) out.add(x);
  }
  return out;
}
function pyRound(value, ndigits = 0) {
  const factor = Math.pow(10, ndigits);
  const x = value * factor;
  const floor = Math.floor(x);
  const diff = x - floor;
  let rounded;
  if (Math.abs(diff - 0.5) < 1e-9) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(x);
  }
  return rounded / factor;
}
function pyBool(value) {
  return value ? "True" : "False";
}
function pyFloat1(value) {
  const numeric = value instanceof PyFloat ? value.value : value;
  return Number.isInteger(numeric) ? `${numeric}.0` : String(numeric);
}
function traceability(document) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const byStage = {};
  for (const item of semantic.realizations) {
    byStage[item.stage] = item;
  }
  const rows = [];
  for (const scenario of semantic.scenarios) {
    for (const stage of scenario.stages ?? []) {
      const realization = byStage[stage.id] ?? {};
      const requirementIds = uniq2(
        stage.requirements && stage.requirements.length ? stage.requirements : scenario.requirements ?? []
      );
      const decisionIds = [
        ...new Set(
          (realization.implementations ?? []).flatMap((implementation) => implementation.decisions ?? [])
        )
      ].sort();
      rows.push({
        scenario: scenario.id,
        scenarioName: scenario.name,
        stage: stage.id,
        stageName: stage.name,
        responsible: stage.responsible ?? [],
        responsibleNames: (stage.responsible ?? []).map((item) => index.components[item].name),
        accountable: stage.accountable,
        accountableName: index.components[stage.accountable].name,
        consulted: stage.consulted ?? [],
        consultedNames: (stage.consulted ?? []).map((item) => index.components[item].name),
        informed: stage.informed ?? [],
        informedNames: (stage.informed ?? []).map((item) => index.components[item].name),
        performedBy: stage.performedBy ?? [],
        performedByNames: (stage.performedBy ?? []).map((item) => index.components[item].name),
        requirements: requirementIds,
        implementations: (realization.implementations ?? []).map((item) => ({
          ...item,
          componentName: index.components[item.component].name,
          technology: technologyLabel(index.components[item.component])
        })),
        decisions: decisionIds,
        dataFlows: realization.dataFlows ?? [],
        uiScreens: realization.uiScreens ?? [],
        outcome: stage.outcome
      });
    }
  }
  return { model: semantic.id, rows };
}
function traceabilityMarkdown(result) {
  const lines = [
    "# Solution traceability",
    "",
    "Each scenario stage is traced from RACI accountability to execution, technology, rationale, data, and prototype screens.",
    ""
  ];
  let current = null;
  for (const row of result.rows) {
    if (row.scenario !== current) {
      current = row.scenario;
      lines.push(`## ${row.scenarioName}`, "");
    }
    lines.push(
      `### ${row.stageName}`,
      "",
      `- **Responsible:** ${row.responsibleNames.join(", ") || "None"}`,
      `- **Accountable:** ${row.accountableName} (\`${row.accountable}\`)`,
      `- **Consulted:** ${row.consultedNames.join(", ") || "None"}`,
      `- **Informed:** ${row.informedNames.join(", ") || "None"}`,
      `- **Performed by:** ${row.performedByNames.join(", ")}`,
      `- **Requirements:** ${row.requirements.map((item) => `\`${item}\``).join(", ")}`,
      `- **Decisions:** ${row.decisions.map((item) => `\`${item}\``).join(", ")}`,
      `- **Data flows:** ${row.dataFlows.map((item) => `\`${item}\``).join(", ") || "None"}`,
      `- **Prototype screens:** ${row.uiScreens.map((item) => `\`${item}\``).join(", ") || "None"}`,
      `- **Outcome:** ${row.outcome}`,
      "",
      "| Technology | Role | Reason |",
      "|---|---|---|"
    );
    for (const item of row.implementations) {
      const tech = item.technology || item.componentName;
      lines.push(`| ${tech}<br/>\`${item.component}\` | ${item.role} | ${item.why} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
function raciMatrix(trace) {
  const fields = [
    "scenario",
    "scenarioName",
    "stage",
    "stageName",
    "responsible",
    "responsibleNames",
    "accountable",
    "accountableName",
    "consulted",
    "consultedNames",
    "informed",
    "informedNames"
  ];
  return {
    model: trace.model,
    rows: trace.rows.map((row) => {
      const out = {};
      for (const field of fields) out[field] = row[field];
      return out;
    })
  };
}
function raciMatrixMarkdown(result) {
  const lines = [
    "# RACI matrix",
    "",
    "Each scenario stage has one accountable actor, at least one responsible actor, and explicit consulted and informed assignments.",
    "",
    "| Scenario | Stage | Responsible | Accountable | Consulted | Informed |",
    "|---|---|---|---|---|---|"
  ];
  for (const row of result.rows) {
    lines.push(
      `| ${row.scenarioName} | ${row.stageName} | ${row.responsibleNames.join(", ") || "None"} | ${row.accountableName} | ${row.consultedNames.join(", ") || "None"} | ${row.informedNames.join(", ") || "None"} |`
    );
  }
  return lines.join("\n") + "\n";
}
function planSummary(document) {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    name: semantic.name,
    description: semantic.description,
    provenance: semantic.provenance ?? {},
    planningIntent: semantic.planningIntent ?? {},
    requirements: semantic.requirements ?? [],
    assumptions: semantic.assumptions ?? [],
    decisions: semantic.decisions ?? []
  };
}
function planSummaryMarkdown(result) {
  const intent = result.planningIntent ?? {};
  const provenance = result.provenance ?? {};
  const lines = [`# ${result.name} plan`, "", result.description || "", ""];
  if (truthy(provenance)) {
    lines.push(
      `- **Authorship:** ${provenance.authorship ?? "unknown"}`,
      `- **Human owner:** \`${provenance.humanOwner ?? "unknown"}\``,
      `- **Review status:** ${provenance.reviewStatus ?? "unknown"}`,
      ""
    );
  }
  lines.push("## Problem", "", intent.problemStatement ?? "", "");
  for (const [title, key] of [
    ["Design objectives", "designObjectives"],
    ["In scope", "inScope"],
    ["Out of scope", "outOfScope"],
    ["Open questions", "openQuestions"]
  ]) {
    lines.push(`## ${title}`, "");
    const items = (intent[key] ?? []).map((item) => `- ${item}`);
    lines.push(...items.length ? items : ["- None"]);
    lines.push("");
  }
  lines.push(
    "## Requirements",
    "",
    "| ID | Priority | Requirement and rationale | Acceptance criteria |",
    "|---|---|---|---|"
  );
  for (const requirement of result.requirements ?? []) {
    const criteria = (requirement.acceptanceCriteria ?? []).map(
      (item) => criterionId(item) ? `\`${criterionId(item)}\`: ${criterionStatement(item)}` : criterionStatement(item)
    ).join("<br/>");
    const requirementText = `${requirement.statement ?? ""}<br/><small>Why: ${requirement.rationale ?? ""}</small>`;
    lines.push(`| \`${requirement.id}\` | ${requirement.priority ?? ""} | ${requirementText} | ${criteria} |`);
  }
  lines.push("", "## Assumptions requiring confirmation", "");
  for (const assumption of result.assumptions ?? []) {
    const owner = assumption.owner ? ` Owner: \`${assumption.owner}\`.` : "";
    const fallback = assumption.fallback ? ` Fallback: ${assumption.fallback}.` : "";
    lines.push(
      `- **${assumption.id} \xB7 ${assumption.status ?? "unknown"}**: ${assumption.statement ?? ""}.${owner}${fallback}`
    );
  }
  lines.push("", "## Architecture decisions", "", "| ID | Status | Decision |", "|---|---|---|");
  for (const decision of result.decisions ?? []) {
    lines.push(`| \`${decision.id}\` | ${decision.status ?? ""} | ${decision.decision ?? ""} |`);
  }
  return lines.join("\n") + "\n";
}
function technologyInventory(document) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const realizationRows = {};
  for (const realization of semantic.realizations) {
    for (const implementation of realization.implementations ?? []) {
      (realizationRows[implementation.component] ??= []).push({
        scenario: realization.scenario,
        stage: realization.stage,
        role: implementation.role,
        why: implementation.why,
        decisions: implementation.decisions ?? []
      });
    }
  }
  const decisionRows = {};
  for (const decision of semantic.decisions) {
    for (const target of decision.targets ?? []) {
      (decisionRows[target] ??= []).push(decision);
    }
  }
  const rows = [];
  for (const component of semantic.components) {
    if (!truthy(component.technology)) continue;
    const cid = component.id;
    const realizationTrace = realizationRows[cid] ?? [];
    const directDecisions = decisionRows[cid] ?? [];
    const decisionIds = [
      .../* @__PURE__ */ new Set([
        ...directDecisions.map((decision) => decision.id),
        ...realizationTrace.flatMap((trace) => trace.decisions ?? [])
      ])
    ].sort();
    const requirements = /* @__PURE__ */ new Set();
    for (const decisionId of decisionIds) {
      if (decisionId in index.decisions) {
        for (const req of index.decisions[decisionId].requirements ?? []) requirements.add(req);
      }
    }
    for (const trace of realizationTrace) {
      for (const req of stages[trace.stage].requirements ?? []) requirements.add(req);
    }
    const dataFlows = semantic.dataFlows.filter((flow) => [flow.from, flow.to, ...flow.via ?? []].includes(cid)).map((flow) => flow.id);
    const screens = semantic.uiScreens.filter((screen) => screen.component === cid).map((screen) => screen.id);
    const relations = semantic.relationships.filter((rel) => rel.from === cid || rel.to === cid).map((rel) => rel.id);
    const security = semantic.crossings.filter((crossing) => relations.includes(crossing.edge)).map((crossing) => crossing.id);
    rows.push({
      id: cid,
      name: component.name,
      type: component.type,
      technology: component.technology ?? {},
      purpose: component.purpose ?? "",
      requirements: [...requirements].sort(),
      decisions: decisionIds,
      realizations: realizationTrace,
      dataFlows,
      uiScreens: screens,
      relationships: relations,
      securityCrossings: security
    });
  }
  return { model: semantic.id, rows };
}
function technologyInventoryMarkdown(result) {
  const lines = [
    "# Technology inventory and rationale",
    "",
    "Every named technology is traced to its purpose and to the planning records that explain or use it.",
    "",
    "| Technology component | Product | Purpose | Requirements | Decisions | Scenario stages |",
    "|---|---|---|---|---|---|"
  ];
  for (const row of result.rows) {
    const tech = row.technology ?? {};
    const product = [tech.product, tech.platform].filter((item) => item).join(" \xB7 ");
    const stages = (row.realizations ?? []).map((item) => `\`${item.scenario}\` / \`${item.stage}\`: ${item.role ?? ""}`).join("<br/>") || "Supporting architecture";
    const requirements = (row.requirements ?? []).map((item) => `\`${item}\``).join("<br/>") || "No direct requirement trace";
    const decisions = (row.decisions ?? []).map((item) => `\`${item}\``).join("<br/>") || "No direct decision trace";
    lines.push(
      `| **${row.name}**<br/>\`${row.id}\` | ${product} | ${row.purpose ?? ""} | ${requirements} | ${decisions} | ${stages} |`
    );
  }
  return lines.join("\n") + "\n";
}
function logicDeterminismInventory(document) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const byComponent = {};
  for (const realization of semantic.realizations ?? []) {
    const stage = stages[realization.stage];
    for (const implementation of realization.implementations ?? []) {
      const componentId = implementation.component;
      if (!(componentId in index.components) || !truthy(index.components[componentId].logic)) continue;
      (byComponent[componentId] ??= []).push({
        scenario: realization.scenario,
        stage: stage.id,
        stageName: stage.name,
        role: implementation.role,
        responsible: stage.responsible ?? [],
        responsibleNames: (stage.responsible ?? []).map((item) => index.components[item].name),
        accountable: stage.accountable,
        accountableName: index.components[stage.accountable].name,
        consulted: stage.consulted ?? [],
        consultedNames: (stage.consulted ?? []).map((item) => index.components[item].name),
        informed: stage.informed ?? [],
        informedNames: (stage.informed ?? []).map((item) => index.components[item].name),
        requirements: stage.requirements ?? [],
        decisions: implementation.decisions ?? []
      });
    }
  }
  const rows = [];
  for (const component of semantic.components ?? []) {
    if (!truthy(component.logic)) continue;
    const logic = component.logic;
    rows.push({
      id: component.id,
      name: component.name,
      type: component.type,
      logic,
      guardNames: (logic.guardComponents ?? []).map((item) => index.components[item].name),
      stages: byComponent[component.id] ?? []
    });
  }
  return {
    model: semantic.id,
    summary: {
      deterministic: rows.filter((item) => item.logic.determinism === "deterministic").length,
      probabilistic: rows.filter((item) => item.logic.determinism === "probabilistic").length,
      hybrid: rows.filter((item) => item.logic.determinism === "hybrid").length
    },
    rows
  };
}
function logicDeterminismInventoryMarkdown(result) {
  const summary = result.summary;
  const lines = [
    "# Deterministic and probabilistic logic inventory",
    "",
    "Prompt, agent, classifier, AI Builder, and Microsoft Foundry logic is probabilistic unless explicitly modeled otherwise. Deterministic orchestration and guarded operations remain visually and semantically separate.",
    "",
    `- **Deterministic components:** ${summary.deterministic}`,
    `- **Probabilistic components:** ${summary.probabilistic}`,
    `- **Hybrid components:** ${summary.hybrid}`,
    "",
    "| Component | Determinism / mechanism | Prompt and model | Evaluation | Deterministic guard | Human review / prohibited uses |",
    "|---|---|---|---|---|---|"
  ];
  for (const row of result.rows) {
    const logic = row.logic;
    const promptModel = [logic.promptReference, logic.modelReference].filter((x) => x).join("<br/>") || "Not applicable";
    const evaluations = (logic.evaluationRefs ?? []).map((item) => `\`${item}\``).join("<br/>") || "Not applicable";
    const guards = (logic.guardComponents ?? []).map((item) => `\`${item}\``).join("<br/>") || "None";
    const human = logic.humanReview ?? "not declared";
    const prohibited = (logic.prohibitedUses ?? []).join("<br/>") || "None";
    lines.push(
      `| **${row.name}**<br/>\`${row.id}\` | ${logic.determinism}<br/>${logic.mechanism} | ${promptModel} | ${evaluations} | ${guards} | ${human}<br/>${prohibited} |`
    );
  }
  lines.push("", "## RACI stage trace", "");
  for (const row of result.rows) {
    lines.push(`### ${row.name} (\`${row.id}\`)`, "");
    if (!row.stages.length) {
      lines.push("- Supporting deterministic component; no direct stage realization.", "");
      continue;
    }
    for (const stage of row.stages) {
      lines.push(
        `- **${stage.stageName}** (\`${stage.stage}\`): R=${stage.responsibleNames.join(", ") || "None"}; A=${stage.accountableName}; C=${stage.consultedNames.join(", ") || "None"}; I=${stage.informedNames.join(", ") || "None"}; role=${stage.role ?? ""}`
      );
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}
function dataDictionary(document) {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    schemas: semantic.dataSchemas ?? [],
    choiceSets: semantic.choiceSets ?? [],
    flows: semantic.dataFlows ?? []
  };
}
function dataDictionaryMarkdown(result) {
  const lines = ["# Data dictionary", "", "## Schemas", ""];
  for (const schema of result.schemas) {
    lines.push(
      `### ${schema.name} (\`${schema.id}\`)`,
      "",
      `- **Kind:** ${schema.kind ?? ""}`,
      `- **Classification:** ${schema.classification ?? ""}`,
      `- **Store/component:** \`${schema.component ?? "message only"}\``
    );
    if (truthy(schema.dataverse)) {
      const dv = schema.dataverse;
      lines.push(
        `- **Dataverse logical/schema name:** \`${dv.logicalName ?? ""}\` / \`${dv.schemaName ?? ""}\``,
        `- **Ownership:** ${dv.ownership ?? ""}`,
        `- **Primary name field:** \`${dv.primaryNameField ?? ""}\``,
        `- **Auditing / change tracking:** ${pyBool(dv.auditing)} / ${pyBool(dv.changeTracking)}`
      );
    }
    for (const [label, key] of [
      ["Owner", "owner"],
      ["Source of truth", "sourceOfTruth"],
      ["Residency", "residency"],
      ["Retention", "retention"]
    ]) {
      if (truthy(schema[key])) {
        lines.push(`- **${label}:** ${schema[key]}`);
      }
    }
    lines.push(
      "",
      "| Field | Physical name | Type / settings | Required | Key | Choice / lookup | Classification |",
      "|---|---|---|---:|---|---|---|"
    );
    for (const field of schema.fields ?? []) {
      const settings = [field.type ?? ""];
      if (field.maxLength) settings.push(`max ${field.maxLength}`);
      if (field.fileMaxSizeMb) settings.push(`max ${field.fileMaxSizeMb} MB`);
      if (field.dateBehavior) settings.push(field.dateBehavior);
      if (field.format) settings.push(field.format);
      const target = field.choiceSet || field.lookupTarget || "";
      lines.push(
        `| \`${field.id}\` | \`${field.logicalName ?? ""}\`<br/>\`${field.schemaName ?? ""}\` | ${settings.join("<br/>")} | ${field.required ? "Yes" : "No"} | ${field.key ?? ""} | \`${target}\` | ${field.classification ?? ""} |`
      );
    }
    if (truthy(schema.relationships)) {
      lines.push("", "Relationships:");
      for (const rel of schema.relationships) {
        lines.push(
          `- \`${rel.id ?? ""}\`: \`${schema.id}.${rel.sourceField ?? "?"}\` ${rel.cardinality ?? ""} \`${rel.to}.${rel.targetField ?? "?"}\`: ${rel.label ?? ""}`
        );
      }
    }
    lines.push("");
  }
  lines.push("## Choice sets", "", "| Choice set | Values |", "|---|---|");
  for (const choiceSet of result.choiceSets ?? []) {
    const values = (choiceSet.values ?? []).map(
      (value) => value && typeof value === "object" && !Array.isArray(value) ? `${value.label} (\`${value.value}\`)` : String(value)
    ).join("<br/>");
    const schemaName = choiceSet.schemaName ? `<br/>\`${choiceSet.schemaName}\`` : "";
    lines.push(`| **${choiceSet.name}**<br/>\`${choiceSet.id}\`${schemaName} | ${values} |`);
  }
  lines.push(
    "",
    "## Data flows",
    "",
    "| Flow | From \u2192 To | Schemas | Operation | Classification | Used by stages |",
    "|---|---|---|---|---|---|"
  );
  for (const flow of result.flows) {
    const used = flow.usedByStages && flow.usedByStages.length ? flow.usedByStages : flow.stage ? [flow.stage] : [];
    lines.push(
      `| **${flow.name}**<br/>\`${flow.id}\` | \`${flow.from}\` \u2192 \`${flow.to}\` | ${(flow.schemas ?? []).map((x) => `\`${x}\``).join("<br/>")} | ${flow.operation ?? ""} | ${flow.classification ?? ""} | ${used.map((x) => `\`${x}\``).join("<br/>") || "Supporting flow"} |`
    );
  }
  return lines.join("\n") + "\n";
}
function uiTraceability(document) {
  const semantic = document.semanticModel;
  return {
    model: semantic.id,
    prototypes: semantic.prototypes ?? [],
    screens: semantic.uiScreens ?? [],
    storyboards: semantic.storyboards ?? []
  };
}
function uiTraceabilityMarkdown(result) {
  const lines = ["# User-interface and storyboard traceability", ""];
  for (const prototype of result.prototypes) {
    lines.push(
      `## ${prototype.name}`,
      "",
      `- **Prototype ID:** \`${prototype.id}\``,
      `- **URI:** \`${prototype.uri ?? ""}\``,
      `- **Status:** ${prototype.status ?? ""}`,
      ""
    );
  }
  lines.push(
    "## Screens",
    "",
    "| Screen | Route / selector | Technology component | Actors | Actions | Data bindings |",
    "|---|---|---|---|---|---|"
  );
  for (const screen of result.screens) {
    const actions = (screen.actions ?? []).map((a) => `\`${a.id}\`: ${a.label ?? ""}`).join("<br/>") || "None";
    const bindings = (screen.dataBindings ?? []).map((b) => `\`${b.schema}.${b.field}\` (${b.direction})`).join("<br/>");
    lines.push(
      `| **${screen.name}**<br/>\`${screen.id}\` | \`${screen.route ?? ""}\`<br/>\`${screen.selector ?? ""}\` | \`${screen.component ?? ""}\` | ${(screen.actors ?? []).map((x) => `\`${x}\``).join("<br/>")} | ${actions} | ${bindings} |`
    );
    if (truthy(screen.states)) {
      const stateSummary = screen.states.map((state) => `\`${state.id}\`: ${state.kind ?? ""}`).join("<br/>");
      lines.push(`|  | **States** |  |  | ${stateSummary} |  |`);
    }
  }
  lines.push("", "## Storyboards", "");
  for (const board of result.storyboards) {
    lines.push(
      `### ${board.name} (\`${board.id}\`)`,
      "",
      `- **Scenario:** \`${board.scenario}\``,
      `- **Prototype:** \`${board.prototype}\``,
      "",
      "| # | Stage | Screen | Action | Expected outcome |",
      "|---:|---|---|---|---|"
    );
    for (const frame of [...board.frames ?? []].sort((a, b) => a.sequence - b.sequence)) {
      let action = frame.action ?? "observe";
      if (frame.state) {
        action += ` / state \`${frame.state}\``;
      }
      lines.push(
        `| ${frame.sequence} | \`${frame.stage}\` | \`${frame.screen}\` | \`${action}\` | ${frame.expectedOutcome ?? ""} |`
      );
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}
function reviewReadiness(document) {
  const semantic = document.semanticModel;
  const stakeholderNames = {};
  for (const item of semantic.stakeholders ?? []) {
    stakeholderNames[item.id] = item.name ?? item.id;
  }
  const unresolvedAssumptions = (semantic.assumptions ?? []).filter(
    (item) => ["unverified", "to-validate"].includes(item.status)
  );
  const activeRisks = (semantic.risks ?? []).filter((item) => ["open", "mitigating"].includes(item.status));
  const pendingDecisions = (semantic.decisions ?? []).filter(
    (item) => ["proposed", "conditional"].includes(item.status)
  );
  const unprovenFitness = (semantic.fitnessChecks ?? []).filter(
    (item) => !["passing", "not-applicable"].includes(item.status)
  );
  const provisionalContracts = (semantic.contracts ?? []).filter(
    (item) => ["provisional", "agreed"].includes(item.status)
  );
  const evidenceGaps = (semantic.references ?? []).filter((item) => (item.status ?? "planned") !== "verified");
  const concernRows = [];
  for (const concern of semantic.concerns ?? []) {
    concernRows.push({
      ...concern,
      stakeholders: (semantic.stakeholders ?? []).filter((stakeholder) => (stakeholder.concerns ?? []).includes(concern.id)).map((stakeholder) => stakeholderNames[stakeholder.id] ?? stakeholder.id)
    });
  }
  return {
    model: semantic.id,
    name: semantic.name,
    provenance: semantic.provenance ?? {},
    openQuestions: semantic.planningIntent?.openQuestions ?? [],
    unresolvedAssumptions,
    activeRisks,
    pendingDecisions,
    unprovenFitness,
    provisionalContracts,
    evidenceGaps,
    concerns: concernRows,
    stakeholders: semantic.stakeholders ?? [],
    summary: {
      openQuestions: (semantic.planningIntent?.openQuestions ?? []).length,
      unresolvedAssumptions: unresolvedAssumptions.length,
      activeRisks: activeRisks.length,
      pendingDecisions: pendingDecisions.length,
      unprovenFitness: unprovenFitness.length,
      provisionalContracts: provisionalContracts.length,
      evidenceGaps: evidenceGaps.length
    }
  };
}
function reviewReadinessMarkdown(result) {
  const provenance = result.provenance ?? {};
  const lines = [
    `# Planning review dashboard: ${result.name}`,
    "",
    "Start with unresolved facts and risks. Diagrams explain the proposed response; they do not close these findings.",
    "",
    `- **Review status:** ${provenance.reviewStatus ?? "unknown"}`,
    `- **Human owner:** \`${provenance.humanOwner ?? "unknown"}\``,
    `- **Authorship:** ${provenance.authorship ?? "unknown"}`,
    "",
    "## Review blockers and gaps",
    "",
    "| Area | Count |",
    "|---|---:|"
  ];
  const labels = [
    ["openQuestions", "Open questions"],
    ["unresolvedAssumptions", "Unresolved assumptions"],
    ["activeRisks", "Open or mitigating risks"],
    ["pendingDecisions", "Proposed or conditional decisions"],
    ["unprovenFitness", "Fitness checks without passing evidence"],
    ["provisionalContracts", "Contracts not implemented or verified"],
    ["evidenceGaps", "References not independently verified"]
  ];
  for (const [key, label] of labels) {
    lines.push(`| ${label} | ${result.summary[key]} |`);
  }
  lines.push("", "### Open questions", "");
  const openQuestions = result.openQuestions.map((item) => `- ${item}`);
  lines.push(...openQuestions.length ? openQuestions : ["- None"]);
  lines.push("", "### Assumptions", "");
  const assumptions = result.unresolvedAssumptions.map(
    (item) => `- **${item.id} \xB7 ${item.status}**: ${item.statement} (owner: \`${item.owner ?? "unassigned"}\`; fallback: ${item.fallback ?? "none"})`
  );
  lines.push(...assumptions.length ? assumptions : ["- None"]);
  lines.push(
    "",
    "### Risks",
    "",
    "| Risk | Likelihood | Impact | Owner | Response | Verification |",
    "|---|---|---|---|---|---|"
  );
  for (const item of result.activeRisks) {
    const verification = (item.verification ?? []).map((reference) => `\`${reference}\``).join("<br/>") || "None";
    lines.push(
      `| **${item.name}**<br/>\`${item.id}\` | ${item.likelihood} | ${item.impact} | \`${item.owner}\` | ${item.response} | ${verification} |`
    );
  }
  if (!result.activeRisks.length) {
    lines.push("| None |  |  |  |  |  |");
  }
  lines.push("", "### Architecture fitness", "", "| Check | Status | Threshold | Owner |", "|---|---|---|---|");
  for (const item of result.unprovenFitness) {
    lines.push(`| **${item.name}**<br/>\`${item.id}\` | ${item.status} | ${item.threshold} | \`${item.owner}\` |`);
  }
  if (!result.unprovenFitness.length) {
    lines.push("| All declared checks have passing evidence |  |  |  |");
  }
  lines.push(
    "",
    "## Stakeholder concern coverage",
    "",
    "| Concern | Priority | Stakeholders | Planning response |",
    "|---|---|---|---|"
  );
  for (const concern of result.concerns) {
    const response = concern.addressedBy ?? {};
    const references = Object.values(response).flat();
    lines.push(
      `| **${concern.name}**<br/>\`${concern.id}\` | ${concern.priority} | ${(concern.stakeholders ?? []).join("<br/>")} | ${references.map((reference) => `\`${reference}\``).join("<br/>")} |`
    );
  }
  lines.push("", "## Evidence still to verify", "");
  const evidence = result.evidenceGaps.map((item) => `- \`${item.id}\` (${item.type}): ${item.uri}`);
  lines.push(...evidence.length ? evidence : ["- None"]);
  return lines.join("\n") + "\n";
}
function verificationPlan(document) {
  const semantic = document.semanticModel;
  const requirements = {};
  for (const item of semantic.requirements ?? []) {
    requirements[item.id] = item;
  }
  const criteria = {};
  for (const requirement of semantic.requirements ?? []) {
    for (const item of requirement.acceptanceCriteria ?? []) {
      if (criterionId(item)) {
        criteria[criterionId(item)] = { requirement: requirement.id, statement: criterionStatement(item) };
      }
    }
  }
  const tests = [];
  for (const test of semantic.testCases ?? []) {
    tests.push({
      ...test,
      requirementNames: (test.requirements ?? []).filter((item) => item in requirements).map((item) => requirements[item].statement),
      criterionDetails: (test.acceptanceCriteria ?? []).filter((item) => item in criteria).map((item) => criteria[item])
    });
  }
  const covered = /* @__PURE__ */ new Set();
  for (const test of tests) {
    for (const item of test.acceptanceCriteria ?? []) covered.add(item);
  }
  const criteriaKeys = new Set(Object.keys(criteria));
  return {
    model: semantic.id,
    tests,
    acceptanceCriteria: criteria,
    coverage: {
      total: Object.keys(criteria).length,
      covered: intersect(covered, criteriaKeys).size,
      uncovered: [...criteriaKeys].filter((item) => !covered.has(item)).sort()
    }
  };
}
function verificationPlanMarkdown(result) {
  const coverage = result.coverage;
  const lines = [
    "# Verification plan",
    "",
    `- **Acceptance criteria covered:** ${coverage.covered} / ${coverage.total}`,
    `- **Uncovered criteria:** ${coverage.uncovered.map((item) => `\`${item}\``).join(", ") || "None"}`,
    ""
  ];
  for (const test of result.tests) {
    lines.push(
      `## ${test.name} (\`${test.id}\`)`,
      "",
      `- **Type:** ${test.type}`,
      `- **Requirements:** ${(test.requirements ?? []).map((item) => `\`${item}\``).join(", ") || "None"}`,
      `- **Acceptance criteria:** ${(test.acceptanceCriteria ?? []).map((item) => `\`${item}\``).join(", ") || "None"}`,
      `- **Quality scenarios:** ${(test.qualityScenarios ?? []).map((item) => `\`${item}\``).join(", ") || "None"}`,
      `- **Risks:** ${(test.risks ?? []).map((item) => `\`${item}\``).join(", ") || "None"}`,
      ""
    );
    if (truthy(test.setup)) {
      lines.push("**Setup**", "", ...test.setup.map((item) => `- ${item}`), "");
    }
    if (truthy(test.steps)) {
      lines.push("| # | Instruction | Screen/action/state | Expected |", "|---:|---|---|---|");
      test.steps.forEach((step, idx) => {
        const refs = ["screen", "action", "state"].filter((field) => step[field]).map((field) => `\`${step[field]}\``).join(" / ");
        lines.push(`| ${idx + 1} | ${step.instruction ?? ""} | ${refs} | ${step.expected ?? ""} |`);
      });
      lines.push("");
    }
    lines.push("**Expected results**", "", ...(test.expectedResults ?? []).map((item) => `- ${item}`), "");
  }
  return lines.join("\n");
}
function usabilityPlan(document) {
  const semantic = document.semanticModel;
  const boards = {};
  for (const item of semantic.storyboards ?? []) {
    boards[item.id] = item;
  }
  const screens = {};
  for (const item of semantic.uiScreens ?? []) {
    screens[item.id] = item;
  }
  const tests = [];
  for (const test of semantic.testCases ?? []) {
    if (test.type !== "usability") continue;
    const board = boards[test.storyboard] ?? {};
    tests.push({
      ...test,
      storyboardFrames: (board.frames ?? []).map((frame) => ({
        ...frame,
        screenName: screens[frame.screen]?.name ?? frame.screen
      }))
    });
  }
  return { model: semantic.id, tests };
}
function usabilityPlanMarkdown(result) {
  const lines = [
    "# Prototype usability test plan",
    "",
    "Run these as task-based sessions. Do not explain the interface; observe where the participant hesitates, backtracks, misinterprets status, or cannot recover.",
    ""
  ];
  for (const test of result.tests) {
    lines.push(
      `## ${test.name} (\`${test.id}\`)`,
      "",
      `- **Participant:** \`${test.actor ?? "unspecified"}\``,
      `- **Starting context:** ${test.startingContext ?? ""}`,
      `- **Task:** ${test.task ?? ""}`,
      `- **Prototype storyboard:** \`${test.storyboard ?? ""}\``,
      "",
      "### Expected journey",
      "",
      "| # | Screen | Action/state | Observable outcome |",
      "|---:|---|---|---|"
    );
    for (const frame of test.storyboardFrames ?? []) {
      const action = frame.action || frame.state || "Observe";
      lines.push(
        `| ${frame.sequence} | ${frame.screenName}<br/>\`${frame.screen}\` | \`${action}\` | ${frame.expectedOutcome} |`
      );
    }
    lines.push("", "### Observe", "");
    const observations = (test.observations ?? []).map((item) => `- ${item}`);
    lines.push(...observations.length ? observations : ["- Completion, errors, hesitation, confidence, and recovery behavior."]);
    lines.push("", "### Success evidence", "");
    lines.push(...(test.expectedResults ?? []).map((item) => `- ${item}`));
    lines.push("");
  }
  return lines.join("\n");
}
function usefulnessAssessment(document) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const actions = actionIndex(semantic);
  const states = stateIndex(semantic);
  const actors = new Set(
    Object.entries(index.components).filter(([, item]) => item.type === "actor").map(([itemId]) => itemId)
  );
  const scenarios = index.scenarios;
  const storyboards = index.storyboards;
  const usabilityTests = (semantic.testCases ?? []).filter((item) => item.type === "usability");
  const testsByStoryboard = {};
  for (const test of usabilityTests) {
    if (test.storyboard) {
      (testsByStoryboard[test.storyboard] ??= []).push(test);
    }
  }
  const check = (label, passed, evidence, gap) => ({
    label,
    passed: Boolean(passed),
    evidence: passed ? evidence : "",
    gap: passed ? "" : gap
  });
  const criterion = (cid, name, audience, checks) => {
    const passed = checks.filter((item) => item.passed).length;
    return {
      id: cid,
      name,
      audience,
      score: pyRound(10 * passed / checks.length, 1),
      checks,
      gaps: checks.filter((item) => !item.passed).map((item) => item.gap)
    };
  };
  const intent = semantic.planningIntent ?? {};
  const provenance = semantic.provenance ?? {};
  const intentChecks = [
    check(
      "Problem and objectives",
      truthy(intent.problemStatement) && truthy(intent.designObjectives),
      "Problem statement and design objectives are explicit.",
      "Add a problem statement and design objectives."
    ),
    check(
      "Scope boundaries",
      truthy(intent.inScope) && "outOfScope" in intent,
      "In-scope and out-of-scope boundaries are declared.",
      "Declare both in-scope and out-of-scope boundaries."
    ),
    check(
      "Uncertainty",
      "openQuestions" in intent && truthy(intent.constraints),
      "Open questions and constraints remain visible.",
      "Declare open questions and material constraints, including an explicit empty question list if resolved."
    ),
    check(
      "Success measures",
      truthy(intent.successMeasures),
      "Success measures define review outcomes.",
      "Add observable success measures."
    ),
    check(
      "Human ownership",
      actors.has(provenance.humanOwner) && truthy(provenance.reviewStatus),
      "A human owner and review status are recorded.",
      "Assign a human owner and review status."
    )
  ];
  const concerns = semantic.concerns ?? [];
  const stakeholders = semantic.stakeholders ?? [];
  const stakeholderChecks = [
    check("Stakeholder inventory", truthy(stakeholders), `${stakeholders.length} stakeholders are declared.`, "Add stakeholders with review responsibilities."),
    check("Concern inventory", truthy(concerns), `${concerns.length} concerns are declared.`, "Add prioritized stakeholder concerns."),
    check(
      "Concern ownership",
      stakeholders.every((item) => truthy(item.concerns)),
      "Every stakeholder has named concerns.",
      "Assign at least one concern to every stakeholder."
    ),
    check(
      "Planning responses",
      concerns.every((item) => Object.values(item.addressedBy ?? {}).some((values) => truthy(values))),
      "Every concern traces to a planning response.",
      "Trace every concern to requirements, risks, decisions, quality scenarios, or views."
    ),
    check(
      "View audiences",
      (semantic.views ?? []).every((item) => truthy(item.audiences) && truthy(item.concerns)),
      "Every curated view names its audience and concerns.",
      "Add audiences and concerns to every curated view."
    )
  ];
  const stageRecords = [];
  for (const scenario of Object.values(scenarios)) {
    for (const stage of scenario.stages ?? []) stageRecords.push(stage);
  }
  const realizationCounts = {};
  for (const realization of semantic.realizations ?? []) {
    realizationCounts[realization.stage] = (realizationCounts[realization.stage] ?? 0) + 1;
  }
  const raciComplete = stageRecords.every(
    (stage) => truthy(stage.responsible) && actors.has(stage.accountable) && "consulted" in stage && "informed" in stage && subsetOf([...stage.responsible ?? [], ...stage.consulted ?? [], ...stage.informed ?? []], actors)
  );
  const accountableConflicts = [];
  for (const stage of stageRecords) {
    const accountable = stage.accountable;
    if ((/* @__PURE__ */ new Set([...stage.consulted ?? [], ...stage.informed ?? []])).has(accountable)) {
      accountableConflicts.push(stage.id);
    }
  }
  const accountabilityChecks = [
    check(
      "Explicit RACI",
      truthy(stageRecords) && raciComplete,
      `All ${stageRecords.length} stages have actor-only RACI assignments.`,
      "Complete actor-only responsible, accountable, consulted, and informed assignments for every stage."
    ),
    check(
      "Single accountability",
      accountableConflicts.length === 0,
      "Accountable actors are not also consulted or informed for the same outcome.",
      `Remove conflicting accountable assignments from: ${accountableConflicts.join(", ")}.`
    ),
    check(
      "Direct requirements",
      stageRecords.every((stage) => truthy(stage.requirements)),
      "Every stage traces directly to requirements.",
      "Add direct requirement traces to every stage."
    ),
    check(
      "One realization per stage",
      stageRecords.every((stage) => (realizationCounts[stage.id] ?? 0) === 1),
      "Every stage has exactly one reasoned realization.",
      "Add exactly one realization for every scenario stage."
    ),
    check(
      "Human versus execution",
      stageRecords.every((stage) => actors.has(stage.accountable) && truthy(stage.performedBy)),
      "Human accountability remains separate from execution components.",
      "Separate accountable actors from performedBy execution components."
    )
  ];
  const storyboardScenarios = new Set(Object.values(storyboards).map((item) => item.scenario));
  const exceptionKinds = /* @__PURE__ */ new Set(["validation-error", "permission-denied", "external-error", "recovery"]);
  const modeledExceptionKinds = intersect(
    new Set(Object.values(states).map((item) => item.kind)),
    exceptionKinds
  );
  const scenariosWithException = /* @__PURE__ */ new Set();
  for (const board of Object.values(storyboards)) {
    if ((board.frames ?? []).some((frame) => exceptionKinds.has(states[frame.state]?.kind))) {
      scenariosWithException.add(board.scenario);
    }
  }
  const unreachableStates = [];
  for (const stateModel of semantic.stateModels ?? []) {
    const initial = stateModel.initialState;
    const referenced = /* @__PURE__ */ new Set([initial]);
    for (const transition of stateModel.transitions ?? []) {
      referenced.add(transition.from);
      referenced.add(transition.to);
      referenced.add(transition.failureState);
    }
    for (const item of stateModel.states ?? []) {
      if (!referenced.has(item.id)) unreachableStates.push(item.id);
    }
  }
  const failureChecks = [
    check(
      "Scenario storyboards",
      subsetOf(Object.keys(scenarios), storyboardScenarios),
      "Every scenario has at least one storyboard.",
      "Add a storyboard for every scenario."
    ),
    check(
      "Exception breadth",
      modeledExceptionKinds.size >= 3,
      `Modeled exception kinds: ${[...modeledExceptionKinds].sort().join(", ") || "none"}.`,
      "Model at least three of validation, permission, external failure, and recovery states."
    ),
    check(
      "Scenario exception coverage",
      subsetOf(Object.keys(scenarios), scenariosWithException),
      "Every scenario storyboard includes an exception or recovery state.",
      "Add a meaningful exception or recovery frame to every scenario."
    ),
    check(
      "Lifecycle reachability",
      unreachableStates.length === 0,
      "Every declared lifecycle state participates in an initial or transition path.",
      `Complete or remove unreachable lifecycle states: ${unreachableStates.join(", ")}.`
    ),
    check(
      "Recovery verification",
      (semantic.testCases ?? []).some((item) => item.type === "recovery"),
      "At least one explicit recovery test protects failure handling.",
      "Add an explicit recovery test for uncertain or failed operations."
    )
  ];
  const externalComponents = new Set(
    Object.entries(index.components).filter(([, item]) => item.type === "externalSystem").map(([itemId]) => itemId)
  );
  const externalFlows = (semantic.dataFlows ?? []).filter(
    (item) => externalComponents.has(item.from) || externalComponents.has(item.to)
  );
  const contractedFlows = new Set(
    (semantic.contracts ?? []).flatMap((contract) => contract.dataFlows ?? [])
  );
  const consequentialTerms = [
    "approve",
    "authorize",
    "decide",
    "moderate",
    "confirm",
    "record",
    "release",
    "reserve",
    "reopen",
    "sign",
    "submit"
  ];
  const unsafeActions = Object.entries(actions).filter(
    ([, action]) => (index.components[action.invokes] ?? {}).type === "table" && consequentialTerms.some((term) => String(action.label ?? "").toLowerCase().includes(term))
  ).map(([actionId]) => actionId);
  const logicComponents = (semantic.components ?? []).filter((item) => truthy(item.logic));
  const probabilisticLogic = logicComponents.filter(
    (item) => ["probabilistic", "hybrid"].includes(item.logic.determinism)
  );
  const logicViews = (semantic.views ?? []).filter((item) => item.type === "logicDeterminism");
  const dataSecurityChecks = [
    check(
      "Data movement",
      truthy(semantic.dataSchemas) && truthy(semantic.dataFlows),
      `${(semantic.dataSchemas ?? []).length} schemas and ${(semantic.dataFlows ?? []).length} flows are explicit.`,
      "Model data schemas and movements."
    ),
    check(
      "Authorization",
      truthy(semantic.accessRules) && (semantic.accessRules ?? []).every((item) => truthy(item.testCases)),
      "Access rules have enforcement and abuse tests.",
      "Add access rules with verification tests."
    ),
    check(
      "Security boundaries",
      truthy(semantic.boundaries) && (externalFlows.length === 0 || truthy(semantic.crossings)),
      "Trust boundaries and external crossings are explicit.",
      "Model trust boundaries and external crossings."
    ),
    check(
      "External contracts",
      externalFlows.every((item) => contractedFlows.has(item.id)),
      "Every external flow is covered by a contract.",
      "Add contracts for every external data flow."
    ),
    check(
      "Guarded consequential writes",
      unsafeActions.length === 0,
      "Consequential UI commands do not write tables directly.",
      `Route consequential actions through guarded operations: ${unsafeActions.join(", ")}.`
    ),
    check(
      "AI determinism governance",
      probabilisticLogic.length === 0 || logicViews.length === 1 && probabilisticLogic.every((item) => truthy(item.logic.evaluationRefs) && truthy(item.logic.guardComponents)),
      "Probabilistic logic has explicit prompt/model identity, evaluation, deterministic guards, and a dedicated RACI-linked view.",
      "Declare and visualize probabilistic logic, evaluations, deterministic guards, prohibited uses, and RACI stage ownership."
    )
  ];
  const requirements = semantic.requirements ?? [];
  const criterionIds = new Set(
    requirements.flatMap(
      (requirement) => (requirement.acceptanceCriteria ?? []).map((item) => criterionId(item)).filter((x) => x)
    )
  );
  const coveredCriteria = new Set(
    (semantic.testCases ?? []).flatMap((test) => test.acceptanceCriteria ?? [])
  );
  const viewTypes = new Set((semantic.views ?? []).map((item) => item.type));
  const crossCuttingRequirementRefs = new Set(
    [semantic.qualityScenarios ?? [], semantic.testCases ?? [], semantic.decisions ?? []].flatMap(
      (collection) => collection.flatMap((item) => item.requirements ?? [])
    )
  );
  const untracedRequirements = requirements.filter(
    (item) => !truthy(item.capabilities) || !truthy(item.scenarios) && !crossCuttingRequirementRefs.has(item.id)
  ).map((item) => item.id);
  const traceabilityChecks = [
    check(
      "Requirement lineage",
      untracedRequirements.length === 0,
      "Scenario requirements trace to scenarios; cross-cutting requirements trace to quality, decision, and verification records.",
      `Add scenario or cross-cutting quality/decision/test traces for: ${untracedRequirements.join(", ")}.`
    ),
    check(
      "Acceptance coverage",
      subsetOf(criterionIds, coveredCriteria),
      `All ${criterionIds.size} structured acceptance criteria have tests.`,
      "Add tests for every structured acceptance criterion."
    ),
    check(
      "Core viewpoints",
      subsetOf(["planTraceability", "solutionOverview", "capabilityResponsibility", "scenarioStoryboard"], viewTypes),
      "Plan, overview, RACI, and storyboard views are present.",
      "Add the core plan, overview, RACI, and storyboard views."
    ),
    check(
      "Data and security viewpoints",
      (viewTypes.has("dataFlow") || viewTypes.has("dataverseErd")) && viewTypes.has("securityBoundary"),
      "Data and security views support focused review.",
      "Add focused data and security views."
    ),
    check(
      "Technology rationale",
      (semantic.components ?? []).filter((item) => truthy(item.technology)).every((item) => truthy(item.purpose)),
      "Every technology-bearing component states its purpose.",
      "Add purpose and decision/realization traces for every technology component."
    )
  ];
  const prototypes = semantic.prototypes ?? [];
  const screens = semantic.uiScreens ?? [];
  const allActions = screens.flatMap((screen) => screen.actions ?? []);
  const allStates = screens.flatMap((screen) => screen.states ?? []);
  const externalExperience = (semantic.components ?? []).some(
    (item) => ["powerPagesSpaSite", "powerPagesSpaClient"].includes(item.type)
  );
  const uiTextParts = [];
  for (const screen of screens) {
    const values = [
      screen.name ?? "",
      screen.purpose ?? "",
      ...(screen.states ?? []).map((state) => `${state.name ?? ""} ${state.description ?? ""}`)
    ];
    for (const value of values) uiTextParts.push(String(value).toLowerCase());
  }
  const uiText = uiTextParts.join(" ");
  const authAndOwnerScope = !externalExperience || ["session", "reauth", "sign in", "authenticated"].some((term) => uiText.includes(term)) && ["my ", "owned", "owner-scoped", "organisation scope", "account scope"].some((term) => uiText.includes(term));
  const prototypeChecks = [
    check(
      "Navigable prototype",
      truthy(prototypes) && truthy(screens),
      `${prototypes.length} prototype(s) model ${screens.length} screens.`,
      "Add a navigable prototype and modeled screens."
    ),
    check(
      "Stable UI identities",
      screens.every((item) => truthy(item.selector)) && [...allActions, ...allStates].every((item) => truthy(item.id)),
      "Screens, actions, and states have stable identities.",
      "Give every screen, action, and state a stable ID and selector."
    ),
    check(
      "Stateful review",
      screens.every((item) => truthy(item.states)),
      "Every screen declares reviewable states.",
      "Model at least one meaningful state for every screen."
    ),
    check(
      "Storyboard bindings",
      Object.values(storyboards).every(
        (board) => (board.frames ?? []).every((frame) => frame.screen && (frame.action || frame.state))
      ),
      "Every storyboard frame binds to an observable action or state.",
      "Bind every storyboard frame to an action or state."
    ),
    check(
      "External session and ownership",
      authAndOwnerScope,
      "External journeys include session recovery and owner-scoped records.",
      "Add authentication/session recovery and an owner-scoped records journey for external users."
    )
  ];
  const boardsWithTests = new Set(Object.keys(testsByStoryboard));
  const actorAlignment = usabilityTests.every(
    (test) => test.actor === (storyboards[test.storyboard] ?? {}).actor
  );
  let facilitatorValid = true;
  for (const test of usabilityTests) {
    if (!String(test.actor ?? "").toLowerCase().includes("facilitator")) continue;
    const setupText = (test.setup ?? []).join(" ").toLowerCase();
    if (!["separate", "distinct", "isolated"].some((term) => setupText.includes(term)) || !["session", "context", "subject"].some((term) => setupText.includes(term))) {
      facilitatorValid = false;
    }
  }
  const usabilityChecks = [
    check(
      "Storyboard study coverage",
      subsetOf(Object.keys(storyboards), boardsWithTests),
      "Every storyboard has a usability study.",
      "Add a task-based usability study for every storyboard."
    ),
    check("Participant alignment", actorAlignment, "Each study participant matches its storyboard actor.", "Align each usability participant with the storyboard actor."),
    check(
      "Task context",
      usabilityTests.every((item) => truthy(item.startingContext) && truthy(item.task)),
      "Every study defines context and a task rather than click instructions alone.",
      "Add starting context and a participant task to every usability study."
    ),
    check(
      "Observable evidence",
      usabilityTests.every((item) => truthy(item.expectedResults) && truthy(item.observations)),
      "Every study defines success evidence and observations.",
      "Add expected results and observations to every usability study."
    ),
    check("Multi-persona validity", facilitatorValid, "Facilitated handoff studies require separate sessions or subjects.", "Use separate sessions/subjects for facilitated multi-persona studies.")
  ];
  const qualityScenarios = semantic.qualityScenarios ?? [];
  const fitnessChecks = semantic.fitnessChecks ?? [];
  const qualityWithFitness = new Set(fitnessChecks.map((item) => item.qualityScenario));
  const risks = semantic.risks ?? [];
  const verifiedReferences = new Set(
    (semantic.references ?? []).filter((item) => item.status === "verified").map((item) => item.id)
  );
  const unsupportedPassing = fitnessChecks.filter(
    (item) => item.status === "passing" && intersect(new Set(item.evidence ?? []), verifiedReferences).size === 0
  ).map((item) => item.id);
  const testTypes = new Set((semantic.testCases ?? []).map((item) => item.type));
  const verificationChecks = [
    check("Quality scenarios", truthy(qualityScenarios), `${qualityScenarios.length} measurable quality scenarios are declared.`, "Add measurable quality scenarios."),
    check(
      "Fitness coverage",
      qualityScenarios.every((item) => qualityWithFitness.has(item.id)),
      "Every quality scenario has a fitness check.",
      "Add a fitness check for every quality scenario."
    ),
    check("Risk verification", risks.every((item) => truthy(item.verification)), "Every risk names verification.", "Add verification to every risk."),
    check(
      "Verification breadth",
      intersect(testTypes, /* @__PURE__ */ new Set(["acceptance", "security", "contract", "recovery", "usability"])).size >= 4,
      `Test types include: ${[...testTypes].sort().join(", ")}.`,
      "Cover acceptance, security, contract/recovery, and usability behavior."
    ),
    check(
      "Evidence honesty",
      unsupportedPassing.length === 0,
      "No fitness check claims passing without verified evidence.",
      `Attach verified evidence or correct status for: ${unsupportedPassing.join(", ")}.`
    )
  ];
  const artifacts = semantic.implementationArtifacts ?? [];
  const workItems = semantic.workItems ?? [];
  const coveredArtifacts = new Set(workItems.flatMap((work) => work.artifacts ?? []));
  const { ordered: artifactOrder, cyclic: artifactCycles } = dependencyOrder(artifacts);
  const { ordered: workOrder, cyclic: workCycles } = dependencyOrder(workItems);
  const unresolvedAssumptions = (semantic.assumptions ?? []).filter(
    (item) => ["unverified", "to-validate"].includes(item.status)
  );
  const implementationChecks = [
    check(
      "Implementation inventory",
      truthy(artifacts) && truthy(workItems),
      `${artifacts.length} artifacts and ${workItems.length} work items are declared.`,
      "Add implementation artifacts and ordered work items."
    ),
    check(
      "Artifact coverage",
      subsetOf(new Set(artifacts.map((item) => item.id)), coveredArtifacts),
      "Every implementation artifact is assigned to work.",
      "Assign every implementation artifact to a work item."
    ),
    check(
      "Dependency order",
      artifactCycles.length === 0 && workCycles.length === 0 && artifactOrder.length === artifacts.length && workOrder.length === workItems.length,
      "Artifact and work dependencies are acyclic.",
      "Resolve implementation dependency cycles."
    ),
    check(
      "Build and exit tests",
      artifacts.every((item) => truthy(item.testCases)) && workItems.every((item) => truthy(item.acceptanceTests) && truthy(item.exitCriteria)),
      "Artifacts and work items name tests and exit criteria.",
      "Add test and exit criteria to every artifact and work item."
    ),
    check(
      "Stop conditions",
      unresolvedAssumptions.every((item) => truthy(item.owner) && truthy(item.validation) && truthy(item.fallback)),
      "Every unresolved assumption has owner, validation, and fallback.",
      "Give every unresolved assumption an owner, validation method, and fallback."
    )
  ];
  const criteria = [
    criterion("intent", "Intent and scope", "both", intentChecks),
    criterion("stakeholders", "Stakeholders and concerns", "human", stakeholderChecks),
    criterion("accountability", "Scenario accountability", "both", accountabilityChecks),
    criterion("failure", "Failure and recovery", "both", failureChecks),
    criterion("data-security", "Data, security, and contracts", "both", dataSecurityChecks),
    criterion("traceability", "Cross-layer traceability", "both", traceabilityChecks),
    criterion("prototype", "Prototype completeness", "human", prototypeChecks),
    criterion("usability", "Usability study quality", "human", usabilityChecks),
    criterion("verification", "Verification and evidence", "both", verificationChecks),
    criterion("implementation", "Coding-agent handoff", "agent", implementationChecks)
  ];
  const humanIds = /* @__PURE__ */ new Set([
    "intent",
    "stakeholders",
    "accountability",
    "failure",
    "data-security",
    "traceability",
    "prototype",
    "usability",
    "verification"
  ]);
  const agentIds = /* @__PURE__ */ new Set([
    "intent",
    "accountability",
    "failure",
    "data-security",
    "traceability",
    "verification",
    "implementation"
  ]);
  const audienceScore = (ids) => {
    const selected = criteria.filter((item) => ids.has(item.id)).map((item) => item.score);
    return selected.length ? pyRound(10 * selected.reduce((a, b) => a + b, 0) / selected.length, 1) : 0;
  };
  const totalScore = pyRound(
    criteria.reduce((a, item) => a + item.score, 0),
    1
  );
  const lowestScore = criteria.length ? Math.min(...criteria.map((item) => item.score)) : 0;
  let status;
  if (totalScore >= 90 && lowestScore >= 8) {
    status = "strong-structural-baseline";
  } else if (totalScore >= 75 && lowestScore >= 5) {
    status = "usable-with-gaps";
  } else {
    status = "insufficient";
  }
  const usabilityQualityIds = new Set(
    qualityScenarios.filter(
      (item) => String(item.attribute ?? "").toLowerCase().includes("usab") || String(item.name ?? "").toLowerCase().includes("usab")
    ).map((item) => item.id)
  );
  const usabilityFitness = fitnessChecks.filter((item) => usabilityQualityIds.has(item.qualityScenario));
  const observedUsability = usabilityFitness.length > 0 && usabilityFitness.every(
    (item) => item.status === "passing" && intersect(new Set(item.evidence ?? []), verifiedReferences).size > 0
  );
  const complexity = {
    actors: actors.size,
    stakeholders: stakeholders.length,
    requirements: requirements.length,
    scenarios: Object.keys(scenarios).length,
    stages: stageRecords.length,
    components: (semantic.components ?? []).length,
    externalSystems: externalComponents.size,
    schemas: (semantic.dataSchemas ?? []).length,
    dataFlows: (semantic.dataFlows ?? []).length,
    contracts: (semantic.contracts ?? []).length,
    storyboards: Object.keys(storyboards).length,
    uiStates: allStates.length,
    risks: risks.length,
    workItems: workItems.length
  };
  return {
    model: semantic.id,
    name: semantic.name,
    status,
    score: pyFloat(totalScore),
    humanReviewScore: pyFloat(audienceScore(humanIds)),
    codingAgentScore: pyFloat(audienceScore(agentIds)),
    criteria: criteria.map((item) => ({ ...item, score: pyFloat(item.score) })),
    gaps: criteria.flatMap((item) => item.gaps),
    complexity,
    usabilityEvidence: {
      status: observedUsability ? "verified" : "planned-not-observed",
      statement: observedUsability ? "Representative usability fitness has verified passing evidence." : "The score measures structural reviewability; generated usability studies remain plans until representative evidence is linked and verified."
    }
  };
}
function usefulnessAssessmentMarkdown(result) {
  const lines = [
    `# Structural usefulness assessment: ${result.name}`,
    "",
    `- **Overall:** ${pyFloat1(result.score)} / 100 \xB7 ${result.status}`,
    `- **Human review:** ${pyFloat1(result.humanReviewScore)} / 100`,
    `- **Coding-agent handoff:** ${pyFloat1(result.codingAgentScore)} / 100`,
    `- **Usability evidence:** ${result.usabilityEvidence.status}`,
    "",
    result.usabilityEvidence.statement,
    "",
    "## Criteria",
    "",
    "| Criterion | Audience | Score | Remaining gaps |",
    "|---|---|---:|---|"
  ];
  for (const item of result.criteria) {
    const gaps = item.gaps.join("<br/>") || "None";
    lines.push(`| ${item.name} | ${item.audience} | ${pyFloat1(item.score)} / 10 | ${gaps} |`);
  }
  lines.push("", "## Check evidence", "");
  for (const item of result.criteria) {
    lines.push(`### ${item.name}`, "");
    for (const current of item.checks) {
      const marker = current.passed ? "PASS" : "GAP";
      const detail = current.passed ? current.evidence : current.gap;
      lines.push(`- **${marker} \xB7 ${current.label}:** ${detail}`);
    }
    lines.push("");
  }
  lines.push("## Complexity profile", "", "| Dimension | Count |", "|---|---:|");
  for (const [name, value] of Object.entries(result.complexity)) {
    lines.push(`| ${name} | ${value} |`);
  }
  return lines.join("\n") + "\n";
}
function implementationPlan(document) {
  const semantic = document.semanticModel;
  const { ordered: artifacts, cyclic: artifactCycles } = dependencyOrder(semantic.implementationArtifacts ?? []);
  const { ordered: workItems, cyclic: workItemCycles } = dependencyOrder(semantic.workItems ?? []);
  return {
    model: semantic.id,
    artifacts,
    workItems,
    contracts: semantic.contracts ?? [],
    accessRules: semantic.accessRules ?? [],
    stateModels: semantic.stateModels ?? [],
    deploymentSettings: semantic.deploymentSettings ?? [],
    dependencyCycles: { artifacts: artifactCycles, workItems: workItemCycles }
  };
}
function implementationPlanMarkdown(result) {
  const lines = [
    "# Coding-agent implementation handoff",
    "",
    "This is an ordered planning handoff, not permission to guess unresolved contracts or irreversible platform settings.",
    "",
    "## Ordered work",
    ""
  ];
  result.workItems.forEach((item, idx) => {
    lines.push(
      `### ${idx + 1}. ${item.name} (\`${item.id}\`)`,
      "",
      item.objective ?? "",
      "",
      `- **Owner:** \`${item.owner}\``,
      `- **Depends on:** ${(item.dependsOn ?? []).map((dependency) => `\`${dependency}\``).join(", ") || "None"}`,
      `- **Artifacts:** ${(item.artifacts ?? []).map((artifact) => `\`${artifact}\``).join(", ")}`,
      `- **Acceptance tests:** ${(item.acceptanceTests ?? []).map((test) => `\`${test}\``).join(", ") || "None"}`
    );
    if (truthy(item.exitCriteria)) {
      lines.push("- **Exit criteria:** " + item.exitCriteria.join("; "));
    }
    lines.push("");
  });
  lines.push(
    "## Implementation artifacts",
    "",
    "| Artifact | Type | Component | Source root | Dependencies | Build / test |",
    "|---|---|---|---|---|---|"
  );
  for (const item of result.artifacts) {
    const commands = [item.buildCommand, item.testCommand].filter((command) => command).join("<br/>") || "To be established";
    lines.push(
      `| **${item.name}**<br/>\`${item.id}\` | ${item.artifactType} | \`${item.component ?? ""}\` | \`${item.sourceRoot}\` | ${(item.dependsOn ?? []).map((dependency) => `\`${dependency}\``).join("<br/>") || "None"} | \`${commands}\` |`
    );
  }
  lines.push("", "## Contracts", "", "| Contract | Status | Provider | Consumers | Operations |", "|---|---|---|---|---|");
  for (const contract of result.contracts) {
    const operations = (contract.operations ?? []).map((item) => `\`${item.id}\`: ${item.intent}`).join("<br/>");
    lines.push(
      `| **${contract.name}**<br/>\`${contract.id}\` | ${contract.status} | \`${contract.provider}\` | ${(contract.consumers ?? []).map((item) => `\`${item}\``).join("<br/>")} | ${operations} |`
    );
  }
  lines.push("", "## Access rules", "", "| Rule | Subject | Resource and operations | Scope | Enforcement |", "|---|---|---|---|---|");
  for (const rule of result.accessRules) {
    lines.push(
      `| **${rule.name}**<br/>\`${rule.id}\` | \`${rule.subject}\` | \`${rule.resource}\`<br/>${(rule.operations ?? []).join(", ")} | ${rule.scope} | ${rule.enforcement} |`
    );
  }
  lines.push("", "## State transitions", "");
  for (const model of result.stateModels) {
    lines.push(
      `### ${model.name} (\`${model.id}\`)`,
      "",
      `- **Schema:** \`${model.schema}\``,
      `- **Initial state:** \`${model.initialState}\``,
      "",
      "| Transition | From | To | Authorized by | Preconditions |",
      "|---|---|---|---|---|"
    );
    for (const transition of model.transitions ?? []) {
      lines.push(
        `| \`${transition.id}\` | \`${transition.from}\` | \`${transition.to}\` | ${(transition.authorizedBy ?? []).map((item) => `\`${item}\``).join("<br/>")} | ${(transition.preconditions ?? []).join("<br/>")} |`
      );
    }
    lines.push("");
  }
  lines.push("## Power Platform deployment settings", "");
  for (const settings of result.deploymentSettings) {
    lines.push(
      `### ${settings.name} (\`${settings.id}\`)`,
      "",
      `- **Solution:** \`${settings.solutionUniqueName}\``,
      `- **Publisher / prefix:** \`${settings.publisherUniqueName}\` / \`${settings.publisherPrefix}\``,
      `- **Versioning:** ${settings.versionStrategy}`,
      `- **Source root:** \`${settings.sourceRoot}\``,
      `- **Pipeline:** \`${settings.pipeline}\``,
      `- **Environments:** ${(settings.environments ?? []).map((item) => `\`${item}\``).join(", ")}`,
      `- **Import mode:** ${settings.importMode}`,
      `- **Migration:** ${settings.migrationStrategy ?? "None declared"}`,
      `- **Rollback:** ${settings.rollback}`,
      "",
      "**Environment variables**",
      "",
      "| Schema name | Type | Purpose | Value source |",
      "|---|---|---|---|"
    );
    for (const variable of settings.environmentVariables ?? []) {
      lines.push(`| \`${variable.schemaName}\` | ${variable.type} | ${variable.purpose} | ${variable.valueSource} |`);
    }
    lines.push("", "**Connection references**", "", "| Logical name | Connector | Owner identity |", "|---|---|---|");
    for (const connection of settings.connectionReferences ?? []) {
      lines.push(`| \`${connection.logicalName}\` | \`${connection.connector}\` | \`${connection.ownerIdentity}\` |`);
    }
    lines.push("", "**Quality gates**", "");
    lines.push(...(settings.qualityGates ?? []).map((gate) => `- ${gate}`));
    lines.push("");
  }
  return lines.join("\n") + "\n";
}

// src/generate.ts
import fs8 from "node:fs";
import path7 from "node:path";
import crypto2 from "node:crypto";
import { EOL as EOL2 } from "node:os";

// src/browser.ts
import fs7 from "node:fs";
import path6 from "node:path";

// src/impact.ts
function recordCatalog(semantic) {
  const records = {};
  const ownership = [];
  const add = (recordId, recordType, record, owner = null) => {
    if (!recordId) return;
    if (recordId in records) {
      const existing = records[recordId];
      throw new Error(`duplicate addressable record id ${recordId} in ${existing.type} and ${recordType}`);
    }
    records[recordId] = { type: recordType, record, owner };
    if (owner) ownership.push([owner, recordId, "contains"]);
  };
  for (const entry of iterAddressableRecords(semantic)) {
    add(entry.id, entry.type, entry.record, entry.owner);
  }
  return [records, ownership];
}
function exactReferences(value, knownIds, path9 = "") {
  const references = [];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "id") continue;
      const childPath = path9 ? `${path9}.${key}` : key;
      references.push(...exactReferences(child, knownIds, childPath));
    }
  } else if (Array.isArray(value)) {
    value.forEach((child, index) => {
      references.push(...exactReferences(child, knownIds, `${path9}[${index}]`));
    });
  } else if (typeof value === "string" && knownIds.has(value)) {
    references.push([value, path9]);
  }
  return references;
}
function referenceGraph(semantic) {
  const [records, ownership] = recordCatalog(semantic);
  const knownIds = new Set(Object.keys(records));
  const edges = [];
  const seen = /* @__PURE__ */ new Set();
  for (const [sourceId, entry] of Object.entries(records)) {
    for (const [targetId, path9] of exactReferences(entry.record, knownIds)) {
      const key = `${sourceId}\0${targetId}\0${path9}`;
      if (sourceId !== targetId && !seen.has(key)) {
        edges.push({ from: sourceId, to: targetId, kind: "reference", path: path9 });
        seen.add(key);
      }
    }
  }
  for (const [parent, child, kind] of ownership) {
    const key = `${parent}\0${child}\0${kind}`;
    if (!seen.has(key)) {
      edges.push({ from: parent, to: child, kind, path: kind });
      seen.add(key);
    }
  }
  return [records, edges];
}
function nameOrStatement(record, fallback) {
  if ("name" in record) return record.name;
  if ("statement" in record) return record.statement;
  return fallback;
}
function impact(document, target) {
  const semantic = document.semanticModel;
  const [records, edges] = referenceGraph(semantic);
  if (!(target in records)) {
    const error = new Error(target);
    error.name = "KeyError";
    error.isKeyError = true;
    throw error;
  }
  const directDependencies = edges.filter((edge) => edge.from === target);
  const directDependents = edges.filter((edge) => edge.to === target);
  const reverse = {};
  for (const edge of edges) {
    (reverse[edge.to] ??= []).push(edge);
  }
  const impacted = {};
  const impactLeafTypes = /* @__PURE__ */ new Set([
    "stakeholders",
    "concerns",
    "requirements",
    "decisions",
    "references",
    "assumptions",
    "risks",
    "qualityScenarios",
    "fitnessChecks",
    "accessRules",
    "testCases",
    "views",
    "storyboards",
    "workItems",
    "validationRules",
    "acceptanceCriteria"
  ]);
  const queue = [[target, 0, [target]]];
  const visited = /* @__PURE__ */ new Set([target]);
  while (queue.length) {
    const [current, depth, route] = queue.shift();
    if (current !== target && impactLeafTypes.has(records[current].type)) {
      for (const edge of reverse[current] ?? []) {
        const dependant = edge.from;
        if (visited.has(dependant) || !impactLeafTypes.has(records[dependant].type)) continue;
        visited.add(dependant);
        impacted[dependant] = {
          id: dependant,
          recordType: records[dependant].type,
          name: nameOrStatement(records[dependant].record, dependant),
          depth: depth + 1,
          via: current,
          path: edge.path,
          route: [dependant, ...route]
        };
      }
      continue;
    }
    for (const edge of reverse[current] ?? []) {
      const dependant = edge.from;
      if (visited.has(dependant)) continue;
      visited.add(dependant);
      const nextRoute = [dependant, ...route];
      impacted[dependant] = {
        id: dependant,
        recordType: records[dependant].type,
        name: nameOrStatement(records[dependant].record, dependant),
        depth: depth + 1,
        via: current,
        path: edge.path,
        route: nextRoute
      };
      queue.push([dependant, depth + 1, nextRoute]);
    }
  }
  const item = records[target].record;
  const grouped = {};
  for (const record of Object.values(impacted)) {
    (grouped[record.recordType] ??= []).push(record.id);
  }
  for (const values of Object.values(grouped)) {
    values.sort();
  }
  const notes = [];
  const recordType = records[target].type;
  if (item.type === "externalSystem" || ["contracts", "contractOperations"].includes(recordType)) {
    notes.push("Reconfirm contract version, authentication, error semantics, idempotency, and recovery evidence.");
  }
  if (["dataSchemas", "choiceSets", "schemaRelationships", "stateModels", "stateTransitions"].includes(recordType)) {
    notes.push("Classify compatibility and migration effects before changing persistent or exchanged data semantics.");
  }
  if (grouped.uiScreens || grouped.storyboards || grouped.testCases) {
    notes.push("Regenerate prototype-linked review artifacts and rerun affected usability and verification tasks.");
  }
  if (grouped.crossings || grouped.accessRules || grouped.risks) {
    notes.push("Recheck authorization, threat response, data minimisation, and residual risk.");
  }
  if (grouped.implementationArtifacts || grouped.workItems) {
    notes.push("Reorder or reopen affected implementation work and rerun its declared exit tests.");
  }
  const describe = (edge, endpoint) => {
    const recordId = edge[endpoint];
    const record = records[recordId];
    return {
      id: recordId,
      recordType: record.type,
      name: nameOrStatement(record.record, recordId),
      kind: edge.kind,
      path: edge.path
    };
  };
  const transitiveImpact = Object.values(impacted).sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    if (a.recordType !== b.recordType) return a.recordType < b.recordType ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  const impactByRecordType = {};
  for (const key of Object.keys(grouped).sort()) {
    impactByRecordType[key] = grouped[key];
  }
  return {
    target,
    recordType,
    name: nameOrStatement(item, target),
    directDependencies: directDependencies.map((edge) => describe(edge, "to")),
    directDependents: directDependents.map((edge) => describe(edge, "from")),
    transitiveImpact,
    impactByRecordType,
    reviewNotes: notes
  };
}
function impactMarkdown(result) {
  const records = (items) => items.length ? items.map((item) => `- \`${item.id}\` (${item.recordType}) via \`${item.path ?? ""}\``).join("\n") : "- None";
  const grouped = Object.entries(result.impactByRecordType).map(([recordType, items]) => `- **${recordType}:** ${items.map((item) => `\`${item}\``).join(", ")}`).join("\n") || "- None";
  const transitive = result.transitiveImpact.map((item) => `| ${item.depth} | \`${item.id}\` | ${item.recordType} | \`${item.via}\` via \`${item.path}\` |`).join("\n") || "|  | None |  |  |";
  const notes = result.reviewNotes.map((item) => `- ${item}`).join("\n") || "- None";
  return GENERATED_TABLE_MARKDOWN_HEADER + `# Structural impact analysis: ${result.name}

**Target:** \`${result.target}\`  
**Record type:** \`${result.recordType}\`

## Direct dependencies referenced by the target

${records(result.directDependencies)}

## Direct dependents that reference the target

${records(result.directDependents)}

## Transitive dependents

| Depth | Record | Type | Dependency route |
|---:|---|---|---|
${transitive}

## Impact grouped by record type

${grouped}

## Review notes
${notes}
`;
}

// src/browser.ts
function uniq3(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}
function getOr(record, key, dflt) {
  return key in record ? record[key] : dflt;
}
function browserRecordName(recordId, entry) {
  const record = entry.record;
  return String(
    record.name || record.statement || record.decision || record.label || record.intent || record.objective || recordId
  );
}
function browserRecordSummary(record) {
  for (const key of [
    "description",
    "purpose",
    "statement",
    "rationale",
    "decision",
    "outcome",
    "objective",
    "measure",
    "response",
    "rule",
    "intent",
    "expectedOutcome"
  ]) {
    if (record[key]) {
      return short(String(record[key]), 420);
    }
  }
  return "";
}
function browserRecordFacts(record) {
  const ignored = /* @__PURE__ */ new Set([
    "id",
    "name",
    "description",
    "purpose",
    "statement",
    "rationale",
    "decision",
    "outcome",
    "objective",
    "measure",
    "response",
    "rule",
    "intent",
    "expectedOutcome",
    "fields",
    "relationships",
    "stages",
    "frames",
    "states",
    "transitions",
    "operations",
    "implementations",
    "components",
    "qualityGates"
  ]);
  const isEmptyDict = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0;
  const facts = {};
  for (const [key, value] of Object.entries(record)) {
    if (ignored.has(key) || value === null || value === void 0 || value === "" || isEmptyDict(value)) {
      continue;
    }
    if (Array.isArray(value) && value.length === 0 && key !== "consulted" && key !== "informed") {
      continue;
    }
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const limited = {};
      for (const [itemKey, itemValue] of Object.entries(value).slice(0, 8)) limited[itemKey] = itemValue;
      facts[key] = limited;
    } else if (Array.isArray(value)) {
      facts[key] = value.slice(0, 12);
    } else {
      facts[key] = value;
    }
  }
  return facts;
}
function projectionNode(recordId, label, kind, subtitle = "", traceIds = null, detail = "") {
  return {
    id: recordId,
    recordId,
    label,
    kind,
    subtitle,
    detail,
    traceIds: uniq3(traceIds ?? [recordId])
  };
}
function projectionEdge(edgeId, source, target, label, traceIds = null) {
  return {
    id: edgeId,
    from: source,
    to: target,
    label,
    traceIds: uniq3(traceIds ?? [edgeId, source, target])
  };
}
function classifyPrincipal(crossing) {
  const method = String(crossing.authentication?.method ?? "");
  const identity = String(crossing.identity?.effectiveIdentity ?? "");
  const text = `${method} ${identity}`.toLowerCase();
  if (/client credential|managed identity|service account|application identity|service principal|workload identity|\bworkload\b|\bapplication\b|integration application|service identity|connector permission|application scope/.test(
    text
  )) {
    return "service";
  }
  if (/on-behalf|\bobo\b|server context|existing [\w -]*context|impersonat|delegated token|token exchange/.test(text)) {
    return "obo";
  }
  return "principal";
}
function classifyAuth(crossing) {
  const method = String(crossing.authentication?.method ?? "").toLowerCase();
  const provider = String(crossing.authentication?.provider ?? "").toLowerCase();
  const authz = String(crossing.authorization?.model ?? "").toLowerCase();
  const identity = String(crossing.identity?.effectiveIdentity ?? "").toLowerCase();
  const text = `${method} ${provider} ${authz} ${identity}`;
  if (/on-behalf|\bobo\b|server context|existing [\w -]*context|delegated token|token exchange|impersonat/.test(text)) {
    return "obo";
  }
  if (/user ?name|\bpassword\b|\bropc\b|resource owner/.test(text)) return "user-password";
  if (/client credential|service principal|app registration|workload identity|application scope|client secret|certificate credential/.test(text)) {
    return "service-principal";
  }
  if (/application identity|application user|managed identity|service account|service identity|integration application|connector permission/.test(text)) {
    return "service-account";
  }
  if (/openid|oauth|authorization code|\bentra\b|conditional access|sign[\s-]?in|\bsession\b|interactive|external id/.test(text)) {
    return "user-code";
  }
  return "user";
}
function isPrivilegedCrossing(crossing) {
  const text = `${crossing.authentication?.method ?? ""} ${crossing.authorization?.model ?? ""}`.toLowerCase();
  if (/least[\s-]privilege/.test(text)) return false;
  return /custom api privilege|\bprivileged?\b|elevated|\badmin\b|impersonat/.test(text);
}
function browserViewProjection(view, semantic, resolved) {
  const index = indexModel(semantic);
  const { stages } = stageIndex(semantic);
  const kind = view.type;
  const nodes = [];
  const edges = [];
  let layout = "graph";
  let boundaryMeta = [];
  const addNode = (recordId, label = null, nodeKind = null, subtitle = "", traceIds = null) => {
    if (nodes.some((node2) => node2.id === recordId)) return;
    const component = index.components[recordId] ?? {};
    let record = {};
    for (const collection of Object.values(index)) {
      if (recordId in collection) {
        record = collection[recordId];
        break;
      }
    }
    if (!record || typeof record === "object" && Object.keys(record).length === 0) {
      record = stages[recordId] ?? {};
    }
    const node = projectionNode(
      recordId,
      label || component.name || record.name || record.statement || recordId,
      nodeKind || component.type || record.kind || kind,
      subtitle || technologyLabel(component) || record.outcome || "",
      traceIds
    );
    if (component.logic?.determinism) {
      node.logicDeterminism = component.logic.determinism;
    }
    if (component.pluginSteps && component.pluginSteps.length) {
      node.detail = pluginStepsDetail(component);
    }
    nodes.push(node);
  };
  const addRelationship = (record) => {
    addNode(record.from);
    addNode(record.to);
    edges.push(
      projectionEdge(record.id, record.from, record.to, getOr(record, "label", getOr(record, "type", "relates")))
    );
  };
  if (kind === "planTraceability") {
    for (const requirement of resolved.requirements) {
      addNode(requirement.id, requirement.id, "requirement", requirement.statement ?? "");
    }
    for (const capability of resolved.capabilities) {
      addNode(capability.id, capability.name, "capability", capability.description ?? "");
    }
    for (const scenario of resolved.scenarios) {
      addNode(scenario.id, scenario.name, "scenario", scenario.outcome ?? "");
    }
    for (const requirement of resolved.requirements) {
      for (const capabilityId of requirement.capabilities ?? []) {
        edges.push(
          projectionEdge(`${requirement.id}--${capabilityId}`, requirement.id, capabilityId, "requires", [
            requirement.id,
            capabilityId
          ])
        );
      }
      for (const scenarioId of requirement.scenarios ?? []) {
        edges.push(
          projectionEdge(`${requirement.id}--${scenarioId}`, requirement.id, scenarioId, "verified by", [
            requirement.id,
            scenarioId
          ])
        );
      }
    }
    for (const scenario of resolved.scenarios) {
      edges.push(
        projectionEdge(`${scenario.capability}--${scenario.id}`, scenario.capability, scenario.id, "expressed as", [
          scenario.capability,
          scenario.id
        ])
      );
    }
  } else if (["solutionContext", "solutionOverview", "focusedComponentDetail", "deployment"].includes(kind)) {
    for (const node of resolved.nodes ?? []) {
      addNode(node.id, node.name, node.type, technologyLabel(node) || node.purpose || "");
    }
    for (const edge of resolved.edges ?? []) {
      addRelationship(edge);
    }
    if (kind === "deployment") {
      const present = new Set(nodes.map((entry) => entry.id));
      const existing = new Set(edges.map((entry) => `${entry.from}>${entry.to}`));
      for (const node of resolved.nodes ?? []) {
        const parent = index.components[node.id]?.parent;
        if (parent && present.has(parent) && !existing.has(`${parent}>${node.id}`)) {
          edges.push(projectionEdge(`contains-${parent}-${node.id}`, parent, node.id, "contains", [parent, node.id]));
        }
      }
    }
  } else if (kind === "securityBoundary") {
    layout = "boundary";
    const boundaries = resolved.boundaries ?? [];
    const crossings = resolved.crossings ?? [];
    boundaryMeta = boundaries.map((boundary) => ({ id: boundary.id, name: boundary.name }));
    const boundaryOf = {};
    const boundaryName = {};
    for (const boundary of boundaries) {
      boundaryName[boundary.id] = boundary.name;
      for (const contained of boundary.contains ?? []) {
        if (!(contained in boundaryOf)) boundaryOf[contained] = boundary.id;
      }
    }
    const edgeRelationships = {};
    for (const edge of resolved.edges ?? []) edgeRelationships[edge.id] = edge;
    const transitions = crossingIdentityTransitions(crossings, edgeRelationships);
    const crossingByEdge = {};
    for (const crossing of crossings) crossingByEdge[crossing.edge] = crossing;
    for (const node of resolved.nodes ?? []) {
      const membership = boundaryName[boundaryOf[node.id] ?? ""] ?? "";
      const subtitle = membership ? `in ${membership}` : technologyLabel(node) || node.purpose || "";
      addNode(node.id, node.name, node.type, subtitle);
      nodes[nodes.length - 1].boundaryId = boundaryOf[node.id] ?? "";
    }
    for (const edge of resolved.edges ?? []) {
      const crossing = crossingByEdge[edge.id];
      if (!crossing) {
        addRelationship(edge);
        continue;
      }
      const transition = transitions[edge.id] ?? {
        kind: "carries",
        from: "",
        to: crossing.identity?.effectiveIdentity ?? ""
      };
      let label;
      if (transition.kind === "changes") {
        label = `${transition.from} \u2192 ${transition.to}`;
      } else if (transition.kind === "establishes") {
        label = `establishes ${transition.to}`;
      } else {
        label = `carries ${transition.to}`;
      }
      const projected = projectionEdge(edge.id, edge.from, edge.to, label, [edge.id, edge.from, edge.to, crossing.id]);
      projected.identityChange = transition.kind;
      projected.crossingId = crossing.id;
      edges.push(projected);
    }
  } else if (kind === "capabilityResponsibility") {
    layout = "graph";
    for (const entry of resolved.scenarios) {
      const scenario = entry.scenario;
      const triggerId = entry.trigger.id;
      addNode(triggerId, entry.trigger.name, "trigger", scenario.lineageSummary ?? "");
      let previous = triggerId;
      for (const stage of scenario.stages ?? []) {
        const accountable = index.components[stage.accountable]?.name ?? stage.accountable ?? "";
        const responsible = (stage.responsible ?? []).map((item) => index.components[item].name).join(", ") || "None";
        const consulted = (stage.consulted ?? []).map((item) => index.components[item].name).join(", ") || "None";
        const informed = (stage.informed ?? []).map((item) => index.components[item].name).join(", ") || "None";
        const traceIds = [
          stage.id,
          ...stage.responsible ?? [],
          stage.accountable,
          ...stage.consulted ?? [],
          ...stage.informed ?? [],
          ...stage.performedBy ?? [],
          ...stage.requirements ?? []
        ];
        addNode(stage.id, stage.name, "scenario stage", `R: ${responsible} \xB7 A: ${accountable}`, traceIds);
        nodes[nodes.length - 1].detail = `C: ${consulted} \xB7 I: ${informed}`;
        edges.push(projectionEdge(`${previous}--${stage.id}`, previous, stage.id, "then", [previous, stage.id]));
        previous = stage.id;
      }
    }
  } else if (kind === "runtimeSequence") {
    layout = "sequence";
    for (const node of resolved.nodes ?? []) {
      addNode(node.id, node.name, node.type, technologyLabel(node));
    }
    (resolved.messages ?? []).forEach((message, idx) => {
      const position = idx + 1;
      edges.push(
        projectionEdge(
          `${view.id}-message-${position}`,
          message.from,
          message.to,
          message.label ?? "message",
          [message.from, message.to, view.scenario]
        )
      );
    });
  } else if (kind === "technologyTraceability") {
    for (const realization of resolved.realizations) {
      const stage = stages[realization.stage];
      addNode(stage.id, stage.name, "scenario stage", stage.outcome ?? "", [stage.id, ...stage.requirements ?? []]);
      for (const implementation of realization.implementations ?? []) {
        const component = index.components[implementation.component];
        addNode(component.id, component.name, component.type, implementation.role ?? "", [
          component.id,
          ...implementation.decisions ?? []
        ]);
        edges.push(
          projectionEdge(
            `${stage.id}--${component.id}`,
            stage.id,
            component.id,
            implementation.why ?? "realized by",
            [stage.id, component.id, ...implementation.decisions ?? []]
          )
        );
        for (const decisionId of implementation.decisions ?? []) {
          const decision = index.decisions[decisionId] ?? {};
          addNode(decisionId, decisionId, "decision", decision.decision ?? "");
          edges.push(
            projectionEdge(`${component.id}--${decisionId}`, component.id, decisionId, "explained by", [
              component.id,
              decisionId
            ])
          );
        }
      }
    }
  } else if (kind === "logicDeterminism") {
    layout = "logic";
    const selected = new Set(resolved.nodes.map((item) => item.id));
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      addNode(component.id, component.name, component.type, `${logic.determinism} \xB7 ${logic.mechanism}`, [
        component.id,
        ...logic.evaluationRefs ?? [],
        ...logic.guardComponents ?? []
      ]);
      nodes[nodes.length - 1].detail = logic.description ?? "";
    }
    for (const realization of resolved.realizations) {
      const stage = stages[realization.stage];
      const accountable = index.components[stage.accountable].name;
      const responsible = (stage.responsible ?? []).map((item) => index.components[item].name).join(", ") || "None";
      const traceIds = [
        stage.id,
        ...stage.responsible ?? [],
        stage.accountable,
        ...stage.consulted ?? [],
        ...stage.informed ?? [],
        ...stage.requirements ?? []
      ];
      addNode(stage.id, stage.name, "scenario stage", `R: ${responsible} \xB7 A: ${accountable}`, traceIds);
      const consulted = (stage.consulted ?? []).map((item) => index.components[item].name).join(", ") || "None";
      const informed = (stage.informed ?? []).map((item) => index.components[item].name).join(", ") || "None";
      nodes[nodes.length - 1].detail = `C: ${consulted} \xB7 I: ${informed}`;
      for (const implementation of realization.implementations ?? []) {
        const componentId = implementation.component;
        if (selected.has(componentId)) {
          edges.push(
            projectionEdge(`${componentId}--${stage.id}`, componentId, stage.id, implementation.role ?? "realizes", [
              componentId,
              stage.id,
              ...implementation.decisions ?? []
            ])
          );
        }
      }
    }
    for (const component of resolved.nodes) {
      const logic = component.logic ?? {};
      for (const guardId of logic.guardComponents ?? []) {
        if (selected.has(guardId)) {
          edges.push(
            projectionEdge(`${component.id}--guard--${guardId}`, component.id, guardId, "deterministically guarded by", [
              component.id,
              guardId
            ])
          );
        }
      }
      for (const evaluationId of logic.evaluationRefs ?? []) {
        const evaluation = resolved.evaluations[evaluationId] ?? {};
        addNode(evaluationId, evaluation.name ?? evaluationId, "evaluation", evaluation.threshold ?? "", [
          component.id,
          evaluationId
        ]);
        edges.push(
          projectionEdge(`${component.id}--evaluation--${evaluationId}`, component.id, evaluationId, "evaluated by", [
            component.id,
            evaluationId
          ])
        );
      }
    }
  } else if (["dataModel", "dataverseErd"].includes(kind)) {
    for (const schema of resolved.schemas) {
      addNode(schema.id, schema.name, schema.kind ?? "schema", schema.dataverse?.logicalName ?? "", [
        schema.id,
        schema.component
      ]);
    }
    const schemaIds = new Set(resolved.schemas.map((item) => item.id));
    for (const schema of resolved.schemas) {
      for (const relation of schema.relationships ?? []) {
        if (!schemaIds.has(relation.to)) continue;
        edges.push(
          projectionEdge(
            relation.id,
            schema.id,
            relation.to,
            `${relation.label ?? "relates"} \xB7 ${relation.sourceField} \u2192 ${relation.targetField}`
          )
        );
      }
    }
  } else if (kind === "dataFlow") {
    const allBoundaries = Object.values(index.boundaries ?? {});
    const allCrossings = Object.values(index.crossings ?? {});
    boundaryMeta = allBoundaries.map((boundary) => ({ id: boundary.id, name: boundary.name }));
    const boundaryOf = {};
    const boundaryName = {};
    for (const boundary of allBoundaries) {
      boundaryName[boundary.id] = boundary.name;
      for (const contained of boundary.contains ?? []) {
        if (!(contained in boundaryOf)) boundaryOf[contained] = boundary.id;
      }
    }
    const relById = {};
    for (const relationship of semantic.relationships ?? []) relById[relationship.id] = relationship;
    const transitions = crossingIdentityTransitions(allCrossings, relById);
    const crossingByEdgeKey = {};
    const crossingByFlow = {};
    for (const crossing of allCrossings) {
      const relationship = relById[crossing.edge];
      if (relationship) crossingByEdgeKey[`${relationship.from}>${relationship.to}`] = crossing;
      for (const flowId of crossing.dataFlows ?? []) crossingByFlow[flowId] = crossing;
    }
    for (const node of resolved.nodes ?? []) {
      const boundaryId = boundaryOf[node.id] ?? "";
      const membership = boundaryName[boundaryId] ?? "";
      addNode(node.id, node.name, node.type, membership ? `in ${membership}` : technologyLabel(node));
      nodes[nodes.length - 1].boundaryId = boundaryId;
    }
    for (const flow of resolved.flows ?? []) {
      const path9 = [flow.from, ...flow.via ?? [], flow.to];
      for (let position = 0; position < path9.length - 1; position++) {
        const from = path9[position];
        const to = path9[position + 1];
        const edge = projectionEdge(
          `${flow.id}-${position}`,
          from,
          to,
          position === 0 ? flow.name : "via",
          [flow.id, ...flow.schemas ?? [], ...flow.usedByStages ?? []]
        );
        const fromBoundary = boundaryOf[from] ?? "";
        const toBoundary = boundaryOf[to] ?? "";
        const crossesBoundary = (fromBoundary || toBoundary) !== "" && fromBoundary !== toBoundary;
        const crossing = crossingByEdgeKey[`${from}>${to}`] ?? (crossesBoundary ? crossingByFlow[flow.id] : void 0);
        if (crossing) {
          const transition = transitions[crossing.edge] ?? {
            kind: "carries",
            from: "",
            to: crossing.identity?.effectiveIdentity ?? ""
          };
          edge.identityChange = transition.kind;
          edge.crossingId = crossing.id;
          edge.principalKind = classifyPrincipal(crossing);
          edge.identityLabel = crossing.identity?.effectiveIdentity ?? "";
          edge.authMethod = crossing.authentication?.method ?? "";
          edge.authKind = classifyAuth(crossing);
          edge.authProvider = crossing.authentication?.provider ?? "";
          edge.authzModel = crossing.authorization?.model ?? "";
          edge.authzRole = crossing.authorization?.role ?? "";
          edge.privileged = isPrivilegedCrossing(crossing);
          edge.boundaryCrossed = boundaryName[crossing.boundary] ?? boundaryName[toBoundary] ?? boundaryName[fromBoundary] ?? "";
          edge.traceIds = uniq3([...edge.traceIds ?? [], crossing.id]);
        }
        edges.push(edge);
      }
    }
  } else if (kind === "scenarioStoryboard") {
    layout = "timeline";
    for (const storyboard of resolved.storyboards) {
      let previous = null;
      const frames = [...storyboard.frames ?? []].sort((a, b) => a.sequence - b.sequence);
      for (const frame of frames) {
        const frameId = `${storyboard.id}-frame-${frame.sequence}`;
        const traceIds = [storyboard.id, frame.stage, frame.screen, ...frame.dataSchemas ?? []];
        if (frame.action) traceIds.push(frame.action);
        if (frame.state) traceIds.push(frame.state);
        nodes.push({
          ...projectionNode(frameId, resolved.screens[frame.screen].name, "storyboard frame", frame.expectedOutcome ?? "", traceIds),
          recordId: frame.screen
        });
        if (previous) {
          edges.push(projectionEdge(`${previous}--${frameId}`, previous, frameId, "then", traceIds));
        }
        previous = frameId;
      }
    }
  }
  const result = { nodes, edges, layout };
  if (boundaryMeta.length) {
    result.boundaries = boundaryMeta;
  }
  return result;
}
function readLayoutSidecar(modelDir) {
  const layouts = {};
  const mergeView = (viewId, nodes) => {
    if (!viewId || !nodes || typeof nodes !== "object") return;
    const clean = {};
    for (const [nodeId, pos] of Object.entries(nodes)) {
      const p = pos;
      if (p && typeof p.x === "number" && typeof p.y === "number") {
        clean[nodeId] = { x: p.x, y: p.y };
      }
    }
    if (Object.keys(clean).length) layouts[viewId] = { ...layouts[viewId] ?? {}, ...clean };
  };
  const readJson = (file) => {
    try {
      return JSON.parse(fs7.readFileSync(file, "utf-8"));
    } catch {
      return null;
    }
  };
  const single = path6.join(modelDir, "layout.json");
  if (fs7.existsSync(single)) {
    const doc = readJson(single);
    const views = doc?.views ?? doc;
    if (views && typeof views === "object") {
      for (const [viewId, nodes] of Object.entries(views)) mergeView(viewId, nodes);
    }
  }
  const dir = path6.join(modelDir, "layouts");
  if (fs7.existsSync(dir)) {
    for (const entry of fs7.readdirSync(dir, { withFileTypes: true })) {
      if (typeof entry.isFile === "function" && !entry.isFile()) continue;
      if (!String(entry.name).endsWith(".json")) continue;
      const doc = readJson(path6.join(dir, entry.name));
      if (!doc) continue;
      const viewId = doc.view ?? String(entry.name).replace(/\.json$/i, "");
      const nodes = doc.nodes ?? doc;
      mergeView(viewId, nodes);
    }
  }
  return layouts;
}
function architectureBrowserPayload(document, profileDocument, loadedDocs, modelDir) {
  const semantic = document.semanticModel;
  const [records, graphEdges] = referenceGraph(semantic);
  const origins = recordOriginMap(semantic, loadedDocs, modelDir);
  const browserRecords = {};
  const references = {};
  for (const recordId of Object.keys(records)) {
    references[recordId] = { incoming: [], outgoing: [] };
  }
  for (const [recordId, entry] of Object.entries(records)) {
    browserRecords[recordId] = {
      id: recordId,
      type: entry.type,
      name: browserRecordName(recordId, entry),
      summary: browserRecordSummary(entry.record),
      facts: browserRecordFacts(entry.record),
      content: entry.record,
      source: origins[recordId] ?? null
    };
  }
  for (const edge of graphEdges) {
    if (!(edge.from in records) || !(edge.to in records)) continue;
    references[edge.from].outgoing.push({
      id: edge.to,
      name: browserRecordName(edge.to, records[edge.to]),
      type: records[edge.to].type,
      path: edge.path,
      kind: edge.kind
    });
    references[edge.to].incoming.push({
      id: edge.from,
      name: browserRecordName(edge.from, records[edge.from]),
      type: records[edge.from].type,
      path: edge.path,
      kind: edge.kind
    });
  }
  const staticTypes = /* @__PURE__ */ new Set([
    "planTraceability",
    "solutionContext",
    "solutionOverview",
    "logicDeterminism",
    "dataModel",
    "dataverseErd",
    "focusedComponentDetail",
    "deployment",
    "securityBoundary"
  ]);
  const uiTypes = /* @__PURE__ */ new Set(["scenarioStoryboard"]);
  const browserViews = [];
  const recordViews = {};
  const viewRecordIds = {};
  const index = indexModel(semantic);
  const screens = index.uiScreens;
  const prototypes = index.prototypes;
  for (const view of semantic.views) {
    const resolved = resolve(view, semantic);
    const category = uiTypes.has(view.type) ? "ui" : staticTypes.has(view.type) ? "static" : "dynamic";
    const projection = browserViewProjection(view, semantic, resolved);
    const viewEntry = {
      id: view.id,
      name: view.name,
      kind: view.type,
      purpose: view.purpose,
      category,
      audiences: view.audiences ?? [],
      concerns: view.concerns ?? [],
      projection
    };
    const recordIds = uniq3([
      ...projection.nodes.map((item) => item.recordId).filter((item) => item),
      ...projection.nodes.flatMap((item) => (item.traceIds ?? []).filter((traceId) => traceId in records)),
      ...projection.edges.flatMap((item) => (item.traceIds ?? []).filter((traceId) => traceId in records)),
      ...view.audiences ?? [],
      ...view.concerns ?? []
    ]);
    if (view.type === "scenarioStoryboard") {
      const storyboards = [];
      for (const storyboard of resolved.storyboards) {
        const frames = [];
        const sorted = [...storyboard.frames ?? []].sort((a, b) => a.sequence - b.sequence);
        for (const frame of sorted) {
          const screen = screens[frame.screen];
          const traceIds = [storyboard.id, frame.stage, frame.screen, ...frame.dataSchemas ?? []];
          if (frame.action) traceIds.push(frame.action);
          if (frame.state) traceIds.push(frame.state);
          frames.push({
            ...frame,
            screenName: screen.name,
            route: screen.route ?? "",
            traceIds
          });
        }
        storyboards.push({
          id: storyboard.id,
          name: storyboard.name,
          scenario: storyboard.scenario,
          prototype: storyboard.prototype,
          frames
        });
        recordIds.push(storyboard.id, storyboard.scenario, storyboard.prototype);
      }
      viewEntry.storyboards = storyboards;
    }
    browserViews.push(viewEntry);
    viewRecordIds[view.id] = uniq3(recordIds.filter((item) => item in records));
    for (const recordId of viewRecordIds[view.id]) {
      (recordViews[recordId] ??= []).push(view.id);
    }
  }
  const viewById = {};
  for (const item of browserViews) viewById[item.id] = item;
  const pickHome = (kind, requiredOnly) => browserViews.find(
    (item) => item.kind === kind && (!requiredOnly || (semantic.views.find((view) => view.id === item.id)?.required ?? false))
  )?.id;
  const homeViewId = pickHome("solutionContext", true) ?? pickHome("solutionContext", false) ?? pickHome("solutionOverview", true) ?? pickHome("solutionOverview", false) ?? null;
  const baseViewPriority = {
    scenarioStoryboard: 10,
    logicDeterminism: 20,
    focusedComponentDetail: 30,
    technologyTraceability: 40,
    runtimeSequence: 50,
    dataFlow: 60,
    securityBoundary: 70,
    dataverseErd: 80,
    dataModel: 85,
    capabilityResponsibility: 90,
    planTraceability: 100,
    deployment: 110,
    solutionContext: 120,
    solutionOverview: 130
  };
  const preferredViewRank = (recordId, viewId) => {
    const recordType = records[recordId].type;
    const record = records[recordId].record;
    const kind = viewById[viewId].kind;
    let rank = baseViewPriority[kind] ?? 999;
    const component = index.components[recordId] ?? {};
    if (["uiScreens", "actions", "uiStates", "storyboards", "prototypes"].includes(recordType) && kind === "scenarioStoryboard") {
      rank -= 200;
    } else if (["scenarios", "stages"].includes(recordType) && ["capabilityResponsibility", "runtimeSequence", "scenarioStoryboard", "technologyTraceability"].includes(kind)) {
      rank -= 150;
    } else if (recordType === "dataSchemas") {
      if (record.kind === "entity" && kind === "dataverseErd") {
        rank -= 250;
      } else if (record.kind === "message" && kind === "dataFlow") {
        rank -= 250;
      } else if (["dataModel", "dataverseErd", "dataFlow"].includes(kind)) {
        rank -= 120;
      }
    } else if (["choiceSets", "schemaRelationships", "stateModels", "stateTransitions"].includes(recordType) && ["dataverseErd", "dataModel", "dataFlow"].includes(kind)) {
      rank -= 150;
    } else if (["boundaries", "crossings", "accessRules", "risks"].includes(recordType) && kind === "securityBoundary") {
      rank -= 150;
    } else if (recordType === "components") {
      if (component.logic && kind === "logicDeterminism") {
        rank -= 220;
      } else if (["table", "dataverse"].includes(component.type) && ["dataverseErd", "dataModel"].includes(kind)) {
        rank -= 180;
      } else if (["focusedComponentDetail", "technologyTraceability", "dataFlow", "securityBoundary"].includes(kind)) {
        rank -= 100;
      }
    }
    return rank;
  };
  const preferredViews = {};
  for (const [recordId, viewIds] of Object.entries(recordViews)) {
    if (!viewIds.length) continue;
    let best = viewIds[0];
    let bestRank = preferredViewRank(recordId, best);
    for (const viewId of viewIds.slice(1)) {
      const rank = preferredViewRank(recordId, viewId);
      if (rank < bestRank) {
        best = viewId;
        bestRank = rank;
      }
    }
    preferredViews[recordId] = best;
  }
  const prototypePayload = {};
  for (const [prototypeId, prototype] of Object.entries(prototypes)) {
    const uri = prototype.uri ?? "";
    if (uri && !/^(http:\/\/|https:\/\/|repo:\/\/|docs:\/\/)/.test(uri)) {
      const prototypePath = resolvePrototypePath(modelDir, uri);
      if (fs7.existsSync(prototypePath) && /\.html?$/i.test(prototypePath)) {
        prototypePayload[prototypeId] = {
          id: prototypeId,
          name: prototype.name,
          html: fs7.readFileSync(prototypePath, "utf-8").replace(/\r\n/g, "\n")
        };
      }
    }
  }
  const review = reviewReadiness(document);
  const implementation = implementationPlan(document);
  const usefulness = usefulnessAssessment(document);
  const usability = usabilityPlan(document);
  const logic = logicDeterminismInventory(document);
  const tourTargets = [
    ["review", "Start with unresolved assumptions, risks, evidence, and fitness rather than trusting a polished diagram."]
  ];
  for (const [preferredType, copy] of [
    ["solutionContext", "See the people, solution boundary, and external systems before opening implementation detail."],
    ["solutionOverview", "Use the overview to understand principal experiences, supervised automation, data, and integration responsibilities."],
    ["capabilityResponsibility", "Walk dynamic scenarios to separate business accountability from automated execution."],
    ["logicDeterminism", "Identify probabilistic prompt and agent logic, deterministic guards, evaluations, prohibited uses, and the human RACI that owns each stage."],
    ["scenarioStoryboard", "Review the actual prototype route, state, action, data, and expected outcome for each scenario frame."],
    ["securityBoundary", "Inspect trust crossings, identities, authorization, controls, and the data that leaves each boundary."],
    ["dataverseErd", "Trace persistent information through physical tables, keys, lookups, ownership, and lifecycle rules."]
  ]) {
    const match = browserViews.find((view) => view.kind === preferredType);
    if (match) {
      tourTargets.push([match.id, copy]);
    }
  }
  tourTargets.push(["implementation", "Finish with ordered work, contracts, test gates, and explicit stop conditions for unresolved facts."]);
  const payload = {
    model: {
      id: semantic.id,
      name: semantic.name,
      reviewStatus: semantic.provenance?.reviewStatus ?? null,
      canonicalSha256: canonicalDigest(document),
      counts: {
        components: (semantic.components ?? []).length,
        scenarios: (semantic.scenarios ?? []).length,
        requirements: (semantic.requirements ?? []).length,
        schemas: (semantic.dataSchemas ?? []).length
      }
    },
    records: browserRecords,
    references,
    recordViews,
    preferredViews,
    viewRecordIds,
    homeViewId,
    views: browserViews,
    review,
    usefulness,
    usability,
    logic,
    implementation,
    prototypes: prototypePayload,
    tour: tourTargets.map(([target, copy]) => ({ target, copy })),
    layouts: readLayoutSidecar(modelDir),
    presentation: profileDocument?.profile?.nodePresentation ?? {}
  };
  payload.model.profileSha256 = canonicalDigest(profileDocument);
  payload.model.prototypeSha256 = canonicalDigest(prototypePayload);
  payload.model.browserRevisionSha256 = browserRevision(payload, profileDocument);
  return payload;
}
var BrowserModelValidationError = class extends Error {
  errors;
  constructor(errors) {
    super("Model validation failed: " + errors.join("; "));
    this.name = "BrowserModelValidationError";
    this.errors = errors;
  }
};

// src/security.ts
var SECURITY_PRIVILEGES = ["create", "read", "write", "delete", "append", "appendTo", "assign", "share"];
var SECURITY_DEPTH_RANK = {
  none: 0,
  user: 1,
  businessUnit: 2,
  parentChildBusinessUnit: 3,
  organization: 4
};
function depthShort(depth) {
  const labels = {
    none: "\u2014",
    user: "User",
    businessUnit: "BU",
    parentChildBusinessUnit: "BU+Child",
    organization: "Org"
  };
  const key = depth || "none";
  return key in labels ? labels[key] : depth || "\u2014";
}
function depthRank(depth) {
  return SECURITY_DEPTH_RANK[depth ?? "none"] ?? 0;
}
function securityModel(document) {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const businessUnits = index.businessUnits;
  const roles = index.securityRoles;
  const teams = index.teams;
  const schemas = index.dataSchemas;
  const unitName = (unitId) => (unitId != null && unitId in businessUnits ? businessUnits[unitId].name : void 0) ?? unitId ?? "";
  const roleName = (roleId) => (roleId != null && roleId in roles ? roles[roleId].name : void 0) ?? roleId ?? "";
  const schemaName = (schemaId) => (schemaId != null && schemaId in schemas ? schemas[schemaId].name : void 0) ?? schemaId ?? "";
  const teamName = (teamId) => (teamId != null && teamId in teams ? teams[teamId].name : void 0) ?? teamId ?? "";
  const unitPath = (unitId) => {
    const path9 = [];
    let cursor = unitId;
    let guard = 0;
    while (cursor && guard < 64) {
      path9.push(cursor);
      cursor = cursor in businessUnits ? businessUnits[cursor].parent : void 0;
      guard += 1;
    }
    return path9.reverse();
  };
  const hierarchy = [];
  for (const unit of Object.values(businessUnits)) {
    const parent = unit.parent;
    hierarchy.push({
      id: unit.id,
      name: unit.name,
      parent: parent ?? null,
      parentName: parent ? unitName(parent) : null,
      purpose: unit.purpose ?? "",
      entraGroup: unit.entraGroup ?? null,
      businessDomain: unit.businessDomain ?? null,
      isRoot: !parent,
      depth: Math.max(0, unitPath(unit.id).length - 1),
      path: unitPath(unit.id).map((item) => unitName(item))
    });
  }
  hierarchy.sort((a, b) => a.depth - b.depth || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const rolesOut = [];
  for (const role of Object.values(roles)) {
    const privileges = [];
    for (const privilege of role.tablePrivileges ?? []) {
      const entry = { schema: privilege.schema ?? null, schemaName: schemaName(privilege.schema) };
      for (const name of SECURITY_PRIVILEGES) entry[name] = privilege[name] ?? "none";
      privileges.push(entry);
    }
    rolesOut.push({ id: role.id, name: role.name, purpose: role.purpose ?? "", privileges });
  }
  const teamsOut = [];
  for (const team of Object.values(teams)) {
    const membership = team.membership ?? {};
    const assignments = (team.roleAssignments ?? []).map((item) => ({
      role: item.role ?? null,
      roleName: roleName(item.role),
      businessUnit: item.businessUnit ?? null,
      businessUnitName: unitName(item.businessUnit)
    }));
    teamsOut.push({
      id: team.id,
      name: team.name,
      purpose: team.purpose ?? "",
      teamType: team.teamType ?? null,
      membershipSource: membership.source ?? null,
      entraGroup: membership.entraGroup ?? null,
      businessDomain: membership.businessDomain ?? null,
      assignments
    });
  }
  const ownership = [];
  for (const schema of Object.values(schemas)) {
    if (schema.ownershipType || schema.owningBusinessUnit || schema.owningTeam) {
      ownership.push({
        schema: schema.id,
        schemaName: schema.name ?? null,
        table: schema.dataverse?.logicalName ?? null,
        ownershipType: schema.ownershipType ?? null,
        owningBusinessUnit: schema.owningBusinessUnit ?? null,
        owningBusinessUnitName: schema.owningBusinessUnit ? unitName(schema.owningBusinessUnit) : null,
        owningTeam: schema.owningTeam ?? null,
        owningTeamName: schema.owningTeam ? teamName(schema.owningTeam) : null
      });
    }
  }
  const accessMatrix = [];
  const readScope = /* @__PURE__ */ new Map();
  for (const team of Object.values(teams)) {
    const assigned = (team.roleAssignments ?? []).map((item) => item.role != null && item.role in roles ? roles[item.role] : void 0).filter((role) => role);
    const scopedUnits = [
      ...new Set((team.roleAssignments ?? []).map((item) => unitName(item.businessUnit)))
    ].sort();
    const perSchema = {};
    for (const role of assigned) {
      for (const privilege of role.tablePrivileges ?? []) {
        const schemaId = privilege.schema;
        if (!(schemaId in perSchema)) {
          perSchema[schemaId] = Object.fromEntries(SECURITY_PRIVILEGES.map((name) => [name, "none"]));
        }
        const current = perSchema[schemaId];
        for (const name of SECURITY_PRIVILEGES) {
          if (depthRank(privilege[name] ?? "none") > depthRank(current[name])) {
            current[name] = privilege[name] ?? "none";
          }
        }
      }
    }
    for (const item of team.roleAssignments ?? []) {
      const role = item.role != null && item.role in roles ? roles[item.role] : {};
      for (const privilege of role.tablePrivileges ?? []) {
        if ((privilege.read ?? "none") !== "none") {
          if (!readScope.has(item.businessUnit)) readScope.set(item.businessUnit, /* @__PURE__ */ new Set());
          readScope.get(item.businessUnit).add(privilege.schema);
        }
      }
    }
    const rows = Object.entries(perSchema).map(([schemaId, privs]) => ({ schema: schemaId, schemaName: schemaName(schemaId), ...privs })).sort((a, b) => a.schemaName < b.schemaName ? -1 : a.schemaName > b.schemaName ? 1 : 0);
    accessMatrix.push({ team: team.id, teamName: team.name, businessUnits: scopedUnits, tables: rows });
  }
  const findings = [];
  for (const team of Object.values(teams)) {
    if ((team.membership ?? {}).source !== "entraGroup") {
      findings.push({
        severity: "recommendation",
        subject: team.id,
        message: `Team '${team.name}' is not backed by a Microsoft Entra ID group. Prefer Entra group teams so membership governs record access.`
      });
    }
  }
  for (const schema of Object.values(schemas)) {
    const owningUnit = schema.owningBusinessUnit;
    if (owningUnit && !(readScope.get(owningUnit) ?? /* @__PURE__ */ new Set()).has(schema.id)) {
      findings.push({
        severity: "gap",
        subject: schema.id,
        message: `Records of '${schema.name}' are owned in business unit '${unitName(owningUnit)}' but no team carries a role with read access scoped to that unit.`
      });
    }
  }
  return {
    hierarchy,
    roles: rolesOut,
    teams: teamsOut,
    ownership,
    accessMatrix,
    findings,
    counts: {
      businessUnits: Object.keys(businessUnits).length,
      roles: Object.keys(roles).length,
      teams: Object.keys(teams).length,
      ownedTables: ownership.length
    }
  };
}
function securityModelMarkdown(result) {
  const counts = result.counts ?? {};
  const lines = [
    "# Dataverse security model",
    "",
    "Derived from the modelled business units, security roles, teams, and record ownership. It favours modern business-unit security, where a record's owning business unit governs access independent of the owner's business unit, and Microsoft Entra ID group teams that carry business-unit-scoped roles, so team membership governs record access.",
    "",
    `Business units: ${counts.businessUnits ?? 0} \xB7 Security roles: ${counts.roles ?? 0} \xB7 Teams: ${counts.teams ?? 0} \xB7 Owned tables: ${counts.ownedTables ?? 0}`,
    ""
  ];
  const hierarchy = result.hierarchy ?? [];
  if (hierarchy.length) {
    lines.push("## Business unit hierarchy", "");
    for (const unit of hierarchy) {
      const indent = "  ".repeat(unit.depth ?? 0);
      const group = unit.entraGroup ? ` \xB7 Entra group \`${unit.entraGroup}\`` : "";
      const root = unit.isRoot ? " (root)" : "";
      lines.push(`${indent}- **${unit.name}**${root}${group} \u2014 ${unit.purpose ?? ""}`);
    }
    lines.push("", "```mermaid", "flowchart TD");
    for (const unit of hierarchy) {
      lines.push(`  ${safe(unit.id)}["${esc(unit.name)}"]`);
    }
    for (const unit of hierarchy) {
      if (unit.parent) {
        lines.push(`  ${safe(unit.parent)} --> ${safe(unit.id)}`);
      }
    }
    lines.push("```", "");
  }
  const teams = result.teams ?? [];
  if (teams.length) {
    lines.push(
      "## Teams, roles, and business-unit scope",
      "",
      "| Team | Membership | Type | Role \u2192 business unit |",
      "| --- | --- | --- | --- |"
    );
    for (const team of teams) {
      const member = team.entraGroup ? `Entra group \`${team.entraGroup}\`` : team.membershipSource || "manual";
      const assignments = (team.assignments ?? []).map((item) => `${item.roleName} \u2192 ${item.businessUnitName}`).join("<br>") || "\u2014";
      lines.push(`| ${team.name} | ${member} | ${team.teamType ?? ""} | ${assignments} |`);
    }
    lines.push("");
  }
  const roles = result.roles ?? [];
  if (roles.length) {
    lines.push(
      "## Security role privilege depths",
      "",
      "Depths: User, BU (business unit), BU+Child (parent:child business unit), Org (organization).",
      ""
    );
    for (const role of roles) {
      lines.push(
        `### ${role.name}`,
        "",
        role.purpose ?? "",
        "",
        "| Table | Create | Read | Write | Delete | Append | Append To | Assign | Share |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
      );
      for (const privilege of role.privileges ?? []) {
        lines.push(
          `| ${privilege.schemaName} | ${depthShort(privilege.create)} | ${depthShort(privilege.read)} | ${depthShort(privilege.write)} | ${depthShort(privilege.delete)} | ${depthShort(privilege.append)} | ${depthShort(privilege.appendTo)} | ${depthShort(privilege.assign)} | ${depthShort(privilege.share)} |`
        );
      }
      lines.push("");
    }
  }
  const ownership = result.ownership ?? [];
  if (ownership.length) {
    lines.push(
      "## Record ownership",
      "",
      "| Table | Ownership | Owning business unit | Owning team |",
      "| --- | --- | --- | --- |"
    );
    for (const entry of ownership) {
      lines.push(
        `| ${entry.schemaName} | ${entry.ownershipType || "\u2014"} | ${entry.owningBusinessUnitName || "\u2014"} | ${entry.owningTeamName || "\u2014"} |`
      );
    }
    lines.push("");
  }
  const matrix = (result.accessMatrix ?? []).filter((entry) => entry.tables && entry.tables.length);
  if (matrix.length) {
    lines.push(
      "## Effective team access",
      "",
      "Highest privilege depth each team receives per table through its assigned roles.",
      ""
    );
    for (const entry of matrix) {
      const scope = (entry.businessUnits ?? []).join(", ") || "\u2014";
      lines.push(
        `### ${entry.teamName}`,
        "",
        `Scoped to: ${scope}`,
        "",
        "| Table | Create | Read | Write | Delete | Append | Append To | Assign | Share |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
      );
      for (const row of entry.tables) {
        lines.push(
          `| ${row.schemaName} | ${depthShort(row.create)} | ${depthShort(row.read)} | ${depthShort(row.write)} | ${depthShort(row.delete)} | ${depthShort(row.append)} | ${depthShort(row.appendTo)} | ${depthShort(row.assign)} | ${depthShort(row.share)} |`
        );
      }
      lines.push("");
    }
  }
  const findings = result.findings ?? [];
  lines.push("## Derived findings", "");
  if (findings.length) {
    for (const finding of findings) {
      lines.push(`- **${finding.severity}** \u2014 ${finding.message}`);
    }
  } else {
    lines.push(
      "- No gaps or deviations detected. Every owned table has a team carrying a read-scoped role in its owning business unit, and all teams are Entra ID group teams."
    );
  }
  lines.push("");
  return lines.join("\n") + "\n";
}

// src/generate.ts
function toEol(content) {
  return EOL2 === "\n" ? content : content.replace(/\n/g, EOL2);
}
function relPosix(from, to) {
  return path7.relative(from, to).split(path7.sep).join("/");
}
function sha256File(filePath) {
  return crypto2.createHash("sha256").update(fs8.readFileSync(filePath)).digest("hex");
}
function pyTitle(value) {
  let result = "";
  let previousCased = false;
  for (const ch of value) {
    if (/[A-Za-z]/.test(ch)) {
      result += previousCased ? ch.toLowerCase() : ch.toUpperCase();
      previousCased = true;
    } else {
      result += ch;
      previousCased = false;
    }
  }
  return result;
}
function isStrictAncestor(ancestor, descendant) {
  const rel = path7.relative(ancestor, descendant);
  return rel !== "" && !rel.startsWith("..") && !path7.isAbsolute(rel);
}
function pyTruthy(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") return Object.keys(value).length > 0;
  return Boolean(value);
}
function ensureSafeGenerationOutput(modelDir, outputDir) {
  const modelRoot = path7.resolve(modelDir);
  const outputRoot = path7.resolve(outputDir);
  if (outputRoot === modelRoot || isStrictAncestor(outputRoot, modelRoot) || isStrictAncestor(modelRoot, outputRoot)) {
    throw new Error(
      `Generation output ${outputRoot} must not overlap canonical model source ${modelRoot}`
    );
  }
}
function generateIntoDirectory(document, profileDocument, loadedDocs, modelDir, outputDir, renderImages, report, deps = { renderMermaid }) {
  ensureSafeGenerationOutput(modelDir, outputDir);
  const semantic = document.semanticModel;
  const profile = profileDocument.profile;
  const emittedFiles = /* @__PURE__ */ new Set();
  const emitText = (filePath, content) => {
    fs8.mkdirSync(path7.dirname(filePath), { recursive: true });
    fs8.writeFileSync(filePath, toEol(content), "utf-8");
    emittedFiles.add(filePath);
  };
  const semanticPath = path7.join(outputDir, "semantic-model.yaml");
  writeYaml(semanticPath, document);
  emittedFiles.add(semanticPath);
  emitText(path7.join(outputDir, "lint-report.json"), pyStringify(report, 2));
  emitText(path7.join(outputDir, "lint-report.md"), lintMarkdown(report));
  for (const directory of ["views", "mermaid", "markdown", "svg", "png"]) {
    const dir = path7.join(outputDir, directory);
    if (fs8.existsSync(dir)) {
      fs8.rmSync(dir, { recursive: true, force: true });
    }
  }
  for (const directory of ["views", "mermaid", "markdown"]) {
    fs8.mkdirSync(path7.join(outputDir, directory), { recursive: true });
  }
  const trace = traceability(document);
  emitText(path7.join(outputDir, "traceability.json"), pyStringify(trace, 2));
  emitText(path7.join(outputDir, "traceability.md"), GENERATED_TABLE_MARKDOWN_HEADER + traceabilityMarkdown(trace));
  const raci = raciMatrix(trace);
  const plan = planSummary(document);
  const tech = technologyInventory(document);
  const data = dataDictionary(document);
  const ui = uiTraceability(document);
  const review = reviewReadiness(document);
  const verification = verificationPlan(document);
  const usability = usabilityPlan(document);
  const implementation = implementationPlan(document);
  const usefulness = usefulnessAssessment(document);
  const logic = logicDeterminismInventory(document);
  const browserPayload = architectureBrowserPayload(document, profileDocument, loadedDocs, modelDir);
  emitText(path7.join(outputDir, "model.json"), pyStringify(browserPayload));
  const reports = [
    ["plan-summary", plan, planSummaryMarkdown(plan)],
    ["raci-matrix", raci, raciMatrixMarkdown(raci)],
    ["review-dashboard", review, reviewReadinessMarkdown(review)],
    ["usefulness-assessment", usefulness, usefulnessAssessmentMarkdown(usefulness)],
    ["implementation-plan", implementation, implementationPlanMarkdown(implementation)],
    ["verification-plan", verification, verificationPlanMarkdown(verification)],
    ["usability-test-plan", usability, usabilityPlanMarkdown(usability)],
    ["technology-inventory", tech, technologyInventoryMarkdown(tech)],
    ["logic-determinism", logic, logicDeterminismInventoryMarkdown(logic)],
    ["data-dictionary", data, dataDictionaryMarkdown(data)],
    ["ui-traceability", ui, uiTraceabilityMarkdown(ui)]
  ];
  if (pyTruthy(semantic.businessUnits) || pyTruthy(semantic.securityRoles) || pyTruthy(semantic.teams)) {
    const security = securityModel(document);
    reports.push(["security-model", security, securityModelMarkdown(security)]);
  }
  for (const [name, value, markdown] of reports) {
    emitText(path7.join(outputDir, `${name}.json`), pyStringify(value, 2));
    emitText(path7.join(outputDir, `${name}.md`), GENERATED_TABLE_MARKDOWN_HEADER + markdown);
  }
  const manifest = [];
  const indexLines = [
    `# ${semantic.name} architecture`,
    "",
    "Canonical YAML compiled into planning, review, build, verification, UI, data, and Mermaid artifacts.",
    "",
    "## Start review here",
    "",
    "- [Planning review dashboard](review-dashboard.md)",
    "- [Structural usefulness assessment](usefulness-assessment.md)",
    "- [Plan summary](plan-summary.md)",
    "- [RACI matrix](raci-matrix.md)",
    "- [Prototype usability test plan](usability-test-plan.md)",
    "- [Verification plan](verification-plan.md)",
    "- [Coding-agent implementation handoff](implementation-plan.md)",
    "- [Full solution traceability](traceability.md)",
    "- [Technology inventory and rationale](technology-inventory.md)",
    "- [Deterministic and probabilistic logic](logic-determinism.md)",
    "- [Data dictionary and flows](data-dictionary.md)",
    "- [UI and storyboard traceability](ui-traceability.md)",
    "- [Model lint report](lint-report.md)",
    "",
    "## Diagrams",
    ""
  ];
  for (const view of semantic.views) {
    const resolved = resolve(view, semantic);
    const viewJson = path7.join(outputDir, "views", `${view.id}.view.json`);
    emitText(viewJson, pyStringify(resolved, 2));
    const outputs = [relPosix(outputDir, viewJson)];
    for (const [outputName, mermaid] of deps.renderMermaid(resolved, profile)) {
      const mermaidPath = path7.join(outputDir, "mermaid", `${outputName}.mmd`);
      const markdownPath = path7.join(outputDir, "markdown", `${outputName}.md`);
      emitText(mermaidPath, mermaid);
      const title = outputName === view.id ? resolved.name : pyTitle(outputName.replace(/-/g, " "));
      emitText(markdownPath, markdownFor(title, resolved.purpose, mermaid));
      outputs.push(relPosix(outputDir, mermaidPath), relPosix(outputDir, markdownPath));
      indexLines.push(`## [${title}](markdown/${outputName}.md)`, "", resolved.purpose, "");
      if (renderImages) {
        for (const extension of ["svg", "png"]) {
          const imagePath = path7.join(outputDir, extension, `${outputName}.${extension}`);
          fs8.mkdirSync(path7.dirname(imagePath), { recursive: true });
          renderImage(mermaidPath, imagePath);
          emittedFiles.add(imagePath);
          outputs.push(relPosix(outputDir, imagePath));
        }
      }
    }
    manifest.push({ view: view.id, kind: view.type, ir: relPosix(outputDir, viewJson), outputs });
  }
  if (pyTruthy(semantic.businessUnits) || pyTruthy(semantic.securityRoles) || pyTruthy(semantic.teams)) {
    const lintAnchor = "- [Model lint report](lint-report.md)";
    const anchorIndex = indexLines.indexOf(lintAnchor);
    if (anchorIndex !== -1) {
      indexLines.splice(anchorIndex, 0, "- [Dataverse security model](security-model.md)");
    }
  }
  emitText(path7.join(outputDir, "index.md"), indexLines.join("\n"));
  const managedFiles = [...emittedFiles].sort((a, b) => {
    const ka = process.platform === "win32" ? a.toLowerCase() : a;
    const kb = process.platform === "win32" ? b.toLowerCase() : b;
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const manifestDocument = {
    formatVersion: 2,
    tool: { name: "solution-architecture-modelling", version: toolVersion() },
    source: {
      model: semantic.id,
      schemaVersion: semantic.schemaVersion ?? null,
      profile: semantic.profile ?? {},
      canonicalSha256: canonicalDigest(document),
      profileSha256: canonicalDigest(profileDocument),
      prototypeSha256: browserPayload.model.prototypeSha256,
      browserRevisionSha256: browserPayload.model.browserRevisionSha256,
      generationInputSha256: canonicalDigest({
        model: document,
        profile: profileDocument,
        prototypes: browserPayload.model.prototypeSha256,
        toolVersion: toolVersion()
      }),
      reviewStatus: (semantic.provenance ?? {}).reviewStatus ?? null,
      reviewedAt: (semantic.provenance ?? {}).reviewedAt ?? null
    },
    files: managedFiles.map((filePath) => ({
      path: relPosix(outputDir, filePath),
      sha256: sha256File(filePath)
    })),
    views: manifest
  };
  fs8.writeFileSync(path7.join(outputDir, "diagram-manifest.json"), toEol(pyStringify(manifestDocument, 2)), "utf-8");
  return manifest;
}
function generate(document, profileDocument, loadedDocs, modelDir, outputDir, renderImages, deps = { renderMermaid }) {
  ensureSafeGenerationOutput(modelDir, outputDir);
  const finalOutput = path7.resolve(outputDir);
  const parent = path7.dirname(finalOutput);
  fs8.mkdirSync(parent, { recursive: true });
  const staging = fs8.mkdtempSync(path7.join(parent, `.${path7.basename(finalOutput)}.staging-`));
  const backup = path7.join(parent, `.${path7.basename(finalOutput)}.backup`);
  const semantic = document.semanticModel;
  try {
    const { errors, warnings } = validate(document, profileDocument, loadedDocs, modelDir);
    if (errors.length) {
      throw new BrowserModelValidationError(errors);
    }
    const origins = recordOriginMap(semantic, loadedDocs, modelDir);
    const report = lintReport(semantic, errors, warnings, origins);
    const manifest = generateIntoDirectory(
      document,
      profileDocument,
      loadedDocs,
      modelDir,
      staging,
      renderImages,
      report,
      deps
    );
    if (fs8.existsSync(finalOutput)) {
      for (const supplemental of fs8.readdirSync(finalOutput)) {
        if (/^impact-.*\.json$/.test(supplemental) || /^impact-.*\.md$/.test(supplemental) || supplemental === "model-lint.sarif") {
          fs8.copyFileSync(path7.join(finalOutput, supplemental), path7.join(staging, supplemental));
        }
      }
    }
    if (fs8.existsSync(backup)) {
      fs8.rmSync(backup, { recursive: true, force: true });
    }
    if (fs8.existsSync(finalOutput)) {
      fs8.renameSync(finalOutput, backup);
    }
    try {
      fs8.renameSync(staging, finalOutput);
    } catch (renameError) {
      if (renameError?.code === "EPERM" || renameError?.code === "EACCES" || renameError?.code === "EXDEV") {
        try {
          fs8.cpSync(staging, finalOutput, { recursive: true });
        } catch (copyError) {
          if (fs8.existsSync(finalOutput)) {
            fs8.rmSync(finalOutput, { recursive: true, force: true });
          }
          if (fs8.existsSync(backup)) {
            fs8.renameSync(backup, finalOutput);
          }
          throw copyError;
        }
      } else {
        if (fs8.existsSync(backup) && !fs8.existsSync(finalOutput)) {
          fs8.renameSync(backup, finalOutput);
        }
        throw renameError;
      }
    }
    if (fs8.existsSync(backup)) {
      fs8.rmSync(backup, { recursive: true, force: true });
    }
    return manifest;
  } finally {
    if (fs8.existsSync(staging)) {
      fs8.rmSync(staging, { recursive: true, force: true });
    }
  }
}

// src/cli.ts
var PROG = "solution-architecture";
var COMMANDS = {
  validate: { positionals: ["model_dir"], flags: {} },
  build: { positionals: ["model_dir"], flags: { "--out": { takesValue: true } } },
  compile: { positionals: ["model_dir"], flags: { "--out": { takesValue: true } } },
  generate: {
    positionals: ["model_dir"],
    flags: { "--out": { takesValue: true }, "--render-images": { takesValue: false } }
  },
  assess: {
    positionals: ["model_dir"],
    flags: {
      "--format": { takesValue: true, choices: ["text", "json"], default: "text" },
      "--out": { takesValue: true },
      "--strict": { takesValue: false }
    }
  },
  lint: {
    positionals: ["model_dir"],
    flags: {
      "--strict": { takesValue: false },
      "--format": { takesValue: true, choices: ["text", "json", "sarif"], default: "text" },
      "--out": { takesValue: true }
    }
  },
  impact: {
    positionals: ["model_dir", "target"],
    flags: { "--out": { takesValue: true } }
  }
};
var ArgparseError = class extends Error {
  constructor(prog, detail) {
    super(detail);
    this.prog = prog;
    this.detail = detail;
    this.name = "ArgparseError";
  }
};
var HelpRequested = class extends Error {
  constructor(text) {
    super("help");
    this.text = text;
    this.name = "HelpRequested";
  }
};
function flagKey(flag) {
  return flag.replace(/^--/, "").replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}
function writeOut(text) {
  process.stdout.write(text);
}
function writeErr(text) {
  process.stderr.write(text);
}
function writeTextEol(filePath, content) {
  fs9.mkdirSync(path8.dirname(path8.resolve(filePath)), { recursive: true });
  fs9.writeFileSync(filePath, EOL3 === "\n" ? content : content.replace(/\n/g, EOL3), "utf8");
}
function parseInteger(flag, value, prog) {
  if (!/^[+-]?\d+$/.test(value)) {
    throw new ArgparseError(prog, `argument ${flag}: invalid int value: '${value}'`);
  }
  return Number.parseInt(value, 10);
}
function parseArgs(argv) {
  const commandNames = Object.keys(COMMANDS);
  if (argv.length === 0) {
    throw new ArgparseError(PROG, "the following arguments are required: command");
  }
  const command = argv[0];
  if (command === "-h" || command === "--help") {
    throw new HelpRequested(`usage: ${PROG} [-h] {${commandNames.join(",")}} ...
`);
  }
  if (!(command in COMMANDS)) {
    const choices = commandNames.map((name) => `'${name}'`).join(", ");
    throw new ArgparseError(PROG, `argument command: invalid choice: '${command}' (choose from ${choices})`);
  }
  const spec = COMMANDS[command];
  const prog = `${PROG} ${command}`;
  const result = { command };
  for (const [flag, flagSpec] of Object.entries(spec.flags)) {
    if ("default" in flagSpec) result[flagKey(flag)] = flagSpec.default;
    else if (!flagSpec.takesValue) result[flagKey(flag)] = false;
  }
  const positionals = [];
  const unrecognized = [];
  let index = 1;
  while (index < argv.length) {
    const token = argv[index];
    if (token === "-h" || token === "--help") {
      throw new HelpRequested(`usage: ${prog} [-h] ${spec.positionals.join(" ")}
`);
    }
    if (token.startsWith("--")) {
      let name = token;
      let inlineValue;
      const equals = token.indexOf("=");
      if (equals !== -1) {
        name = token.slice(0, equals);
        inlineValue = token.slice(equals + 1);
      }
      const flagSpec = spec.flags[name];
      if (!flagSpec) {
        unrecognized.push(token);
        index += 1;
        continue;
      }
      if (flagSpec.takesValue) {
        let value = inlineValue;
        if (value === void 0) {
          value = argv[index + 1];
          if (value === void 0 || value.startsWith("--")) {
            throw new ArgparseError(prog, `argument ${name}: expected one argument`);
          }
          index += 1;
        }
        if (flagSpec.choices && !flagSpec.choices.includes(value)) {
          const choices = flagSpec.choices.map((choice) => `'${choice}'`).join(", ");
          throw new ArgparseError(prog, `argument ${name}: invalid choice: '${value}' (choose from ${choices})`);
        }
        result[flagKey(name)] = flagSpec.isInt ? parseInteger(name, value, prog) : value;
      } else {
        result[flagKey(name)] = true;
      }
      index += 1;
    } else {
      positionals.push(token);
      index += 1;
    }
  }
  if (positionals.length < spec.positionals.length) {
    const missing = spec.positionals.slice(positionals.length).join(", ");
    throw new ArgparseError(prog, `the following arguments are required: ${missing}`);
  }
  spec.positionals.forEach((name, position) => {
    const key = name === "model_dir" ? "modelDir" : name;
    result[key] = positionals[position];
  });
  const extras = positionals.slice(spec.positionals.length);
  const leftover = [...unrecognized, ...extras];
  if (leftover.length) {
    throw new ArgparseError(prog, `unrecognized arguments: ${leftover.join(" ")}`);
  }
  return result;
}
function runCommand(args) {
  const { model: document, loadedDocs } = loadModel(args.modelDir);
  const semantic = document.semanticModel;
  const profileDocument = readProfileDocument(args.modelDir, semantic);
  const { errors, warnings } = validate(document, profileDocument, loadedDocs, args.modelDir);
  const origins = recordOriginMap(semantic, loadedDocs, args.modelDir);
  if (args.command === "lint") {
    const report = lintReport(semantic, errors, warnings, origins);
    let content;
    if (args.format === "json") content = pyStringify(report, 2) + "\n";
    else if (args.format === "sarif") content = pyStringify(lintSarif(report), 2) + "\n";
    else content = lintMarkdown(report);
    if (args.out) {
      writeTextEol(args.out, content);
      writeOut(`Wrote lint report to ${args.out}
`);
    } else {
      writeOut(content);
    }
    return errors.length || args.strict && warnings.length ? 1 : 0;
  }
  if (args.command === "validate") {
    writeOut(`Validated ${semantic.name}
`);
    writeOut(
      `Requirements: ${semantic.requirements.length} | Components: ${semantic.components.length} | Relationships: ${semantic.relationships.length} | Schemas: ${semantic.dataSchemas.length} | Choice sets: ${semantic.choiceSets.length} | Data flows: ${semantic.dataFlows.length} | Screens: ${semantic.uiScreens.length} | Views: ${semantic.views.length}
`
    );
    for (const warning of warnings) writeOut(`WARNING: ${warning}
`);
    for (const error of errors) writeOut(`ERROR: ${error}
`);
    if (errors.length) return 1;
    writeOut("Validation passed with 0 errors.\n");
    return 0;
  }
  if (errors.length) {
    for (const error of errors) writeOut(`ERROR: ${error}
`);
    return 1;
  }
  if (args.command === "assess") {
    const result2 = usefulnessAssessment(document);
    const content = args.format === "json" ? pyStringify(result2, 2) + "\n" : usefulnessAssessmentMarkdown(result2);
    if (args.out) {
      writeTextEol(args.out, content);
      writeOut(`Wrote structural usefulness assessment to ${args.out}
`);
    } else {
      writeOut(content);
    }
    return args.strict && result2.status !== "strong-structural-baseline" ? 1 : 0;
  }
  if (args.command === "build") {
    const output = args.out || "semantic-model.yaml";
    writeYaml(output, document);
    writeOut(`Built ${output}
`);
    return 0;
  }
  if (args.command === "compile") {
    const target = args.out || "model.json";
    let outputFile = path8.resolve(target);
    const looksLikeDir = /[\\/]$/.test(target) || fs9.existsSync(outputFile) && fs9.statSync(outputFile).isDirectory();
    if (looksLikeDir) outputFile = path8.join(outputFile, "model.json");
    const relToSource = path8.relative(path8.resolve(args.modelDir), outputFile);
    if (relToSource && !relToSource.startsWith("..") && !path8.isAbsolute(relToSource)) {
      throw new Error(
        `Refusing to write the payload inside the model source directory (${args.modelDir}); it would be re-read as source. Choose an --out path outside it.`
      );
    }
    let payload;
    try {
      payload = architectureBrowserPayload(document, profileDocument, loadedDocs, args.modelDir);
    } catch (error) {
      if (error instanceof BrowserModelValidationError) {
        writeOut(`ERROR: ${error.message}
`);
        return 1;
      }
      throw error;
    }
    writeTextEol(outputFile, pyStringify(payload));
    writeOut(`Compiled model payload to ${outputFile}
`);
    return 0;
  }
  if (args.command === "generate") {
    const output = args.out || "generated";
    ensureSafeGenerationOutput(args.modelDir, output);
    const manifest = generate(
      document,
      profileDocument,
      loadedDocs,
      args.modelDir,
      output,
      Boolean(args.renderImages)
    );
    writeOut(`Generated ${manifest.length} curated Mermaid view definitions in ${output}
`);
    return 0;
  }
  let result;
  try {
    result = impact(document, args.target);
  } catch (error) {
    if (error && error.isKeyError) {
      throw new Error(`Unknown impact target: ${error.message}`);
    }
    throw error;
  }
  if (args.out) {
    fs9.mkdirSync(args.out, { recursive: true });
    if (!ID_PATTERN.test(args.target)) {
      throw new Error(`Unsafe impact target ID: ${args.target}`);
    }
    const outputDir = path8.resolve(args.out);
    const jsonPath = path8.resolve(outputDir, `impact-${args.target}.json`);
    const markdownPath = path8.resolve(outputDir, `impact-${args.target}.md`);
    if (path8.dirname(jsonPath) !== outputDir || path8.dirname(markdownPath) !== outputDir) {
      throw new Error(`Impact output escaped requested directory: ${args.target}`);
    }
    writeTextEol(jsonPath, pyStringify(result, 2));
    writeTextEol(markdownPath, impactMarkdown(result));
    writeOut(`Wrote structural impact analysis to ${args.out}
`);
  } else {
    writeOut(pyStringify(result, 2) + "\n");
  }
  return 0;
}
function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if (error instanceof HelpRequested) {
      writeOut(error.text);
      return 0;
    }
    if (error instanceof ArgparseError) {
      writeErr(`usage: ${error.prog}
${error.prog}: error: ${error.detail}
`);
      return 2;
    }
    throw error;
  }
  try {
    return runCommand(args);
  } catch (error) {
    writeErr(`ERROR: ${error?.message ?? String(error)}
`);
    return 1;
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv.slice(2));
}
export {
  main,
  parseArgs
};
