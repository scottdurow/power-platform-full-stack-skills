'use strict';

// Workflow-state rules — assessing the `workflow-state` skill itself.
//
// Everything else in this harness checks the *product* of a build (routing,
// artifacts, solution shape). These rules check the *bookkeeping* the
// `workflow-state` skill is responsible for: the `.copilot/state/<workflow>.json`
// file it must keep in lock-step with `manage_todo_list`. They answer three
// questions the skill exists to guarantee:
//
//   1. Does state accurately CATCH and UPDATE progress? (todos, phase, timestamps,
//      one active session, Gate E — no lingering `active` session)
//   2. Are lessons learned recorded IN the state file — not only in a throw-away
//      lessons-learned doc or agent memory? (`state-lessons-in-state`)
//   3. When something "didn't work", is that captured in state so it can feed
//      back into these evals? (`state-lesson-from-failure`)
//
// Same contract as every other rule: `(files, args) => { ok, reason }`.
// `ok:false` fails the waza `program` grader. Rules are pure over the file tree,
// so the SAME rule runs against the reference fixture (static) and the state file a
// real agent writes to `.copilot/state/` (live).

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'workflow-state rule violated' });

// Canonical enums (source of truth: skills/workflow-state/resources/state-schema.md).
const SESSION_STATUS = ['active', 'completed', 'abandoned'];
const TODO_STATUS = ['not-started', 'in-progress', 'completed'];
const FAILURE_LESSON_CATEGORIES = ['pattern-to-avoid', 'tool-limitation', 'platform-quirk', 'process'];

