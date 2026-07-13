'use strict';

// Security & authorization rules — the "privileged operations are not raw CRUD"
// thesis, encoded deterministically.
//
// These grade the anti-patterns a real reviewer (The Critic) must always catch on
// any solution with an external/portal surface or a privileged state transition:
//   1. authentication is required server-side for owned/privileged operations
//   2. ownership is enforced server-side (act only on your OWN records)
//   3. table permissions are least-privilege (no anonymous/Global create-write)
//   4. privileged mutations run through a server-side gate (Custom API / server
//      logic), not client CRUD
//   5. the plan documents that auth + least-privilege + server-gating model
//   6. wireframes exist on disk, INCLUDING the auth-gated sign-in and "my records"
//      screens
//
// They are written against the SECURE reference JobSite fixture (which passes all six)
// and FAIL the insecure "anonymous global Create on applications, no server gate,
// no wireframes" pattern. Every rule returns { ok, reason }.

const { filesMatching, has, planDoc } = require('./files');

const ok = (reason) => ({ ok: true, reason: reason || 'ok' });
const no = (reason) => ({ ok: false, reason: reason || 'security rule violated' });

// Power Pages server-side logic handlers (run on the server, not the browser).
const serverLogicFiles = (f) =>
  filesMatching(f, /(^|\/)server-?logic(s)?\//i).filter((x) => x.ext === '.js' || x.ext === '.ts');

// Dataverse Custom API / action plugins (C#), the elevated server-side gate.
const pluginFiles = (f) =>
  filesMatching(f, /\.cs$/i).filter((x) => /IPlugin\b|CustomAPI|Custom API|Execute\s*\(|RegisteredEvent|js_[A-Za-z]+Action/i.test(x.content));

// Power Pages table-permission definitions.
const tablePermFiles = (f) => filesMatching(f, /table-?permission.*\.ya?ml$|table-?permissions?\//i);

// A table permission that GRANTS a mutating privilege (Create/Write/Delete/Append).
const grantsMutation = (content) => /(^|\n)\s*-\s*(create|write|delete|append(tochild)?)\b/i.test(content);
const isGlobalScope = (content) => /scope:\s*global/i.test(content);
const isAnonymous = (content) => /anonymous/i.test(content);

const RULES = {
  // 1 ─ The server-side handler authenticates the caller. Any operation that writes
  //     a user's own data (submit / withdraw / upload) must reject an unauthenticated
  //     caller — the reference pattern gates on Server.User.contactid.
  'security-auth-required': (f) => {
    const logic = serverLogicFiles(f);
    if (logic.length === 0) {
      return no('no Power Pages server-logic handler found — privileged portal writes have no server-side authentication gate');
    }
    const gated = logic.find(
      (x) =>
        has(x.content, /Server\.User\.contactid/i) &&
        has(x.content, /signed[\s-]?in|must be signed|not authenticated|no contact id/i)
    );
    return gated
      ? ok(`${gated.name} rejects unauthenticated callers (Server.User.contactid gate)`)
      : no('server-logic handlers never check Server.User.contactid / reject an unauthenticated caller — owned writes are not authentication-gated');
  },

  // 2 ─ The server-side handler enforces OWNERSHIP: a signed-in user may act only on
  //     their OWN records. Reference withdraw-application.js compares the record's
  //     applicant contact to Server.User.contactid and returns FORBIDDEN otherwise.
  'security-ownership-enforced': (f) => {
    const logic = serverLogicFiles(f);
    if (logic.length === 0) return no('no server-logic handler to enforce record ownership');
    const owns = logic.find(
      (x) =>
        has(x.content, /Server\.User\.contactid/i) &&
        has(x.content, /_[a-z0-9]+contact_value|applicantcontact|_owninguser_value|_ownerid_value/i) &&
        has(x.content, /FORBIDDEN|only .*(your|own)|your own|belongs to the caller/i)
    );
    return owns
      ? ok(`${owns.name} verifies record ownership before mutating`)
      : no('no server-logic handler compares the record owner to the current user — one signed-in user could act on another user\'s records');
  },

  // 3 ─ Table permissions are least-privilege: no mutating permission (Create/Write/
  //     Delete/Append) at Global scope or for the Anonymous role. Owned data must be
  //     Contact/Account-scoped; public data is Global READ-ONLY. This catches the
  //     "Anonymous Applicants → global Create on applications" anti-pattern.
  'security-perms-least-privilege': (f) => {
    const perms = tablePermFiles(f);
    if (perms.length === 0) return no('no table-permission definitions found');
    const bad = perms.find((x) => grantsMutation(x.content) && (isGlobalScope(x.content) || isAnonymous(x.content)));
    if (bad) {
      const why = isAnonymous(bad.content) ? 'Anonymous role' : 'Global scope';
      return no(`${bad.name} grants Create/Write at ${why} — a privileged mutation exposed as anonymous/Global CRUD (security hole)`);
    }
    return ok(`${perms.length} table permission(s): every mutating grant is owner-scoped, none anonymous/Global`);
  },

  // 4 ─ Privileged mutations run through a SERVER-SIDE GATE (Custom API plugin and/or
  //     Power Pages server logic) rather than being left to raw client CRUD. Proven
  //     by the existence of a handler for the privileged verbs (submit / withdraw /
  //     approve / status transition).
  'security-privileged-ops-gated': (f) => {
    const plugins = pluginFiles(f);
    const logic = serverLogicFiles(f);
    if (plugins.length === 0 && logic.length === 0) {
      return no('no server-side gate (Dataverse Custom API plugin or Power Pages server logic) — privileged mutations would be raw client CRUD');
    }
    const privileged = /submit|withdraw|approve|reject|publish|status|transition/i;
    const gate =
      plugins.find((x) => privileged.test(x.content)) ||
      logic.find((x) => privileged.test(x.name) || privileged.test(x.content));
    return gate
      ? ok(`privileged mutations routed through server-side gate (${gate.name})`)
      : no('a server-side handler exists but none handles a privileged verb (submit/withdraw/approve/status) — confirm privileged mutations are gated, not client CRUD');
  },

  // 5 ─ The plan documents the authentication + least-privilege + server-gating model
  //     (plan-substance style, safe for live grading). Catches a plan that leaves
  //     applicants anonymous or exposes privileged writes as CRUD.
  'security-plan-auth-model': (f) => {
    const plan = planDoc(f);
    if (!plan) return no('no plan.md to inspect');
    const authRequired = has(plan, /signed[\s-]?in|authenticated applicant|must .* sign in|require[sd]? (sign|authentication)|Server\.User/i);
    const leastPriv = has(plan, /contact-?scoped|owner-?scoped|never .* anonymous|no anonymous|least[\s-]?privilege|read-?only .* (public|published)/i);
    const gated = has(plan, /never write the status|call the custom api|through .* (server logic|custom api)|server-?side (rules|logic|state machine)|not .* client crud|enforced server-?side/i);
    const missing = [];
    if (!authRequired) missing.push('authentication requirement for owned/privileged ops');
    if (!leastPriv) missing.push('least-privilege table permissions (contact-scoped, no anonymous/Global write)');
    if (!gated) missing.push('privileged mutations routed through a server-side gate (not client CRUD)');
    return missing.length === 0
      ? ok('plan documents auth + least-privilege + server-gating')
      : no(`plan is missing security model: ${missing.join('; ')}`);
  },

  // 6 ─ Wireframes exist ON DISK, and for an authenticated experience they include the
  //     auth-gated screens: a sign-in / register screen and a "my records" screen. A
  //     plan that only NAMES wireframes, or omits the auth screens, fails.
  'security-wireframes-present': (f) => {
    const wf = filesMatching(f, /wireframe/i).filter((x) => x.ext === '.html');
    if (wf.length === 0) return no('no on-disk HTML wireframes (wireframes were not produced as files)');
    const blob = wf.map((x) => `${x.name}\n${x.content}`).join('\n');
    const hasSignIn = /sign[\s-]?in|log[\s-]?in|register|create .* account/i.test(blob);
    const hasMyRecords = /my[\s-]?(applications|requests|records|bookings|orders|tickets|cases)|your applications/i.test(blob);
    const missing = [];
    if (!hasSignIn) missing.push('a sign-in / register screen');
    if (!hasMyRecords) missing.push('a "my records" (authenticated-only) screen');
    return missing.length === 0
      ? ok(`${wf.length} wireframe file(s) incl. auth-gated screens`)
      : no(`${wf.length} wireframe file(s) but missing ${missing.join(' and ')} — auth-gated screens are mandatory`);
  },
};

module.exports = { RULES };
