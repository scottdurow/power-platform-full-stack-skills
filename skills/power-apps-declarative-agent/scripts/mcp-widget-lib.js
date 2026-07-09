/**
 * MCP App Widget Library v1.0.0 — shared infrastructure for Dataverse MCP App widgets.
 *
 * This file is the canonical source for shared widget code. Copy everything
 * below into each widget's <script type="module"> block, after the CDN imports:
 *
 *   import { App } from 'https://cdn.jsdelivr.net/npm/@modelcontextprotocol/ext-apps/+esm';
 *   import { webLightTheme, webDarkTheme } from 'https://cdn.jsdelivr.net/npm/@fluentui/tokens/+esm';
 *
 * All declarations here expect App, webLightTheme, and webDarkTheme to be
 * in scope from those imports.
 */

const MCP_WIDGET_LIB_VERSION = '1.0.0';

// ═══════════════════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════════════════

const ZERO_GUID = '00000000-0000-0000-0000-000000000000';

// ═══════════════════════════════════════════════════════════════════
//  UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════

/** HTML-escape a string (safe for innerHTML injection). */
function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

/** Coerce to string, treating null/undefined as ''. */
function safeStr(v) { return v == null ? '' : String(v); }

/** Coerce to finite number or null. */
function safeNum(v) { const n = Number(v); return isFinite(n) ? n : null; }

/** Format a number as USD currency. */
function fmtMoney(v, currency = 'USD') {
  const n = safeNum(v);
  if (n == null) return '—';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n); }
  catch { return '$' + n.toLocaleString(); }
}