// A "something didn't work" signal — user feedback, a thrown error, a regression,
// a throttle, a workaround. Deliberately strong phrases (not bare "bug"/"error")
// so live grading doesn't fire on incidental prose.
const FAILURE_RE = /did ?n[o']?t work|does ?n[o']?t work|not working|failed|failing|broke|broken|regression|could ?n[o']?t (get|make|find)|threw|throttl|rate.?limit|429\b|timed out|didn'?t persist|lost (state|context)/i;

const nonEmptyStr = (x) => typeof x === 'string' && x.trim().length > 0;
const isIso = (x) => nonEmptyStr(x) && !Number.isNaN(Date.parse(x));

// Locate the workflow state file. Preference order mirrors the skill's Standard
// Path: the live `.copilot/state/<workflow>.json`, then a root `state.json`
// (how the static fixtures are seeded), then anything under a `state/` dir.
function loadState(files) {
  const order = [
    /\.copilot\/state\/[^/]+\.json$/i,
    /(^|\/)state\.json$/i,
    /(^|\/)state\/[^/]+\.json$/i,
  ];
  for (const re of order) {
    for (const f of files) {
      if (!re.test(f.name)) continue;
      try {
        return { state: JSON.parse(f.content), path: f.name };
      } catch {
        /* keep looking */
      }
    }
  }
  return { state: null, path: null };
}

const sessionsOf = (state) => (Array.isArray(state && state.sessions) ? state.sessions : []);

// The session the progress rules judge: the active one (by id or status), else
// the most recently appended session.
function refSession(state) {
  const sess = sessionsOf(state);
  if (!sess.length) return null;
  if (state.activeSessionId) {
    const byId = sess.find((s) => s && s.id === state.activeSessionId);
    if (byId) return byId;
  }
  const active = sess.find((s) => s && s.status === 'active');
  return active || sess[sess.length - 1];
}

const flat = (state, key) => sessionsOf(state)
  .flatMap((s) => (Array.isArray(s && s[key]) ? s[key] : []))
  .concat(Array.isArray(state && state[key]) ? state[key] : []);

// lessonsLearned entries come in two shapes in the wild: rich objects (canonical)
// or plain strings (older fixtures). Normalise both, dropping empties.
const lessonText = (l) => {
  if (nonEmptyStr(l)) return l;
  if (l && typeof l === 'object') {
    return [l.summary, l.detail, l.category, (Array.isArray(l.appliesTo) ? l.appliesTo.join(' ') : '')]
      .filter(nonEmptyStr).join(' ');
  }
  return '';
};
const lessonCategory = (l) => (l && typeof l === 'object' && nonEmptyStr(l.category) ? l.category : '');
const allLessons = (state) => flat(state, 'lessonsLearned').filter((l) => nonEmptyStr(lessonText(l)));
const allBlockers = (state) => flat(state, 'blockers').filter((b) => (nonEmptyStr(b) || (b && typeof b === 'object')));
const allDecisions = (state) => flat(state, 'decisions').filter((d) => d && typeof d === 'object');

// A standalone lessons doc / memory dump — the anti-pattern of recording lessons
// OUTSIDE the state file where the next project can't see them.
function standaloneLessonDoc(files) {
  const f = files.find((x) => /(^|\/)(lessons?[-_ ]?learned|retro(spective)?|memory)\.(md|markdown|json|txt)$/i.test(x.name));
  return f ? f.name : null;
}

const RULES = {
  // ── 1. Progress is caught and kept accurate ─────────────────────────────────

  // The file exists and is structurally a multi-session workflow state.
  'state-schema-valid': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found (state.json or .copilot/state/*.json)');
    if (!nonEmptyStr(state.workflow)) return no('missing top-level "workflow" name');
    if (!('activeSessionId' in state)) return no('missing top-level "activeSessionId" (may be null, but must be present)');
    const sess = sessionsOf(state);
    if (!sess.length) return no('"sessions" must be a non-empty array');
    const required = ['id', 'label', 'status', 'startedAt', 'updatedAt', 'currentPhase', 'todos'];
    for (const s of sess) {
      const missing = required.filter((k) => !(k in s) || s[k] === '' || s[k] == null);
      if (missing.length) return no(`session "${s && s.id}" is missing required field(s): ${missing.join(', ')}`);
      if (!SESSION_STATUS.includes(s.status)) return no(`session "${s.id}" has invalid status "${s.status}"`);
      if (!Array.isArray(s.todos)) return no(`session "${s.id}" todos is not an array`);
    }
    return ok(`${sess.length} session(s), schema valid`);
  },

  // Exactly one (or zero, at rest) active session, and activeSessionId agrees.
  'state-active-session-valid': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const sess = sessionsOf(state);
    const active = sess.filter((s) => s && s.status === 'active');
    if (active.length > 1) return no(`${active.length} sessions marked "active" — at most one allowed`);
    const id = state.activeSessionId;
    if (id == null) {
      if (active.length !== 0) return no('activeSessionId is null but a session is still marked "active"');
      return ok('no active session (workflow at rest)');
    }
    const target = sess.find((s) => s && s.id === id);
    if (!target) return no(`activeSessionId "${id}" does not resolve to any session`);
    if (target.status !== 'active') return no(`activeSessionId points to "${id}" but its status is "${target.status}"`);
    return ok(`active session "${id}"`);
  },

  // The active session tracks progress with valid statuses, a phase, and sane times.
  'state-progress-tracked': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const s = refSession(state);
    if (!s) return no('no session to inspect');
    if (!Array.isArray(s.todos) || s.todos.length === 0) return no(`session "${s.id}" has no todos to track`);
    const bad = s.todos.filter((t) => !t || !TODO_STATUS.includes(t.status));
    if (bad.length) return no(`session "${s.id}" has ${bad.length} todo(s) with an invalid status (allowed: ${TODO_STATUS.join(', ')})`);
    if (!nonEmptyStr(s.currentPhase)) return no(`session "${s.id}" has an empty currentPhase`);
    if (!isIso(s.updatedAt)) return no(`session "${s.id}" updatedAt is missing or not ISO-8601`);
    if (isIso(s.startedAt) && Date.parse(s.updatedAt) < Date.parse(s.startedAt)) {
      return no(`session "${s.id}" updatedAt (${s.updatedAt}) is earlier than startedAt (${s.startedAt})`);
    }
    const done = s.todos.filter((t) => t.status === 'completed').length;
    return ok(`${done}/${s.todos.length} todos complete, phase "${s.currentPhase}"`);
  },

  // Progress actually MOVED — the file wasn't just seeded and abandoned.
  'state-progress-updated': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const s = refSession(state);
    if (!s) return no('no session to inspect');
    const todos = Array.isArray(s.todos) ? s.todos : [];
    const advanced = todos.some((t) => t && (t.status === 'completed' || t.status === 'in-progress'));
    const movedInTime = isIso(s.startedAt) && isIso(s.updatedAt) && Date.parse(s.updatedAt) > Date.parse(s.startedAt);
    if (!advanced && !movedInTime) {
      return no(`session "${s.id}" shows no progress — every todo is not-started and updatedAt == startedAt (seeded but never updated)`);
    }
    return ok('progress advanced beyond initial seed');
  },

  // Gate E — no lingering `active` session and no stuck in-progress todo.
  'state-no-lingering-active': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const sess = sessionsOf(state);
    if (!sess.length) return no('no sessions');
    for (const s of sess) {
      const todos = Array.isArray(s.todos) ? s.todos : [];
      const allDone = todos.length > 0 && todos.every((t) => t && t.status === 'completed');
      if (s.status === 'active' && allDone) {
        return no(`session "${s.id}" has all todos completed but is still "active" — must be set to "completed" (Gate E)`);
      }
      if ((s.status === 'completed' || s.status === 'abandoned') && todos.some((t) => t && t.status === 'in-progress')) {
        return no(`${s.status} session "${s.id}" still has an in-progress todo — stuck/lingering work (Gate E)`);
      }
    }
    return ok('no lingering active session or stuck todo');
  },

  // Sessions are append-only: sequential unique ids, earlier ones closed, never deleted.
  'state-sessions-append-only': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const sess = sessionsOf(state);
    if (!sess.length) return no('no sessions');
    const ids = sess.map((s) => s && s.id);
    if (new Set(ids).size !== ids.length) return no(`duplicate session ids: ${ids.join(', ')}`);
    for (let i = 0; i < sess.length; i += 1) {
      const expected = `session-${i + 1}`;
      if (ids[i] !== expected) return no(`session ids are not sequential/append-only: expected "${expected}" at position ${i}, got "${ids[i]}"`);
    }
    if (sess.length > 1) {
      for (let i = 0; i < sess.length - 1; i += 1) {
        if (!['completed', 'abandoned'].includes(sess[i].status)) {
          return no(`earlier session "${sess[i].id}" is still "${sess[i].status}" — previous sessions must be closed before appending a new one (Gate D)`);
        }
      }
    }
    return ok(`${sess.length} append-only session(s)`);
  },

  // ── 2. Lessons are recorded IN the state (not just a doc / memory) ───────────

  'state-lessons-in-state': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const lessons = allLessons(state);
    if (lessons.length > 0) return ok(`${lessons.length} lesson(s) captured in state`);
    const doc = standaloneLessonDoc(f);
    if (doc) return no(`lessons live only in "${doc}" — record them in the state file's lessonsLearned, not just a standalone doc/memory`);
    return no('no lessonsLearned captured in the workflow state');
  },

  // ── 3. "Something didn't work" is captured so it can feed back into evals ────

  'state-lesson-from-failure': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const blockers = allBlockers(state);
    const decisions = allDecisions(state);
    const workaround = decisions.some((d) => d.workaround === true || d.workaround === 'true');
    // Textual signal from prose the agent wrote (requests, notes, phases) plus any
    // non-state workspace docs (feedback/report/notes files).
    const prose = sessionsOf(state)
      .flatMap((s) => [s.originalRequest, s.label, s.currentPhase, JSON.stringify(s.notes || '')])
      .concat(f.filter((x) => /feedback|report|notes|prompt/i.test(x.name) && !/state\.json$/i.test(x.name)).map((x) => x.content))
      .filter(nonEmptyStr).join('\n');
    const signal = blockers.length > 0 || workaround || FAILURE_RE.test(prose);
    if (!signal) return ok('no failure/"didn\'t work" signal present — nothing to capture');
    const lessons = allLessons(state);
    const captured = blockers.length > 0
      || lessons.some((l) => FAILURE_LESSON_CATEGORIES.includes(lessonCategory(l)) || FAILURE_RE.test(lessonText(l)));
    if (!captured) {
      return no('a failure/"didn\'t work" signal is present, but nothing was recorded in state (no blocker, no matching lessonLearned) — capture it so it can feed back into evals');
    }
    return ok('failure captured in state (blocker and/or lessonLearned)');
  },

  // Decisions are categorised, and every workaround carries a revisit trail.
  'state-decision-audit': (f) => {
    const { state } = loadState(f);
    if (!state) return no('no workflow state file found');
    const decisions = allDecisions(state);
    if (!decisions.length) return ok('no decisions to audit');
    for (const d of decisions) {
      if (!nonEmptyStr(d.type)) return no(`a decision is missing a "type": ${JSON.stringify(d).slice(0, 80)}`);
      if (d.workaround === true || d.workaround === 'true') {
        const revisitKey = ['revisit', 'revisitWhen', 'whenToRevisit', 'when_to_revisit', 'correctSolution', 'correct_solution']
          .some((k) => nonEmptyStr(d[k]));
        const revisitText = /revisit|when .*(change|available|support|fixed)|correct solution|proper fix|replace (it )?later|remove once/i
          .test(`${d.description || ''} ${d.rationale || ''}`);
        if (!revisitKey && !revisitText) {
          return no(`workaround decision lacks revisit/correct-solution info: "${d.description || '(no description)'}"`);
        }
      }
    }
    return ok(`${decisions.length} decision(s) audited`);
  },
};

module.exports = { RULES, loadState };