/** Format an ISO date string as a short locale date. */
function fmtDate(v) {
  const s = safeStr(v);
  if (!s) return '—';
  try {
    const [y, m, d] = s.split('T')[0].split('-').map(x => parseInt(x, 10));
    if (!y || !m || !d) return s;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch { return s; }
}

/** Format current time as HH:MM:SS.mmm for log lines. */
function fmtTs() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

// ═══════════════════════════════════════════════════════════════════
//  LOGGING
// ═══════════════════════════════════════════════════════════════════

/**
 * Structured console log with timestamp.
 * @param {string} api   – subsystem label (e.g. 'ontoolresult', 'HITL')
 * @param {string} msg   – message text or object
 * @param {'info'|'ok'|'err'|'warn'} kind
 */
function log(api, msg, kind = 'info') {
  try {
    const line = `[${fmtTs()}] ${api} — ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`;
    if (kind === 'err') console.error(line);
    else if (kind === 'warn') console.warn(line);
    else if (kind === 'ok') console.log(line);
    else console.info(line);
  } catch (_) { /* swallow */ }
}

// ═══════════════════════════════════════════════════════════════════
//  THEME
// ═══════════════════════════════════════════════════════════════════

/**
 * Apply Fluent UI token CSS variables for the given theme.
 * Sets `data-theme` on `<html>` and background/color on `<body>`.
 */
function applyTheme(theme) {
  const tokens = theme === 'dark' ? webDarkTheme : webLightTheme;
  const root = document.documentElement;
  for (const [t, v] of Object.entries(tokens)) root.style.setProperty('--' + t, v);
  root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  // Use token variables — never hardcoded colors (per MS widget guidelines).
  document.body.style.background = 'var(--colorNeutralBackground1)';
  document.body.style.color = 'var(--colorNeutralForeground1)';
}

// ═══════════════════════════════════════════════════════════════════
//  FLASH TOAST
// ═══════════════════════════════════════════════════════════════════

let _flashTimer = null;

/**
 * Show a brief toast notification at the top of the viewport.
 * @param {string} msg
 * @param {'info'|'ok'|'err'} kind
 * @param {number} duration – milliseconds (default 3000)
 */
function flash(msg, kind = 'info', duration = 3000) {
  let n = document.getElementById('flash-toast');
  if (!n) {
    n = document.createElement('div');
    n.id = 'flash-toast';
    document.body.appendChild(n);
  }
  n.className = 'flash ' + kind;
  n.textContent = msg;
  if (_flashTimer) clearTimeout(_flashTimer);
  _flashTimer = setTimeout(() => { n.remove(); _flashTimer = null; }, duration);
}

// ═══════════════════════════════════════════════════════════════════
//  HITL HELPERS  (edit_record → _save_record)
// ═══════════════════════════════════════════════════════════════════

/** Check whether a _save_record result indicates success. */
function isSaveOk(result) {
  if (!result || result.isError) return false;
  const hitl = result?._meta?.hitl_response;
  if (hitl && hitl.status === 'error') return false;
  return true;
}

/** Extract a human-readable error string from a failed save result. */
function extractSaveError(result) {
  const hitl = result?._meta?.hitl_response;
  if (hitl?.error) return String(hitl.error);
  if (result?.content) {
    const txt = (Array.isArray(result.content) ? result.content : [result.content])
      .filter(c => c && (c.type === 'text' || typeof c.text === 'string'))
      .map(c => c.text).join(' ').trim();
    if (txt) return txt;
  }
  try { return JSON.stringify(result).substring(0, 300); }
  catch { return 'unknown save error'; }
}

/**
 * Extract the entity + meta from an edit_record / create_record result.
 * Returns `{ entity, meta, sc }` or throws if the entity is unresolvable.
 */
function extractEntity(result) {
  const sc = result?.structuredContent || {};
  const meta = result?._meta || sc._meta || {};
  const entity = sc.entities?.[0] || meta.entities?.[0];
  if (!entity || !Array.isArray(entity.fields)) {
    throw new Error('Edit form returned no resolvable entity.');
  }
  return { entity, meta, sc };
}

/**
 * Build the full `_save_record` arguments payload for an UPDATE or CREATE.
 *
 * @param {object} opts
 * @param {object} opts.entity          – entity from extractEntity()
 * @param {object} opts.meta            – meta from extractEntity()
 * @param {object} opts.sc              – structuredContent from extractEntity()
 * @param {Array}  opts.fieldDecisions  – array of { fieldName, status, finalValue, originalValue }
 * @param {string} opts.recordId        – GUID for UPDATE, '' for CREATE
 * @param {number} opts.startedAt       – Date.now() when the flow began
 */
function buildSaveRecordArgs({ entity, meta, sc, fieldDecisions, recordId, startedAt }) {
  return {
    agent: meta.agent || sc?.agent || 'data_entry_agent',
    message: {
      tool_name: '_save_record',
      tool_output: {
        contractVersion: '1.0.0',
        correlationId: entity.correlationId || crypto?.randomUUID?.() || ZERO_GUID,
        decidedAt: new Date().toISOString(),
        entityName: entity.entityName,
        entityPluralName: entity.entityPluralName,
        fields: entity.fields,
        fieldDecisions,
        formUUID: sc?.formUUID || crypto?.randomUUID?.() || ZERO_GUID,
        metadata: {
          reviewChannel: 'AgentFeed',
          reviewDuration: (Date.now() - (startedAt || Date.now())) / 1000,
          submittedBy: ZERO_GUID,
        },
        recordId: recordId ?? entity.recordId ?? '',
        reviewerId: ZERO_GUID,
        reviewId: ZERO_GUID,
        status: fieldDecisions?.some(d => d.status === 'edited') ? 'partially_approved' : 'approved',
      },
    },
  };
}

/**
 * Full HITL edit flow: edit_record → modify field → _save_record.
 *
 * @param {object} app            – McpApp instance
 * @param {string} tableName      – Dataverse table logical name
 * @param {string} recordId       – GUID
 * @param {string} fieldName      – column to edit
 * @param {*}      newValue       – new userValue
 * @param {string} [sourceText]   – optional rationale text
 * @returns {{ ok: boolean, error?: string, newRecordId?: string }}
 */
async function editAndSaveField(app, tableName, recordId, fieldName, newValue, sourceText) {
  const startedAt = Date.now();
  try {
    // Step 1 — open HITL edit form
    const editResult = await app.callServerTool({
      name: 'edit_record',
      arguments: {
        table_name: tableName,
        record_id: recordId,
        column_names: [fieldName],
        ...(sourceText ? { source_text: sourceText } : {}),
      },
    });
    if (!editResult || editResult.isError) {
      return { ok: false, error: extractSaveError(editResult) || 'Could not open edit form.' };
    }
    const { entity, meta, sc } = extractEntity(editResult);
    if (!entity.recordId) {
      return { ok: false, error: 'Edit form returned no record ID.' };
    }

    // Step 2 — apply the new value
    const field = entity.fields.find(f => f?.fieldName === fieldName);
    if (!field) {
      return { ok: false, error: `Field "${fieldName}" missing from edit-form metadata.` };
    }
    const originalValue = field.existingValue ?? field.userValue ?? null;
    field.userValue = newValue;
    field.value = null;
    const changed = newValue !== originalValue;
    const fieldDecisions = [{
      fieldName,
      status: changed ? 'edited' : 'approved',
      finalValue: newValue,
      originalValue,
    }];

    // Step 3 — commit
    const saveResult = await app.callServerTool({
      name: '_save_record',
      arguments: buildSaveRecordArgs({ entity, meta, sc, fieldDecisions, recordId: entity.recordId, startedAt }),
    });
    if (isSaveOk(saveResult)) {
      return { ok: true };
    }
    return { ok: false, error: extractSaveError(saveResult) || 'Save failed.' };
  } catch (e) {
    return { ok: false, error: e?.message || 'Something went wrong.' };
  }
}

/**
 * HITL create flow: create_record → populate fields → _save_record.
 *
 * @param {object} app            – McpApp instance
 * @param {string} tableName      – Dataverse table logical name
 * @param {string[]} columnNames  – columns to include in the form
 * @param {object} formValues     – { fieldName: value } map
 * @returns {{ ok: boolean, recordId?: string, error?: string }}
 */
async function createRecord(app, tableName, columnNames, formValues) {
  const startedAt = Date.now();
  try {
    const createResult = await app.callServerTool({
      name: 'create_record',
      arguments: { table_name: tableName, ...(columnNames?.length ? { column_names: columnNames } : {}) },
    });
    if (!createResult || createResult.isError) {
      return { ok: false, error: extractSaveError(createResult) || 'Could not open create form.' };
    }
    const { entity, meta, sc } = extractEntity(createResult);

    // Snapshot originals, then apply supplied values
    const originals = {};
    for (const f of entity.fields) {
      originals[f.fieldName] = f.userValue === undefined ? null : JSON.parse(JSON.stringify(f.userValue));
    }
    for (const f of entity.fields) {
      const supplied = formValues[f.fieldName];
      if (supplied === undefined) { f.value = null; continue; }
      f.userValue = supplied;
      f.value = null;
    }
    const fieldDecisions = entity.fields.map(f => {
      const ov = originals[f.fieldName] ?? null;
      const fv = f.userValue === undefined ? null : f.userValue;
      const changed = JSON.stringify(fv) !== JSON.stringify(ov);
      return { fieldName: f.fieldName, status: changed ? 'edited' : 'approved', finalValue: fv, originalValue: ov };
    });

    const saveResult = await app.callServerTool({
      name: '_save_record',
      arguments: buildSaveRecordArgs({ entity, meta, sc, fieldDecisions, recordId: '', startedAt }),
    });
    const hitl = saveResult?._meta?.hitl_response;
    const newId = hitl?.recordId || null;
    if (isSaveOk(saveResult) && newId) {
      return { ok: true, recordId: newId };
    }
    return { ok: false, error: extractSaveError(saveResult) || 'Create failed.' };
  } catch (e) {
    return { ok: false, error: e?.message || 'Something went wrong.' };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FETCHXML / DATA LOADING
// ═══════════════════════════════════════════════════════════════════

/**
 * Execute a `view_data` call and return the result + baseFetchXml.
 * @returns {{ records, sortedIds, columns, fetchXml, totalCount }}
 */
async function viewData(app, tableName, fields, filter) {
  const result = await app.callServerTool({
    name: 'view_data',
    arguments: { table_name: tableName, fields, natural_language_filter: filter || '' },
  });
  const meta = result?._meta || {};
  const ds = meta.dataSet || {};
  return {
    records: meta.records || {},
    sortedIds: meta.sortedRecordIds || Object.keys(meta.records || {}),
    columns: ds.columns || meta.columns || [],
    fetchXml: meta.fetchXml || null,
    totalCount: ds.totalResultCount || meta.totalResultCount || 0,
  };
}

/**
 * Execute a `load_data` call with raw FetchXml.
 * @returns {{ records, sortedIds, columns, totalCount, pagingCookie }}
 */
async function loadData(app, fetchXml) {
  const result = await app.callServerTool({
    name: 'load_data',
    arguments: { fetchXml },
  });
  const meta = result?._meta || {};
  return {
    records: meta.records || {},
    sortedIds: meta.sortedRecordIds || Object.keys(meta.records || {}),
    columns: (meta.dataSet?.columns) || meta.columns || [],
    totalCount: typeof meta.totalResultCount === 'number' ? meta.totalResultCount : 0,
    pagingCookie: meta.pagingCookie || meta.paging_cookie || meta['paging-cookie'] || null,
  };
}

/**
 * Run multiple count-only FetchXml queries in parallel and return an object
 * of `{ key: count }`.
 *
 * @param {object} app
 * @param {{ key: string, fetchXml: string }[]} buckets
 * @returns {Promise<Record<string, number>>}
 */
async function loadCounts(app, buckets) {
  const results = await Promise.all(
    buckets.map(b => app.callServerTool({ name: 'load_data', arguments: { fetchXml: b.fetchXml } }))
  );
  const counts = {};
  buckets.forEach((b, i) => {
    counts[b.key] = Number(results[i]?._meta?.totalResultCount) || 0;
  });
  return counts;
}

/**
 * Build a count-only FetchXml query string.
 * @param {string} entityName
 * @param {string} pkAttribute   – primary key attribute name
 * @param {string} filterXml     – inner filter conditions XML
 */
function buildCountFetchXml(entityName, pkAttribute, filterXml = '') {
  return `<fetch page="1" count="1" returntotalrecordcount="true">` +
    `<entity name="${entityName}">` +
    `<attribute name="${pkAttribute}"/>` +
    `<filter type="and">${filterXml}</filter>` +
    `</entity></fetch>`;
}

// ═══════════════════════════════════════════════════════════════════
//  SEND MESSAGE + CLIPBOARD
// ═══════════════════════════════════════════════════════════════════

/**
 * Send a user message to the chat host with clipboard fallback.
 * @param {object} app  – McpApp instance
 * @param {string} text – message text
 * @returns {{ sent: boolean, copied: boolean }}
 */
async function sendChatMessage(app, text) {
  let copied = false;
  let sent = false;

  // 1) Clipboard backup
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch (e) {
    log('clipboard', `✗ ${e?.message || e}`, 'warn');
  }

  // 2) SDK sendMessage — returns { isError?: boolean }
  if (typeof app?.sendMessage === 'function') {
    try {
      const res = await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
      sent = !res?.isError;
      if (res?.isError) log('sendMessage', 'host rejected message (isError)', 'warn');
    } catch (e) {
      log('sendMessage', `✗ host rejected: ${e?.message || e}`, 'err');
    }
  }

  // 3) Flash outcome
  if (sent) {
    flash('Message sent to chat ↓', 'ok');
  } else if (copied) {
    flash('Copied to clipboard — paste into chat (Ctrl+V) then Enter', 'info');
  } else {
    flash('Could not send or copy message. Please type it manually.', 'err');
  }
  return { sent, copied };
}

// ═══════════════════════════════════════════════════════════════════
//  BUTTON HELPERS
// ═══════════════════════════════════════════════════════════════════

const _busyBtns = {};

/**
 * Toggle a button into/out of a busy (spinner + disabled) state by ID.
 * Pass `busyLabel = null` to restore.
 */
function setBtnBusy(id, busyLabel) {
  const btn = document.getElementById(id);
  if (!btn) return;
  if (busyLabel == null) {
    delete _busyBtns[id];
    if (btn.dataset.origHtml != null) {
      btn.innerHTML = btn.dataset.origHtml;
      delete btn.dataset.origHtml;
    }
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
  } else {
    _busyBtns[id] = busyLabel;
    if (btn.dataset.origHtml == null) btn.dataset.origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = `<span class="spinner-inline"></span> ${escapeHtml(busyLabel || 'Working…')}`;
  }
}

/** Run an async action while showing a busy spinner on a button (by ID). */
async function withBusy(id, busyLabel, action) {
  setBtnBusy(id, busyLabel);
  try { return await action(); }
  finally { setBtnBusy(id, null); }
}

/** Run an async action while showing a busy spinner on a button element. */
async function withBusyEl(btn, busyLabel, action) {
  if (!btn) return action();
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.innerHTML = `<span class="spinner-inline"></span> ${escapeHtml(busyLabel || 'Working…')}`;
  try { return await action(); }
  finally {
    if (document.body.contains(btn)) {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.innerHTML = orig;
    }
  }
}

/** Brief press-pulse animation on a .btn element. */
function pulseBtn(btn) {
  if (!btn) return;
  btn.classList.remove('pressed');
  void btn.offsetWidth;
  btn.classList.add('pressed');
  setTimeout(() => btn?.classList?.remove('pressed'), 400);
}

// ═══════════════════════════════════════════════════════════════════
//  MODAL SYSTEM
// ═══════════════════════════════════════════════════════════════════

let _modalState = null;

/**
 * Open a modal dialog.
 * @param {{ html: string, wire?: (host: HTMLElement) => void }} state
 */
function openModal(state) {
  _modalState = state;
  _renderModal();
  setTimeout(() => {
    const host = document.getElementById('modal-host');
    const focusable = host?.querySelector('select, input, textarea, button:not(.modal-close)');
    focusable?.focus();
  }, 50);
}

/** Close the current modal. */
function closeModal() {
  _modalState = null;
  const m = document.getElementById('modal-host');
  if (m) m.innerHTML = '';
}

function _renderModal() {
  let host = document.getElementById('modal-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'modal-host';
    document.body.appendChild(host);
  }
  if (!_modalState) { host.innerHTML = ''; return; }
  host.innerHTML = _modalState.html;
  host.querySelectorAll('[data-modal-close]').forEach(b => b.addEventListener('click', closeModal));
  if (typeof _modalState.wire === 'function') _modalState.wire(host);
}

// Auto-close on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && _modalState) closeModal();
});

// Auto-pulse on .btn mousedown
document.addEventListener('mousedown', (e) => {
  const b = e.target?.closest?.('.btn');
  if (b && !b.disabled) pulseBtn(b);
}, true);

// ═══════════════════════════════════════════════════════════════════
//  AUTO-FULLSCREEN
// ═══════════════════════════════════════════════════════════════════

const FULLSCREEN_STORAGE_MAX = 50;

/** Compute a fingerprint for a tool result to de-dupe auto-fullscreen. */
function fingerprintToolResult(result) {
  const r = result || {};
  const id = r.toolCallId || r.tool_call_id || r.id
    || r._meta?.tool_call_id || r._meta?.toolCallId || null;
  if (id) return 'id:' + String(id);
  try {
    const s = JSON.stringify(r.structuredContent ?? r.content ?? r);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return 'h:' + (h >>> 0).toString(36);
  } catch { return 'fp:' + Date.now(); }
}

/**
 * Create auto-fullscreen helpers scoped to a storage key.
 * @param {string} storageKey – unique per widget type
 * @returns {{ hasBeenDone: (fp) => boolean, markDone: (fp) => void }}
 */
function createFullscreenTracker(storageKey) {
  return {
    hasBeenDone(fp) {
      try {
        const raw = sessionStorage.getItem(storageKey);
        return raw ? JSON.parse(raw).includes(fp) : false;
      } catch { return false; }
    },
    markDone(fp) {
      try {
        const raw = sessionStorage.getItem(storageKey);
        const arr = raw ? JSON.parse(raw) : [];
        if (!arr.includes(fp)) arr.push(fp);
        while (arr.length > FULLSCREEN_STORAGE_MAX) arr.shift();
        sessionStorage.setItem(storageKey, JSON.stringify(arr));
      } catch {}
    },
  };
}

/**
 * Attempt auto-fullscreen once. Respects the sticky-close fingerprint
 * so closing fullscreen won't re-trigger on the same tool result.
 */
async function attemptAutoFullscreen(app, result, storageKey, stateRef) {
  if (stateRef.attempted) return;
  stateRef.attempted = true;
  const tracker = createFullscreenTracker(storageKey);
  const fp = fingerprintToolResult(result);
  if (tracker.hasBeenDone(fp)) {
    log('autoFullscreen', `skipped — fp already seen: ${fp}`, 'info');
    return;
  }
  try {
    const res = await app.requestDisplayMode({ mode: 'fullscreen' });
    if (res?.mode) {
      stateRef.displayMode = res.mode;
      document.body.dataset.display = res.mode;
    }
    tracker.markDone(fp);
    log('autoFullscreen', '✓ granted', 'ok');
  } catch (e) {
    log('autoFullscreen', `refused: ${e?.message || e}`, 'info');
  }
}

/** Wire up a manual "Expand" button. */
function wireExpandButton(buttonId, app, stateRef) {
  document.getElementById(buttonId)?.addEventListener('click', async () => {
    try {
      const res = await app.requestDisplayMode({ mode: 'fullscreen' });
      const mode = res?.mode || 'fullscreen';
      stateRef.displayMode = mode;
      document.body.dataset.display = mode;
    } catch (e) {
      log('expand', `refused: ${e?.message || e}`, 'warn');
    }
  });
}

// ═══════════════════════════════════════════════════════════════════
//  TOOL RESULT PARSING
// ═══════════════════════════════════════════════════════════════════

/**
 * Extract structuredContent from a tool result, handling AI Builder
 * text-fallback (JSON inside markdown fences or plain text chunks).
 */
function parseToolResult(result) {
  let data = result?.structuredContent;

  const tryParse = (raw) => {
    if (!raw || typeof raw !== 'string') return null;
    let s = raw.trim();
    const fence = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fence) s = fence[1].trim();
    try { return JSON.parse(s); } catch { return null; }
  };

  if (!data || typeof data === 'string') {
    if (typeof data === 'string') {
      const parsed = tryParse(data);
      if (parsed) data = parsed;
    }
    if (!data || typeof data !== 'object') {
      const textChunks = Array.isArray(result?.content)
        ? result.content.filter(c => c && (c.type === 'text' || typeof c.text === 'string')).map(c => c.text)
        : [];
      for (const chunk of textChunks) {
        const parsed = tryParse(chunk);
        if (parsed && typeof parsed === 'object') { data = parsed; break; }
      }
    }
  }
  return data || null;
}

// ═══════════════════════════════════════════════════════════════════
//  WIDGET BOOTSTRAP
// ═══════════════════════════════════════════════════════════════════

/**
 * Initialize an MCP App widget with standard boilerplate.
 *
 * @param {object} config
 * @param {string}  config.name               – widget name (e.g. 'my-widget')
 * @param {string}  [config.version='1.0.0']  – widget version
 * @param {string}  [config.rootId='widget-root']  – root element ID for loading/error states
 * @param {(data: object, app: object) => void} config.onData   – called with parsed tool result data
 * @param {(theme: string) => void}            [config.onTheme] – extra theme change callback
 * @param {string}  [config.loadingMessage='Loading…'] – contextual loading message
 * @param {boolean} [config.autoFullscreen=true]
 * @param {string}  [config.fullscreenStorageKey]
 * @returns {Promise<{ app: object, state: { displayMode: string, attempted: boolean } }>}
 */
async function bootstrapWidget(config) {
  const {
    name,
    version = '1.0.0',
    rootId = 'widget-root',
    onData,
    onTheme,
    loadingMessage = 'Loading…',
    autoFullscreen = true,
    fullscreenStorageKey,
  } = config;

  const state = { displayMode: 'inline', attempted: false };
  const storageKey = fullscreenStorageKey || `mcp-app:${name}:autoFullscreenedFingerprints`;

  // Show loading state (use a contextual message, not just "Loading…")
  const root = document.getElementById(rootId);
  if (root) {
    root.innerHTML = `<div class="loading-state"><fluent-spinner></fluent-spinner><span>${escapeHtml(loadingMessage)}</span></div>`;
  }

  // Helper: show error state with a "Try again" button (per MS widget guidelines)
  function showError(msg) {
    if (!root) return;
    root.innerHTML = `<div class="error-state"><span>⚠ ${escapeHtml(msg)}</span></div>`;
  }

  const app = new App({ name, version }, {});

  // Use addEventListener (on* setters are deprecated in the MCP Apps SDK).
  // Register before connect() to avoid missing notifications.

  app.addEventListener('toolresult', (result) => {
    if (result.isError) {
      log('toolresult', 'Tool returned an error', 'err');
      showError('Tool returned an error.');
      return;
    }
    const data = parseToolResult(result);
    if (data) {
      onData(data, app);
      if (autoFullscreen) {
        attemptAutoFullscreen(app, result, storageKey, state);
      }
    } else {
      showError('No structured data received from tool.');
    }
  });

  // hostcontextchanged is not supported in M365 Copilot but works in other
  // MCP Apps hosts. Initial theme comes from getHostContext() after connect().
  app.addEventListener('hostcontextchanged', (ctx) => {
    if (ctx?.theme) {
      applyTheme(ctx.theme);
      onTheme?.(ctx.theme);
    }
    if (ctx?.displayMode && ctx.displayMode !== state.displayMode) {
      state.displayMode = ctx.displayMode;
      document.body.dataset.display = ctx.displayMode;
    }
  });

  await app.connect();

  const hostCtx = app.getHostContext?.();
  if (hostCtx?.theme) {
    applyTheme(hostCtx.theme);
    onTheme?.(hostCtx.theme);
  }
  if (hostCtx?.displayMode) {
    state.displayMode = hostCtx.displayMode;
    document.body.dataset.display = hostCtx.displayMode;
  }

  log('bootstrap', `${name} v${version} connected`, 'ok');

  return { app, state };
}

// ═══════════════════════════════════════════════════════════════════
//  BASE CSS (inject via insertBaseStyles())
// ═══════════════════════════════════════════════════════════════════

const BASE_CSS = `
/* ── Reset ── */
*, *::before, *::after { box-sizing: border-box; }
html, body { height: 100%; }
body {
  margin: 0; padding: 16px;
  font-family: var(--fontFamilyBase, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  font-size: 14px; line-height: 1.5;
  background: var(--colorNeutralBackground1, #fff);
  color: var(--colorNeutralForeground1, #242424);
}

/* ── Widget root ── */
#widget-root {
  display: flex; flex-direction: column; gap: 16px;
  max-width: 960px; margin: 0 auto; min-height: 100%;
}

/* ── Fullscreen-aware layout ── */
@media (min-width: 1100px) {
  body { padding: 24px 32px; }
  #widget-root { gap: 20px; }
}
body[data-display="fullscreen"] { padding: 24px 40px; }
body[data-display="fullscreen"] #widget-root { max-width: none; }
body[data-display="fullscreen"] .expand-btn { display: none; }

/* ── Loading & error states ── */
.loading-state {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 200px; gap: 12px; color: var(--colorNeutralForeground3, #616161);
}
.error-state {
  padding: 16px; background: var(--colorStatusDangerBackground1, #fde7e9);
  border-radius: 8px; color: var(--colorStatusDangerForeground1, #c50f1f);
  border-left: 4px solid var(--colorStatusDangerForeground1, #c50f1f);
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}

/* ── Buttons ── */
.btn {
  padding: 6px 14px; border-radius: 4px; border: 1px solid transparent;
  background: var(--colorBrandBackground, #0f6cbd); color: var(--colorNeutralForegroundOnBrand, #fff);
  font-size: 13px; font-weight: 600; cursor: pointer;
  transition: background-color .15s, transform .08s, box-shadow .08s;
  display: inline-flex; align-items: center; gap: 6px; position: relative;
}
.btn:focus-visible { outline: 2px solid var(--colorStrokeFocus2, #000); outline-offset: 2px; }
.btn:hover:not(:disabled) { background: var(--colorBrandBackgroundHover, #115ea3); }
.btn:active:not(:disabled) { transform: translateY(1px) scale(0.98); box-shadow: 0 1px 2px rgba(0,0,0,0.15) inset; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn[aria-busy="true"] { opacity: 0.85; }
.btn.secondary {
  background: var(--colorNeutralBackground1, #fff);
  color: var(--colorNeutralForeground1, #242424);
  border-color: var(--colorNeutralStroke1, #d1d1d1);
}
.btn.secondary:hover:not(:disabled) { background: var(--colorNeutralBackground3, #e0e0e0); }
.btn.success { background: var(--colorStatusSuccessBackground1, #107c10); color: var(--colorNeutralForegroundOnBrand, #fff); }
.btn.success:hover:not(:disabled) { background: var(--colorStatusSuccessBackground2, #0e6b0e); }
.btn.ghost {
  background: transparent; color: var(--colorBrandForeground1, #0f6cbd);
  border-color: transparent; padding: 4px 8px;
}
.btn.ghost:hover:not(:disabled) { background: var(--colorNeutralBackground2, #f5f5f5); }
.btn.small { padding: 3px 10px; font-size: 12px; }

/* ── Spinner ── */
@keyframes spin { to { transform: rotate(360deg); } }
.btn .spinner-inline,
.spinner-inline {
  display: inline-block; width: 12px; height: 12px;
  border: 2px solid currentColor; border-right-color: transparent;
  border-radius: 50%; animation: spin .7s linear infinite; vertical-align: middle;
}

/* ── Badges ── */
.badge {
  display: inline-flex; align-items: center; padding: 2px 8px;
  border-radius: 100px; font-size: 11px; font-weight: 700; color: var(--colorNeutralForegroundOnBrand, #fff); white-space: nowrap;
}
.badge.danger  { background: var(--colorStatusDangerForeground1, #c50f1f); }
.badge.warning { background: var(--colorStatusWarningForeground1, #d83b01); }
.badge.caution { background: var(--colorStatusWarningBackground2, #f7630c); color: var(--colorNeutralForeground1, #1a1a1a); }
.badge.success { background: var(--colorStatusSuccessForeground1, #498205); }
.badge.info    { background: var(--colorBrandBackground, #0f6cbd); }
.badge.neutral { background: var(--colorNeutralBackground4, #d1d1d1); color: var(--colorNeutralForeground1, #1a1a1a); }

/* ── Skeleton shimmer ── */
@keyframes skeleton-shimmer {
  0%   { background-position: -240px 0; }
  100% { background-position: calc(240px + 100%) 0; }
}
.skeleton-bar {
  display: inline-block; height: 12px; width: 80%; border-radius: 4px;
  background: linear-gradient(90deg,
    var(--colorNeutralBackground3, #e6e6e6) 0%,
    var(--colorNeutralBackground4, #f0f0f0) 50%,
    var(--colorNeutralBackground3, #e6e6e6) 100%);
  background-size: 240px 100%; background-repeat: no-repeat;
  animation: skeleton-shimmer 1.2s ease-in-out infinite; vertical-align: middle;
}
.skeleton-bar.w-30 { width: 30%; }
.skeleton-bar.w-50 { width: 50%; }
.skeleton-bar.w-70 { width: 70%; }
.skeleton-bar.w-90 { width: 90%; }
.skeleton-bar.w-pill { width: 64px; height: 16px; border-radius: 100px; }
.skeleton-bar.w-icon { width: 14px; height: 14px; border-radius: 50%; }

/* ── Flash toast ── */
.flash {
  position: fixed; top: 12px; left: 50%; transform: translateX(-50%); white-space: nowrap;
  padding: 8px 18px; border-radius: 4px;
  font-size: 13px; font-weight: 600; color: var(--colorNeutralForegroundOnBrand, #fff); z-index: 9999;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  animation: flash-in .2s ease;
}
@keyframes flash-in { from { opacity:0; transform:translateX(-50%) translateY(-8px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
.flash.ok { background: var(--colorStatusSuccessForeground1, #107c10); }
.flash.err { background: var(--colorStatusDangerForeground1, #c50f1f); }
.flash.info { background: var(--colorBrandBackground, #0f6cbd); }

/* ── Modal ── */
.modal-backdrop {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 9000; padding: 24px; animation: fade-in .15s ease;
}
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
.modal-card {
  background: var(--colorNeutralBackground1, #fff);
  color: var(--colorNeutralForeground1, #242424);
  border-radius: 10px; padding: 0;
  width: min(560px, 100%); max-height: 90vh; overflow: hidden;
  display: flex; flex-direction: column;
  box-shadow: 0 10px 40px rgba(0,0,0,0.3);
}
.modal-header {
  padding: 16px 20px; border-bottom: 1px solid var(--colorNeutralStroke1, #d1d1d1);
  display: flex; align-items: center; justify-content: space-between;
}
.modal-header h3 { margin: 0; font-size: 16px; }
.modal-body { padding: 20px; overflow-y: auto; flex: 1; }
.modal-footer {
  padding: 12px 20px; border-top: 1px solid var(--colorNeutralStroke1, #d1d1d1);
  display: flex; justify-content: flex-end; gap: 8px;
}
.modal-close {
  background: none; border: none; font-size: 18px; cursor: pointer;
  color: var(--colorNeutralForeground2, #616161); padding: 4px;
}
.modal-close:hover { color: var(--colorNeutralForeground1, #242424); }

/* ── Form layout ── */
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 18px; }
.form-row { display: flex; flex-direction: column; gap: 4px; }
.form-row.full { grid-column: 1 / -1; }
.form-row label { font-size: 12px; font-weight: 600; color: var(--colorNeutralForeground2, #424242); }
.form-row input, .form-row select, .form-row textarea {
  padding: 7px 10px; border-radius: 4px;
  border: 1px solid var(--colorNeutralStroke1, #d1d1d1);
  background: var(--colorNeutralBackground1, #fff);
  color: var(--colorNeutralForeground1, #242424);
  font-size: 13px; font-family: inherit;
}
.form-row input:focus, .form-row select:focus, .form-row textarea:focus {
  outline: 2px solid var(--colorBrandStroke1, #0f6cbd);
  outline-offset: -1px; border-color: transparent;
}

/* ── Expand button (hidden in fullscreen) ── */
.expand-btn {
  background: var(--colorNeutralBackground1, #fff);
  border: 1px solid var(--colorNeutralStroke1, #d1d1d1);
  color: var(--colorNeutralForeground1, #242424);
  padding: 6px 12px; border-radius: 4px;
  font-size: 12px; font-weight: 500; cursor: pointer;
  display: flex; align-items: center; gap: 6px;
  transition: background 0.15s;
}
.expand-btn:hover { background: var(--colorNeutralBackground3, #e0e0e0); }
`;

/**
 * Inject the base CSS into the document `<head>` (idempotent).
 * Call this at the top of your widget before any rendering.
 */
function insertBaseStyles() {
  if (document.getElementById('mcp-widget-base-css')) return;
  const style = document.createElement('style');
  style.id = 'mcp-widget-base-css';
  style.textContent = BASE_CSS;
  document.head.appendChild(style);
}
