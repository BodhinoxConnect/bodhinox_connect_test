/* Customer tickets UI, shared by the admin module (/admin, section "Customer tickets") and the team
 * page (/support). Uses CSL (logic.js), CSQR (qr.js) and CSAPI (api.js), all inlined by the build.
 * Defines one global, CSUI: CSUI.create({ mode: 'admin'|'team', root, isActive, onBadges, onTitle }).
 * Customer content is only ever inserted as text (html`` escapes every value that is not raw()). */
var CSUI = (function () {
  'use strict';
  var L = CSL; var API = CSAPI;

  /* ---------- Safe HTML ---------- */
  function Raw(s) { this.s = s; }
  function raw(s) { return new Raw(String(s)); }
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function val(v) {
    if (v === null || v === undefined || v === false) return '';
    if (v instanceof Raw) return v.s;
    if (Array.isArray(v)) return v.map(val).join('');
    return esc(v);
  }
  function html(strings) { var out = strings[0]; for (var i = 1; i < arguments.length; i++) out += val(arguments[i]) + strings[i]; return raw(out); }
  function setHTML(el, r) { if (el) el.innerHTML = val(r); }
  function $(sel, rt) { return (rt || document).querySelector(sel); }
  function $all(sel, rt) { return Array.prototype.slice.call((rt || document).querySelectorAll(sel)); }
  function sel(v, cur) { return raw(String(v) === String(cur) ? ' selected' : ''); }
  function chk(on) { return raw(on ? ' checked' : ''); }

  var IC = {
    back: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'),
    close: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'),
    search: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>'),
    file: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4.5 4.5v12a.5.5 0 0 1-.5.5H7a.5.5 0 0 1-.5-.5v-16a.5.5 0 0 1 .5-.5z"/><path d="M13.5 3.5V8.5h5"/></svg>'),
    image: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4.5 3.5"/></svg>'),
    video: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="12" height="12" rx="2"/><path d="M15.5 10.5l5-3v9l-5-3"/></svg>'),
    download: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'),
    shield: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>'),
    link: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'),
    copy: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>'),
    ext: raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h5.5V10M19.5 4.5L11 13M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10"/></svg>')
  };

  /* ---------- Formatting ---------- */
  function toDate(iso) { if (!iso) return null; var d = new Date(iso); return isNaN(d.getTime()) ? null : d; }
  function fmtFull(iso) { var d = toDate(iso); return d ? d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''; }
  function relTime(iso) {
    var d = toDate(iso); if (!d) return '';
    var s = Math.round((Date.now() - d.getTime()) / 1000);
    if (s < 45) return 'Just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 172800) return 'Yesterday';
    if (s < 604800) return Math.floor(s / 86400) + ' days ago';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  }
  function timeTag(iso) { return iso ? html`<time datetime="${iso}" title="${fmtFull(iso)}">${relTime(iso)}</time>` : ''; }
  function initials(name) {
    var p = String(name || '?').trim().split(/\s+/).filter(Boolean);
    return ((p[0] || '?').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  }
  function statusPill(s) { return html`<span class="pill cs-st cs-st-${L.STATUS[s] ? s : 'closed'}">${L.STATUS[s] || s}</span>`; }
  function priPill(p) { return html`<span class="pill cs-pri cs-pri-${L.PRIORITY[p] ? p : 'normal'}">${L.PRIORITY[p] || p}</span>`; }
  function slaChip(t) { var c = L.slaChip(t, Date.now()); return c.text ? html`<span class="cs-sla cs-sla-${c.tone}" title="${t.sla && t.sla.dueAt ? 'Due ' + fmtFull(t.sla.dueAt) : ''}">${c.text}</span>` : html`<span class="faint">–</span>`; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

  /* ---------- Quality Hub test case (chip and side card; no state, so tests render them) ---------- */
  // "Test case CON-PPL-01": opens that test in the Quality Hub guide in a new tab.
  function testCaseChip(id) {
    return html`<a class="chip cs-tc-chip" href="${L.testCaseHref(id)}" target="_blank" rel="noopener" data-test-case="${id}" title="Open this test case in the Quality Hub">Test case ${id}</a>`;
  }
  // The side card for the ticket's test case (or the first one on a note).
  function testCaseCard(d) {
    var id = L.testCaseIdOf(d.ticket.testId);
    if (!id) { var n = L.notesOf(d.messages).filter(function (x) { return x.a.testCase; })[0]; id = n ? n.a.testCase : ''; }
    if (!id) return '';
    var tc = L.testCaseOf(d, id);
    if (tc.unknown) return html`<section class="card cs-side-card cs-tc-card"><h2>Test case</h2><p class="small"><code class="cs-chip">${id}</code> is not in the Quality Hub.</p></section>`;
    var exp = Array.isArray(tc.expected) ? tc.expected : [];
    return html`<section class="card cs-side-card cs-tc-card"><h2>Test case</h2>
      <p class="cs-tc-title"><code class="cs-chip">${tc.id}</code> ${tc.title}</p>
      <p class="muted small">${[tc.moduleTitle, tc.areaTitle].filter(Boolean).join(' › ')}</p>
      ${tc.goal ? html`<p class="small">${tc.goal}</p>` : ''}
      ${exp.length ? html`<h3 class="group-title">Expected</h3><ul class="cs-tc-exp">${exp.map(function (e) { return html`<li>${e}</li>`; })}</ul>` : ''}
      <a class="btn sm plain" href="${L.testCaseHref(tc.id)}" target="_blank" rel="noopener">${IC.ext}Open test case</a></section>`;
  }
  /* ---------- Retest (stateless, so tests render them) ---------- */
  // "sent 2 h ago": relative time inside a sentence.
  function timeIn(iso) { var d = toDate(iso); if (!d) return ''; var r = relTime(iso); return html`<time datetime="${iso}" title="${fmtFull(iso)}">${/^(Just now|Yesterday)$/.test(r) ? r.toLowerCase() : r}</time>`; }
  function personNameOf(p) { return p && p.name ? p.name : 'a former member'; }
  // The banner under the ticket header: who retests it and since when, or the result with its note.
  // Retest notes are staff-only; this page is staff-only.
  function retestBanner(t) {
    var b = L.retestBanner(t); if (!b) return '';
    var tone = b.tone === 'fail' ? 'warn' : b.tone === 'pass' ? 'pass' : 'info';
    var when = b.at ? html` · ${b.tone === 'wait' ? 'sent ' : ''}${timeIn(b.at)}${b.by ? ' by ' + b.by : ''}` : '';
    return html`<div class="cs-banner cs-rt-banner ${raw(tone)}" role="status"><div class="cs-rt-text"><span><b>${b.title}</b>${when}</span>
      ${b.note ? html`<span class="cs-rt-note">${b.tone === 'wait' ? 'Note for the tester: ' : ''}${b.note}</span>` : ''}</div></div>`;
  }
  // The retester's controls in place of the composer. rt = { mode: ''|'pass'|'fail', text, busy }.
  function retestPanel(t, rt) {
    rt = rt || {}; var busy = raw(rt.busy ? ' disabled' : '');
    var text = typeof rt.text === 'string' ? rt.text : '';
    if (rt.mode === 'pass') {
      return html`<form class="card cs-compose cs-rt-panel" data-cs-form="retest-result" data-v="pass" novalidate>
        <h2 class="cs-rt-h">Retest passed</h2><p class="muted small">Your reply goes to the customer and the ticket becomes Solved.</p>
        <label class="field-label" for="cs-rt-text">Reply to the customer</label>
        <textarea id="cs-rt-text" maxlength="4000" rows="4" required>${text}</textarea>
        <div class="cs-compose-foot"><span class="hint" id="cs-rt-count">${text.length} / 4000</span><button type="button" class="btn" data-cs="rt-back">Back</button><button type="submit" class="btn primary"${busy}>Send and solve</button></div></form>`;
    }
    if (rt.mode === 'fail') {
      return html`<form class="card cs-compose cs-rt-panel" data-cs-form="retest-result" data-v="fail" novalidate>
        <h2 class="cs-rt-h">Still broken</h2><p class="muted small">The ticket goes back to ${personNameOf(t.assignee)} to fix again. The customer sees no change.</p>
        <label class="field-label" for="cs-rt-text">What is still broken <span class="req">Required · team only, never sent to the customer</span></label>
        <textarea id="cs-rt-text" maxlength="2000" rows="4" required placeholder="What you did and what happened">${text}</textarea>
        <div class="cs-compose-foot"><span class="hint" id="cs-rt-count">${text.length} / 2000</span><button type="button" class="btn" data-cs="rt-back">Back</button><button type="submit" class="btn primary"${busy}>Send back</button></div></form>`;
    }
    var by = t.retest && t.retest.assignedBy ? personNameOf(t.retest.assignedBy) : 'The team';
    return html`<section class="card cs-compose cs-rt-panel" aria-labelledby="cs-rt-h"><h2 class="cs-rt-h" id="cs-rt-h">Retest this fix</h2>
      <p class="muted small">${by} marked this fixed. Try it in the app the way the customer did, then record what you found.</p>
      <div class="cs-row"><button type="button" class="btn primary" data-cs="rt-pass">Passed</button><button type="button" class="btn" data-cs="rt-fail">Still broken</button></div></section>`;
  }

  function create(opts) {
    var mode = opts.mode === 'admin' ? 'admin' : 'team';
    var root = opts.root;
    var isActive = opts.isActive || function () { return true; };
    var S = {
      gate: 'loading', me: null, mfa: null, member: null, started: false,
      route: { page: 'list' }, shown: '',
      list: { view: L.defaultView(mode), member: '', status: '', priority: '', queue: '', assignee: '', workspace: '', tag: '', from: '', to: '', q: '', items: null, total: 0, nextCursor: null, error: null, seq: 0, loadingMore: false, selected: {} },
      workspaces: {}, tagsSeen: {},
      stats: null, statsError: null, health: null, healthError: null,
      agents: null, agentsAt: 0, queues: null, macros: null, sla: null,
      ticket: null, tk: { key: '', data: null, error: null, banner: null, composer: { tab: 'reply', text: '', status: '' }, rt: { mode: '', text: '' }, busy: false, macroActions: null, showViews: false, stale: null },
      badges: null, seenAt: { mine: 0, unassigned: 0, retest: 0 }, enrol: null, recovery: null, useRecovery: false, busy: false,
      dlg: null, lastSync: 0
    };
    var dlg = document.createElement('dialog'); dlg.className = 'cs-dlg'; dlg.setAttribute('aria-labelledby', 'cs-dlg-h');
    var lb = document.createElement('dialog'); lb.className = 'cs-lb'; lb.setAttribute('aria-label', 'Screenshot');
    var toastEl = document.createElement('div'); toastEl.className = 'cs-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); toastEl.hidden = true;
    document.body.appendChild(dlg); document.body.appendChild(lb); document.body.appendChild(toastEl);
    var toastTimer = null;
    function toast(msg, isError) {
      var host = dlg.open ? dlg : (lb.open ? lb : document.body);
      if (toastEl.parentNode !== host) host.appendChild(toastEl);
      toastEl.textContent = msg; toastEl.className = 'cs-toast' + (isError ? ' error' : ''); toastEl.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, isError ? 6000 : 3200);
    }

    /* ---------- Gate: membership and MFA ---------- */
    function init() {
      if (S.initP) return S.initP;
      S.initP = API.me().then(function (d) {
        S.member = true; S.me = d.agent; S.mfa = d.mfa;
        S.gate = !d.mfa.enrolled ? 'enrol' : (!d.mfa.fresh ? 'verify' : 'ready');
        return true;
      }, function (e) {
        if (e.status === 404) { S.member = false; S.gate = 'none'; return false; }
        S.gate = 'error'; S.gateError = e.message; S.initP = null; return null;
      });
      return S.initP;
    }
    // An API answer of 403 mfa_required mid-session (12 h passed): ask for a code again.
    function handleErr(e, quiet) {
      if (e && e.code === 'mfa_required') { S.gate = e.extra && e.extra.enrolled === false ? 'enrol' : 'verify'; if (dlg.open) dlg.close(); render(); return true; }
      if (e && e.status === 404 && S.member && e.message === 'Not found.') { S.member = false; S.gate = 'none'; render(); return true; }
      if (!quiet && e && e.status !== 401) toast(e.message, true);
      return false;
    }

    function wire() {
      if (S.started) return;
      S.started = true;
      root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('input', onInput); root.addEventListener('keydown', onKey);
      root.addEventListener('submit', onSubmit);
      dlg.addEventListener('click', onClick); dlg.addEventListener('change', onChange); dlg.addEventListener('submit', onSubmit); dlg.addEventListener('input', onInput);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('[data-cs="lb-close"]')) lb.close(); });
      lb.addEventListener('close', function () { setHTML(lb, ''); });
      if (mode === 'team') window.addEventListener('popstate', function () { route(); });
      setInterval(tick, 15000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - S.lastSync > 5000) tick(); });
    }
    // Starts the badge polling without showing anything (the admin page's sidebar badge).
    function start() {
      wire();
      var p = S.member === null ? init() : Promise.resolve(S.member);
      return p.then(function (m) { if (m) pollBadges(); return m; });
    }
    // Shows the page for the current address (admin: #cs..., team: /support...).
    function show() {
      wire();
      if (S.member === null) { render(); return init().then(function () { route(); pollBadges(); }); }
      route();
      return Promise.resolve();
    }
    function route() {
      S.route = L.routeOf(mode, location.pathname, location.hash);
      render();
    }
    function navTo(href) {
      if (mode === 'admin') { location.hash = href.replace(/^#/, ''); return; }
      history.pushState(null, '', href); route();
    }
    function listHref() { return mode === 'admin' ? '#cs' : '/support'; }
    function ticketHref(key) { return mode === 'admin' ? '#cs/' + key : '/support/tickets/' + key; }
    function pageHref(p) { return mode === 'admin' ? '#cs/' + p : '/support#' + p; }

    function render() {
      if (!root) return;
      if (S.gate === 'loading') { setHTML(root, html`<div class="cs card empty" role="status">Loading customer tickets…</div>`); S.shown = ''; return; }
      if (S.gate === 'none') { setHTML(root, html`<div class="cs card empty">Customer tickets are only for the support team. Ask a support admin to add you.</div>`); S.shown = ''; return; }
      if (S.gate === 'error') { setHTML(root, html`<div class="cs card error-box" role="alert"><p>${S.gateError || 'Could not load.'}</p><button type="button" class="btn sm" data-cs="reinit">Try again</button></div>`); S.shown = ''; return; }
      if (S.gate === 'enrol') { renderEnrol(); return; }
      if (S.gate === 'verify') { renderVerify(); return; }
      var r = S.route;
      if (r.page === 'ticket') return showTicket(r.key);
      if (r.page === 'team' && mode === 'admin' && S.me.role === 'admin') return showTeam();
      if (r.page === 'settings' && L.isLead(S.me.role)) return showSettings();
      if (r.page === 'link' && mode === 'admin' && S.me.role === 'admin') return showLink();
      return showList();
    }

    /* ---------- MFA ---------- */
    function mfaCard(inner) { S.shown = 'mfa'; setHTML(root, html`<div class="cs cs-mfa"><div class="card cs-mfa-card">${inner}</div></div>`); }
    function renderEnrol() {
      if (S.recovery) {
        mfaCard(html`<div class="cs-mfa-icon">${IC.shield}</div><h1 tabindex="-1">Save your recovery codes</h1>
          <p class="muted">If you lose your phone, each code signs you in once. They are shown only now.</p>
          <ol class="cs-codes" aria-label="Recovery codes">${S.recovery.map(function (c) { return html`<li><code>${c}</code></li>`; })}</ol>
          <div class="cs-row"><button type="button" class="btn sm" data-cs="codes-copy">Copy</button><button type="button" class="btn sm" data-cs="codes-dl">${IC.download}Download .txt</button></div>
          <label class="check"><input type="checkbox" id="cs-codes-ok"> I saved these codes somewhere safe</label>
          <button type="button" class="btn primary" data-cs="codes-done" id="cs-codes-done" disabled>Continue to customer tickets</button>`);
        return;
      }
      if (!S.enrol) {
        mfaCard(html`<div class="cs-mfa-icon">${IC.shield}</div><h1 tabindex="-1">Set up two-step sign-in</h1>
          <p class="muted">Customer tickets hold customer data, so the support team confirms each sign-in with an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.</p>
          <button type="button" class="btn primary" data-cs="enrol-start"${raw(S.busy ? ' disabled' : '')}>Start set-up</button>`);
        return;
      }
      mfaCard(html`<h1 tabindex="-1">Scan this code</h1>
        <p class="muted">Open your authenticator app, add an account and scan the code.</p>
        <div class="cs-qr-wrap">${raw(qrSvg(S.enrol.otpauthUrl))}</div>
        <details class="cs-key"><summary>Can't scan it? Enter a key instead</summary>
          <p class="small muted">Account: Bodhinox Support · Time-based · 6 digits</p>
          <div class="cs-row"><code class="cs-secret" id="cs-secret">${L.groupKey(S.enrol.secret)}</code><button type="button" class="btn sm" data-cs="key-copy">Copy key</button></div>
        </details>
        <form data-cs-form="enrol-confirm" class="cs-mfa-form" novalidate>
          <label class="field-label" for="cs-code">Then enter the 6-digit code it shows</label>
          <input type="text" id="cs-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" pattern="[0-9 ]*" required>
          <div class="inline-error" id="cs-mfa-err" hidden></div>
          <button type="submit" class="btn primary"${raw(S.busy ? ' disabled' : '')}>Verify and turn on</button>
        </form>`);
      focusSoon('#cs-code');
    }
    function qrSvg(url) { try { return CSQR.svg(url, 'QR code for your authenticator app'); } catch (e) { return '<p class="inline-error">The QR code could not be drawn. Enter the key below instead.</p>'; } }
    function renderVerify() {
      var rec = S.useRecovery;
      mfaCard(html`<div class="cs-mfa-icon">${IC.shield}</div><h1 tabindex="-1">Confirm it's you</h1>
        <p class="muted">${rec ? 'Enter one of your recovery codes. Each code works once.' : S.me && S.me.tester ? 'Enter the 6-digit code from your authenticator app. You will not be asked again in this browser until you sign out, or for 24 hours.' : 'Enter the 6-digit code from your authenticator app. You will be asked again after 12 hours.'}</p>
        <form data-cs-form="verify" class="cs-mfa-form" novalidate>
          <label class="field-label" for="cs-code">${rec ? 'Recovery code' : 'Code'}</label>
          <input type="text" id="cs-code" ${raw(rec ? 'autocomplete="off" maxlength="40"' : 'inputmode="numeric" autocomplete="one-time-code" maxlength="7"')} required>
          <div class="inline-error" id="cs-mfa-err" hidden></div>
          <button type="submit" class="btn primary"${raw(S.busy ? ' disabled' : '')}>Continue</button>
        </form>
        <button type="button" class="btn plain sm" data-cs="toggle-recovery">${rec ? 'Use the authenticator app instead' : 'Lost your phone? Use a recovery code'}</button>`);
      focusSoon('#cs-code');
    }
    function mfaError(msg) { var el = $('#cs-mfa-err', root); if (el) { el.textContent = msg; el.hidden = !msg; } }
    function focusSoon(q) { setTimeout(function () { var el = $(q, root); if (el) el.focus(); }, 0); }
    function enrolStart() {
      S.busy = true; render();
      API.mfaEnroll().then(function (d) { S.busy = false; S.enrol = d; render(); }, function (e) {
        S.busy = false;
        if (e.code === 'mfa_enrolled') { S.gate = 'verify'; render(); return; }
        render(); toast(e.message, true);
      });
    }
    function enrolConfirm() {
      var code = ($('#cs-code', root).value || '').replace(/\s+/g, '');
      if (!L.codeOk(code)) { mfaError('Enter the 6 digits from the app.'); return; }
      S.busy = true; mfaError('');
      API.mfaConfirm(code).then(function (d) { S.busy = false; S.enrol = null; S.recovery = d.recoveryCodes || []; render(); }, function (e) {
        S.busy = false; mfaError(e.message); var b = $('.cs-mfa-form [type=submit]', root); if (b) b.disabled = false;
      });
    }
    function verify() {
      var v = ($('#cs-code', root).value || '').trim();
      var p;
      if (S.useRecovery) { if (!v) { mfaError('Enter a recovery code.'); return; } p = API.mfaRecover(v); }
      else { v = v.replace(/\s+/g, ''); if (!L.codeOk(v)) { mfaError('Enter the 6 digits from the app.'); return; } p = API.mfaVerify(v); }
      S.busy = true; mfaError('');
      var b = $('.cs-mfa-form [type=submit]', root); if (b) b.disabled = true;
      p.then(function (d) {
        S.busy = false; S.useRecovery = false; S.gate = 'ready'; S.mfa.fresh = true;
        if (d && typeof d.recoveryLeft === 'number' && d.recoveryLeft <= 3) toast(plural(d.recoveryLeft, 'recovery code') + ' left. Make new ones from the menu.', d.recoveryLeft === 0);
        render(); pollBadges();
      }, function (e) { S.busy = false; if (b) b.disabled = false; mfaError(e.message); });
    }
    function downloadText(name, text) {
      var url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    // Copy: the selection copy runs inside the click, so it works where the Clipboard API is refused
    // (embedded browsers, clipboard-write denied). Then the Clipboard API; then a box with the text
    // selected for Ctrl+C.
    function copyBySelection(text) {
      var host = dlg.open ? dlg : (lb.open ? lb : document.body);
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
      host.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove(); return ok;
    }
    function copyBox(text) {
      openDlg({ kind: 'copy' }, html`<form method="dialog" class="cs-dlg-form"><div class="cs-dlg-bar"><h2 id="cs-dlg-h">Copy this text</h2><button type="button" class="icon-btn" data-cs="dlg-close" aria-label="Close">${IC.close}</button></div>
        <div class="cs-dlg-body"><p class="muted small">This browser blocked copying. The text is selected: press Ctrl+C (⌘C on a Mac).</p><textarea readonly class="cs-copy-box" rows="12">${text}</textarea></div>
        <div class="cs-dlg-foot"><button type="button" class="btn primary" data-cs="dlg-close">Done</button></div></form>`);
      var ta = $('textarea', dlg); if (ta) { ta.focus(); ta.select(); }
    }
    function copy(text, okMsg) {
      if (copyBySelection(text)) { toast(okMsg || 'Copied.'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg || 'Copied.'); }, function () { copyBox(text); });
      else copyBox(text);
    }

    /* ---------- Page frame ---------- */
    function tabsNav(active) {
      var tabs = [['list', 'Tickets', listHref()]];
      if (L.isLead(S.me.role)) tabs.push(['settings', 'Macros & SLA', pageHref('settings')]);
      if (mode === 'admin' && S.me.role === 'admin') { tabs.push(['team', 'Support team', pageHref('team')]); tabs.push(['link', 'Link health', pageHref('link')]); }
      if (tabs.length < 2) return '';
      return html`<nav class="cs-tabs" aria-label="Customer tickets pages">${tabs.map(function (t) {
        return html`<a href="${t[2]}" data-cs-nav${raw(t[0] === active ? ' aria-current="page"' : '')}>${t[1]}</a>`;
      })}</nav>`;
    }
    function head(sub, active) {
      var away = S.me.away;
      return html`<div class="page-head cs-head"><div><h1 tabindex="-1">Customer tickets</h1><p>${sub}</p></div>
        <div class="actions"><label class="cs-away" title="Away members are skipped when tickets are shared out"><input type="checkbox" data-cs="away"${chk(away)}><span>${away ? 'Away' : 'Available'}</span></label>
        <span class="cs-me"><span class="avatar">${initials(S.me.displayName)}</span><span>${S.me.displayName}<small>${L.ROLE[S.me.role] || S.me.role}</small></span></span></div></div>
        ${tabsNav(active)}`;
    }

    /* ---------- List ---------- */
    function showList() {
      if (S.shown !== 'list') {
        S.shown = 'list';
        var LS = S.list; var lead = L.isLead(S.me.role);
        var views = L.viewsFor(mode, S.me.role);
        if (!views.some(function (v) { return v[0] === LS.view; })) LS.view = views[0][0];
        var sub = mode === 'admin' ? 'Tickets raised from Khaga Support in Bodhinox Connect. Assign them, watch the SLA and keep the load even.' : 'Your customer tickets from Khaga Support. Internal testing tickets stay on the testing pages.';
        setHTML(root, html`<div class="cs">${head(sub, 'list')}
          ${mode === 'admin' && lead ? html`<div data-r="stats" class="cs-stats"></div>` : ''}
          <div class="filters cs-views-wrap"><div class="seg" role="radiogroup" aria-label="Views" id="cs-views">${viewsSeg()}</div>
            <div id="cs-member-wrap"${raw(memberFilterOn(LS.view) ? '' : ' hidden')}><label class="sr-only" for="cs-member">Member</label><select id="cs-member" data-cs-f="member"></select></div></div>
          <div class="filters cs-filters">
            <div class="search"><label class="sr-only" for="cs-q">Search</label>${IC.search}<input type="search" id="cs-q" data-cs-f="q" placeholder="CS number, requester email or words" autocomplete="off" value="${LS.q}"></div>
            <div><label class="sr-only" for="cs-f-status">Status</label><select id="cs-f-status" data-cs-f="status"><option value="">Any status</option>${L.STATUS_ORDER.map(function (s) { return html`<option value="${s}"${sel(s, LS.status)}>${L.STATUS[s]}</option>`; })}</select></div>
            <div><label class="sr-only" for="cs-f-priority">Priority</label><select id="cs-f-priority" data-cs-f="priority"><option value="">Any priority</option>${L.PRIORITY_ORDER.map(function (p) { return html`<option value="${p}"${sel(p, LS.priority)}>${L.PRIORITY[p]}</option>`; })}</select></div>
            ${lead ? html`<div><label class="sr-only" for="cs-f-queue">Queue</label><select id="cs-f-queue" data-cs-f="queue"><option value="">Any queue</option></select></div>
            <div><label class="sr-only" for="cs-f-assignee">Assignee</label><select id="cs-f-assignee" data-cs-f="assignee"><option value="">Anyone</option></select></div>
            <div><label class="sr-only" for="cs-f-workspace">Workspace</label><select id="cs-f-workspace" data-cs-f="workspace"><option value="">Any workspace</option></select></div>` : ''}
            <div><label class="sr-only" for="cs-f-tag">Tag</label><input type="text" id="cs-f-tag" data-cs-f="tag" placeholder="Tag" list="cs-tag-list" autocomplete="off" value="${LS.tag}"></div>
            ${lead ? html`<div class="cs-dates"><label><span class="sr-only">Created from</span><input type="date" id="cs-f-from" data-cs-f="from" value="${LS.from}" aria-label="Created from"></label><span class="faint">to</span><label><span class="sr-only">Created to</span><input type="date" id="cs-f-to" data-cs-f="to" value="${LS.to}" aria-label="Created to"></label></div>` : ''}
          </div>
          <datalist id="cs-tag-list"></datalist>
          <div data-r="bulk"></div>
          <div data-r="table"></div></div>`);
        fillFilterSelects();
        loadMeta();
      }
      if (S.stats || S.statsError) renderStats();
      loadList(false);
      if (mode === 'admin' && L.isLead(S.me.role)) loadStats();
      markSeen();
      title();
    }
    // The member select: the By member view, and a lead's Retest view (all, or one member's retests).
    function memberFilterOn(view) { return view === 'by_member' || (view === 'retest' && L.isLead(S.me.role)); }
    function viewsSeg() {
      var b = S.badges || {};
      return L.viewsFor(mode, S.me.role).map(function (v) {
        var extra = '';
        if (v[0] === 'mine' && b.assignedToYouNew) extra = html`<em class="cs-new" aria-label="${b.assignedToYouNew} newly assigned to you">${b.assignedToYouNew} new</em>`;
        else if (v[0] === 'unassigned' && b.unassigned) extra = html`<b>${b.unassigned}</b>`;
        else if (v[0] === 'mine' && b.mine) extra = html`<b>${b.mine}</b>`;
        else if (v[0] === 'retest' && b.retestNew) extra = html`<em class="cs-new" aria-label="${b.retestNew} newly sent to you for retest">${b.retestNew} new</em>`;
        else if (v[0] === 'retest' && b.retest) extra = html`<b aria-label="${b.retest} waiting for your retest">${b.retest}</b>`;
        return html`<label><input type="radio" name="cs-view" value="${v[0]}"${chk(S.list.view === v[0])}><span>${v[1]}${extra}</span></label>`;
      });
    }
    function fillFilterSelects() {
      var LS = S.list;
      var q = $('#cs-f-queue', root);
      if (q && S.queues && document.activeElement !== q) setHTML(q, html`<option value="">Any queue</option>${S.queues.map(function (x) { return html`<option value="${x.id}"${sel(x.id, LS.queue)}>${x.name}</option>`; })}`);
      var ag = (S.agents || []);
      var a = $('#cs-f-assignee', root);
      if (a && document.activeElement !== a) setHTML(a, html`<option value="">Anyone</option><option value="none"${sel('none', LS.assignee)}>Unassigned</option>${ag.map(function (x) { return html`<option value="${x.userId}"${sel(x.userId, LS.assignee)}>${x.displayName}</option>`; })}`);
      var m = $('#cs-member', root);
      if (m && document.activeElement !== m) setHTML(m, html`<option value="">${LS.view === 'retest' ? 'Everyone' : 'Choose a member'}</option>${ag.map(function (x) { return html`<option value="${x.userId}"${sel(x.userId, LS.member)}>${x.displayName}${x.away ? ' (away)' : ''}</option>`; })}`);
      var w = $('#cs-f-workspace', root);
      if (w && document.activeElement !== w) {
        var ids = Object.keys(S.workspaces).sort(function (x, y) { return String(S.workspaces[x]).localeCompare(String(S.workspaces[y])); });
        setHTML(w, html`<option value="">Any workspace</option>${ids.map(function (id) { return html`<option value="${id}"${sel(id, LS.workspace)}>${S.workspaces[id] || 'Removed workspace'}</option>`; })}`);
      }
      var dl = $('#cs-tag-list', root);
      if (dl) setHTML(dl, Object.keys(S.tagsSeen).sort().map(function (t) { return html`<option value="${t}">`; }));
    }
    function loadMeta() {
      var ps = [];
      if (!S.queues) ps.push(API.queues().then(function (d) { S.queues = d.queues || []; }));
      ps.push(loadAgents());
      return Promise.all(ps).then(fillFilterSelects, function (e) { handleErr(e, true); });
    }
    function loadAgents(force) {
      if (!force && S.agents && Date.now() - S.agentsAt < 15000) return Promise.resolve(S.agents);
      return API.agents().then(function (d) { S.agents = d.agents || []; S.agentsAt = Date.now(); return S.agents; });
    }
    function remember(items) {
      items.forEach(function (t) {
        if (t.workspace && t.workspace.accountId) S.workspaces[t.workspace.accountId] = t.workspace.name || S.workspaces[t.workspace.accountId] || '';
        (t.tags || []).forEach(function (g) { S.tagsSeen[g] = true; });
      });
    }
    function loadList(more, silent) {
      var LS = S.list;
      if (!L.listReady(LS)) { LS.items = []; LS.total = 0; LS.nextCursor = null; renderTable(); return Promise.resolve(); }
      var seq = ++LS.seq;
      if (!more && !silent && !LS.items) setHTML($('[data-r="table"]', root), html`<div class="card"><div class="cs-sk"></div><div class="cs-sk"></div><div class="cs-sk"></div></div>`);
      var q = {}; Object.keys(LS).forEach(function (k) { q[k] = LS[k]; }); q.cursor = more ? LS.nextCursor : null;
      if (more) { LS.loadingMore = true; renderTable(); }
      return API.tickets(L.listQuery(q)).then(function (d) {
        if (seq !== LS.seq) return;
        var items = d.tickets || [];
        remember(items);
        LS.items = more ? (LS.items || []).concat(items) : items; LS.total = d.total || 0; LS.nextCursor = d.nextCursor; LS.error = null; LS.loadingMore = false;
        var keys = {}; LS.items.forEach(function (t) { keys[t.key] = t; });
        Object.keys(LS.selected).forEach(function (k) { if (!keys[k]) delete LS.selected[k]; else LS.selected[k] = keys[k].version; });
        renderTable(); renderBulk(); fillFilterSelects(); S.lastSync = Date.now();
      }, function (e) {
        if (seq !== LS.seq) return;
        LS.loadingMore = false;
        if (handleErr(e, true)) return;
        if (silent && LS.items) return;
        LS.error = e.message; renderTable();
      });
    }
    function keepFocus(region, fn) {
      var a = document.activeElement; var key = null;
      if (a && region && region.contains(a)) key = { cs: a.getAttribute('data-cs'), k: a.getAttribute('data-key'), id: a.id };
      fn();
      if (!key) return;
      var el = key.id ? document.getElementById(key.id) : $('[data-cs="' + key.cs + '"]' + (key.k ? '[data-key="' + key.k + '"]' : ''), region);
      if (el) el.focus();
    }
    function renderTable() {
      var r = $('[data-r="table"]', root); if (!r) return;
      var LS = S.list; var lead = L.isLead(S.me.role); var bulk = mode === 'admin' && lead;
      if (LS.error) { setHTML(r, html`<div class="card error-box" role="alert"><p>${LS.error}</p><button type="button" class="btn sm" data-cs="reload-list">Try again</button></div>`); return; }
      if (!LS.items) return;
      if (LS.view === 'by_member' && !LS.member) { setHTML(r, html`<div class="card empty">Choose a member to see their open tickets.</div>`); return; }
      if (!LS.items.length) {
        var empty = { mine: 'No open tickets are assigned to you.', unassigned: mode === 'admin' ? 'Every ticket has an owner.' : 'Nothing is waiting in your queues.', breaching: 'No ticket is past its SLA.', solved_by_me: 'You have not solved a ticket yet.',
          retest: lead ? 'No ticket is waiting for a retest.' : 'Nothing is waiting for your retest.' };
        setHTML(r, html`<div class="card empty">${empty[LS.view] || 'No tickets match.'}</div>`); return;
      }
      var all = LS.items.every(function (t) { return LS.selected[t.key] !== undefined; });
      var seenMine = S.seenAt.mine;
      keepFocus(r, function () {
        setHTML(r, html`<p class="count-line">${plural(LS.total, 'ticket')}</p><div class="card cs-table-card"><table class="cs-table"><thead><tr>
          ${bulk ? html`<th class="cs-cb"><input type="checkbox" data-cs="sel-all" aria-label="Select all shown"${chk(all)}></th>` : ''}
          <th>Ticket</th><th>Workspace</th><th>Requester</th><th>Priority</th><th>Status</th><th>Assignee</th><th>SLA</th><th>Updated</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
          ${LS.items.map(function (t) {
            var fresh = t.assignee && t.assignee.id === S.me.userId && t.assignedAt && Date.parse(t.assignedAt) > seenMine && t.status !== 'solved' && t.status !== 'closed';
            var act = '';
            if (!t.assignee && t.status !== 'closed') {
              if (lead) act = html`<button type="button" class="btn sm" data-cs="assign" data-key="${t.key}">Assign</button>`;
              else act = html`<button type="button" class="btn sm" data-cs="take" data-key="${t.key}">Take</button>`;
            } else if (lead && t.status !== 'closed' && t.status !== 'solved') act = html`<button type="button" class="btn sm plain" data-cs="reassign" data-key="${t.key}">Reassign</button>`;
            return html`<tr class="${raw(fresh ? 'cs-fresh' : '')}">
              ${bulk ? html`<td class="cs-cb"><input type="checkbox" data-cs="sel" data-key="${t.key}" aria-label="Select ${t.key}"${chk(LS.selected[t.key] !== undefined)}></td>` : ''}
              <td class="cs-subj"><a href="${ticketHref(t.key)}" data-cs-nav class="linkish"><span class="t-key">${t.key}</span> ${t.subject || '(no subject)'}</a>${fresh ? html` <span class="pill cs-assigned-you">Assigned to you</span>` : ''}${t.redacted ? html` <span class="pill">Removed</span>` : ''}${L.retestChip(t) ? html` <span class="pill cs-rt-chip${raw(t.retest.state === 'failed' ? ' failed' : '')}">${L.retestChip(t)}</span>` : ''}</td>
              <td>${t.workspace && t.workspace.name ? t.workspace.name : html`<span class="faint">–</span>`}${t.workspace && t.workspace.plan ? html`<small class="cs-sub">${t.workspace.plan}</small>` : ''}</td>
              <td>${t.requester ? t.requester.name || t.requester.email : html`<span class="faint">–</span>`}${t.requester && t.requester.email && t.requester.name ? html`<small class="cs-sub">${t.requester.email}</small>` : ''}</td>
              <td>${priPill(t.priority)}</td><td>${statusPill(t.status)}</td>
              <td>${t.assignee ? (t.assignee.name || 'Former member') : html`<span class="faint">Unassigned</span>`}</td>
              <td>${slaChip(t)}</td><td class="cs-when">${timeTag(t.updatedAt)}</td><td class="cs-act">${act}</td></tr>`;
          })}</tbody></table></div>
          ${LS.nextCursor ? html`<div class="load-more"><button type="button" class="btn" data-cs="more"${raw(LS.loadingMore ? ' disabled' : '')}>${LS.loadingMore ? 'Loading…' : 'Show more'}</button></div>` : ''}`);
      });
    }
    function renderBulk() {
      var r = $('[data-r="bulk"]', root); if (!r) return;
      var keys = Object.keys(S.list.selected);
      if (!keys.length || mode !== 'admin') { setHTML(r, ''); return; }
      var rows = L.pickerRows(S.agents || []);
      setHTML(r, html`<div class="card cs-bulk" role="region" aria-label="Bulk actions"><b>${plural(keys.length, 'ticket')} selected</b>
        <label for="cs-bulk-to">Assign to</label><select id="cs-bulk-to"><option value="">Choose a member</option>${rows.map(function (a) { return html`<option value="${a.id}">${a.name} · ${a.meta}</option>`; })}</select>
        <button type="button" class="btn sm primary" data-cs="bulk-assign">Assign</button><button type="button" class="btn sm plain" data-cs="bulk-clear">Clear</button></div>`);
    }

    /* ---------- Stats ---------- */
    function loadStats() {
      var ps = [API.stats().then(function (d) { S.stats = d; S.statsError = null; }, function (e) { if (!handleErr(e, true)) S.statsError = e.message; })];
      if (S.me.role === 'admin') ps.push(API.linkHealth().then(function (d) { S.health = d; S.healthError = null; }, function (e) { S.healthError = e.message; }));
      return Promise.all(ps).then(renderStats);
    }
    function tile(label, value, sub, act, attention) {
      var inner = html`<span class="label">${label}</span><span class="value">${value}</span>${sub ? html`<span class="sub">${sub}</span>` : ''}`;
      return act ? html`<button type="button" class="card kpi${raw(attention ? ' attention' : '')}" data-cs="${act[0]}" data-v="${act[1] || ''}">${inner}</button>` : html`<div class="card kpi${raw(attention ? ' attention' : '')}">${inner}</div>`;
    }
    function renderStats() {
      var r = $('[data-r="stats"]', root); if (!r) return;
      var s = S.stats;
      if (!s) { setHTML(r, S.statsError ? html`<div class="card error-box" role="alert"><p>${S.statsError}</p></div>` : ''); return; }
      var med = s.medianFirstResponseMin7d; var cs = s.csat30d || {};
      var tiles = [
        tile('New, unassigned', s.newUnassigned, 'Waiting for an owner', ['view', 'unassigned'], s.newUnassigned > 0),
        tile('Open', s.open, 'Being worked', ['view', 'all_open']),
        tile('Pending on customer', s.pending, 'Waiting for their reply', ['view', 'pending']),
        tile('On hold', s.onHold, 'Paused by us', ['filter-status', 'on_hold']),
        tile('Breaching SLA', s.breaching, 'Past the response time', ['view', 'breaching'], s.breaching > 0),
        tile('Solved today', s.solvedToday, 'Since midnight here', ['view', 'solved']),
        tile('Median first response', med === null || med === undefined ? '–' : L.fmtMinutes(med), 'Last 7 days'),
        tile('CSAT', cs.percent === null || cs.percent === undefined ? '–' : cs.percent + '%', (cs.good || 0) + ' good · ' + (cs.bad || 0) + ' bad · 30 days')
      ];
      if (S.me.role === 'admin') {
        var h = S.health;
        if (h) {
          var off = !h.outboundEnabled || !h.inboundEnabled;
          tiles.push(tile('Link health', h.outbox.failed ? h.outbox.failed + ' failed' : (off ? 'Off' : 'OK'), off ? 'Link to Bodhinox Chat is turned off' : h.outbox.pending + ' waiting · ' + h.outbox.delivered24h + ' sent in 24 h', ['nav', pageHref('link')], h.outbox.failed > 0 || off));
        } else if (S.healthError) tiles.push(tile('Link health', '?', S.healthError, ['nav', pageHref('link')], true));
      }
      var members = s.members || [];
      keepFocus(r, function () {
        setHTML(r, html`<div class="kpis cs-kpis">${tiles}</div>
          ${members.length ? html`<div class="card cs-load"><div class="card-head"><h2>Team load</h2><p>Open, breaching and waiting retests now, solved in the last 7 days</p></div>
            <table class="cs-table"><thead><tr><th>Member</th><th class="n">Open</th><th class="n">Breaching</th><th class="n">To retest</th><th class="n">Solved this week</th><th></th></tr></thead><tbody>
            ${members.map(function (m) {
              return html`<tr><td><button type="button" class="linkish" data-cs="by-member" data-v="${m.userId}">${m.displayName}</button>${m.away ? html` <span class="pill">Away</span>` : ''}</td>
                <td class="n">${m.open}</td><td class="n">${m.breaching ? html`<span class="cs-sla cs-sla-breach">${m.breaching}</span>` : '0'}</td><td class="n">${Number(m.retest) || 0}</td><td class="n">${m.solvedWeek}</td>
                <td class="cs-loadbar"><span class="meter" aria-hidden="true"><i class="run" style="width:${raw(Math.min(100, m.open * 10))}%"></i></span></td></tr>`;
            })}</tbody></table></div>` : ''}`);
      });
    }

    /* ---------- Badges and title ---------- */
    function pollBadges() {
      if (S.gate !== 'ready') return Promise.resolve();
      return API.badges().then(function (b) {
        var before = S.badges;
        S.badges = b;
        if (opts.onBadges) opts.onBadges(b);
        title();
        var seg = $('#cs-views', root);
        // Looking at the view already: its "new" count is seen (rows keep their "Assigned to you" pill).
        var v = S.list.view;
        if (S.shown === 'list' && isActive() && !document.hidden && ((v === 'mine' && b.assignedToYouNew) || (v === 'unassigned' && b.unassignedNew) || (v === 'retest' && b.retestNew))) API.seen(v).catch(function () {});
        if (seg && S.shown === 'list' && (!before || before.assignedToYouNew !== b.assignedToYouNew || before.unassigned !== b.unassigned || before.mine !== b.mine || before.retest !== b.retest || before.retestNew !== b.retestNew)) {
          keepFocus(seg, function () { setHTML(seg, viewsSeg()); });
        }
      }, function (e) { handleErr(e, true); });
    }
    function title() {
      if (!opts.onTitle) return;
      opts.onTitle(L.badgeCount(S.badges, mode), S.route.page === 'ticket' ? S.route.key : '');
    }
    function markSeen() {
      var v = S.list.view;
      if (v !== 'mine' && v !== 'unassigned' && v !== 'retest') return;
      var scope = v;
      S.seenAt[scope] = S.seenAt[scope] || Date.now();
      API.seen(scope).then(function () { pollBadges(); }, function () {});
    }

    function tick() {
      if (S.gate !== 'ready' || document.hidden) return;
      S.lastSync = Date.now();
      pollBadges();
      if (!isActive()) return;
      if (S.shown === 'list') {
        loadList(false, true);
        if (mode === 'admin' && L.isLead(S.me.role)) loadStats();
      } else if (S.shown === 'ticket') checkTicket();
      else if (S.shown === 'link') loadHealthPage(true);
    }

    /* ---------- Ticket page ---------- */
    function showTicket(key) {
      var TK = S.tk;
      if (S.shown !== 'ticket' || TK.key !== key) {
        S.shown = 'ticket';
        TK.key = key; TK.data = null; TK.error = null; TK.banner = null; TK.stale = null; TK.composer = { tab: 'reply', text: '', status: '' }; TK.rt = { mode: '', text: '' }; TK.macroActions = null; TK.showViews = false;
        setHTML(root, html`<div class="cs cs-tk">
          <a class="btn plain sm cs-back" href="${listHref()}" data-cs-nav>${IC.back}Customer tickets</a>
          <div data-r="tk-head"><div class="card"><div class="cs-sk"></div></div></div>
          <div data-r="tk-banner"></div>
          <div class="cs-tk-grid"><div class="cs-tk-main"><div data-r="tk-conv"></div><div data-r="tk-compose"></div></div><aside class="cs-tk-side" data-r="tk-side" aria-label="Ticket details"></aside></div></div>`);
        loadMeta();
        if (!S.macros) API.macros().then(function (d) { S.macros = d.macros || []; if (S.shown === 'ticket' && TK.data) renderCompose(); }, function () {});
      }
      title();
      return loadTicket();
    }
    function loadTicket() {
      var TK = S.tk; var key = TK.key;
      return API.ticket(key).then(function (d) {
        if (TK.key !== key) return;
        TK.data = d; TK.error = null; TK.stale = null;
        if (d.ticket) remember([d.ticket]);
        renderTicket();
        S.lastSync = Date.now();
      }, function (e) {
        if (TK.key !== key || handleErr(e, true)) return;
        TK.error = e.status === 404 ? 'This ticket does not exist or is not yours to see.' : e.message;
        setHTML($('[data-r="tk-head"]', root), html`<div class="card error-box" role="alert"><p>${TK.error}</p><button type="button" class="btn sm" data-cs="reload-ticket">Try again</button></div>`);
      });
    }
    // Light check for changes by others (no view event): the ticket's list row carries version and updatedAt.
    function checkTicket() {
      var TK = S.tk; if (!TK.data || dlg.open) return;
      API.tickets(L.listQuery({ view: 'all', q: TK.key })).then(function (d) {
        var row = (d.tickets || []).filter(function (t) { return t.key === TK.key; })[0];
        var cur = TK.data.ticket;
        if (!row) return;
        if (row.version !== cur.version || row.updatedAt !== cur.updatedAt || row.lastCustomerAt !== cur.lastCustomerAt) {
          TK.stale = row.lastCustomerAt !== cur.lastCustomerAt ? 'The customer wrote again.' : 'This ticket changed' + (row.assignee && (!cur.assignee || row.assignee.id !== cur.assignee.id) ? ' (now with ' + (row.assignee.name || 'another member') + ')' : '') + '.';
          renderBanner();
        }
      }, function (e) { handleErr(e, true); });
    }
    function renderTicket() {
      renderHead(); renderBanner(); renderConv(); renderCompose(); renderSide(); title();
    }
    function renderHead() {
      var d = S.tk.data; var t = d.ticket;
      setHTML($('[data-r="tk-head"]', root), html`<div class="cs-tk-head"><div class="cs-tk-title"><h1 tabindex="-1">${t.subject || '(no subject)'}</h1>
        <button type="button" class="btn sm cs-brief-btn" data-cs="copy-brief" title="Copy a markdown brief of this ticket (location, files, errors and the customer thread) for Claude">${IC.copy}Copy for Claude</button></div>
        <div class="pills"><span class="t-key">${t.key}</span>${statusPill(t.status)}${priPill(t.priority)}${L.slaChip(t, Date.now()).text ? slaChip(t) : ''}
          ${t.topic ? html`<span class="chip">${L.TOPIC[t.topic] || t.topic}</span>` : ''}${t.queue ? html`<span class="chip"><span class="st">Queue</span> ${t.queue.name}</span>` : ''}
          ${t.followUpOf ? html`<span class="chip">Follow-up</span>` : ''}${t.duplicateOf ? html`<span class="chip">Duplicate</span>` : ''}
          ${L.testCaseIdOf(t.testId) ? testCaseChip(t.testId) : ''}
          ${t.csat ? html`<span class="pill ${raw(t.csat.rating === 'good' ? 'pass' : 'fail')}">CSAT ${t.csat.rating === 'good' ? 'Good' : 'Bad'}</span>` : ''}</div>
        <p class="muted small">Opened ${timeTag(t.createdAt)}${t.solvedAt ? html` · solved ${timeTag(t.solvedAt)}${t.solvedBy ? ' by ' + agentName(t.solvedBy) : ''}` : ''}</p></div>`);
    }
    function agentName(id) { var a = (S.agents || []).filter(function (x) { return x.userId === id; })[0]; return a ? a.displayName : 'a former member'; }
    function agentNameOrBlank(id) { return S.agents ? agentName(id) : ''; }
    // The Retest row of the properties: the retester now, and "Fixed · send for retest" (or Change).
    function retestProp(t) {
      var r = t.retest; var waiting = r && r.state === 'assigned'; var can = L.canSendRetest(S.me, t);
      if (!waiting && !can) return '';
      return html`<div class="cs-prop"><span class="cs-prop-k">Retest</span><div class="cs-assignee"><span>${waiting ? personNameOf(r.assignee) : html`<span class="faint">${r && r.state === 'failed' ? 'Failed, fix again' : 'Not sent'}</span>`}</span>
        ${can ? html`<button type="button" class="btn sm${raw(waiting ? '' : ' primary')}" data-cs="retest" data-key="${t.key}">${waiting ? 'Change' : 'Fixed · send for retest'}</button>` : ''}</div></div>`;
    }
    function renderBanner() {
      var TK = S.tk; var r = $('[data-r="tk-banner"]', root); if (!r) return;
      var parts = [];
      if (TK.banner) parts.push(html`<div class="cs-banner ${raw(TK.banner.tone || 'warn')}" role="alert"><span>${TK.banner.text}</span><button type="button" class="btn sm" data-cs="reload-ticket">Reload</button></div>`);
      else if (TK.stale) parts.push(html`<div class="cs-banner info" role="status"><span>${TK.stale}</span><button type="button" class="btn sm" data-cs="reload-ticket">Reload</button></div>`);
      var d = TK.data;
      if (d) parts.push(retestBanner(d.ticket));
      if (d && d.ticket.redacted) parts.push(html`<div class="cs-banner" role="status"><span>The customer's workspace or account was deleted, so their messages and details were removed. The ticket record stays for reporting.</span></div>`);
      if (d && d.undelivered && d.undelivered.length) {
        // Events not shown on a reply of this page (status changes and the like) get a banner Retry.
        var shownIds = {}; (d.messages || []).forEach(function (m) { if (m.kind === 'public' && m.delivery === 'failed') shownIds[m.id] = true; });
        var other = d.undelivered.filter(function (u) { return !(u.messageId && shownIds[u.messageId]); });
        if (other.length) parts.push(html`<div class="cs-banner warn" role="status"><span>${plural(other.length, 'update')} to the customer (${other.map(function (u) { return u.kind; }).join(', ')}) could not be delivered.</span>${other.map(function (u) { return html`<button type="button" class="btn sm" data-cs="retry" data-v="${u.eventId}">Retry ${u.kind}</button>`; })}</div>`);
      }
      setHTML(r, parts);
    }
    function attachmentsById(d) {
      var map = {};
      (d.messages || []).forEach(function (m) { (m.attachments || []).forEach(function (f) { map[f.id] = f; }); });
      (d.attachments || []).forEach(function (f) { map[f.id] = f; });
      return map;
    }
    function annotationCard(a, files, n) {
      var shot = a.screenshotId ? files[a.screenshotId] : null;
      var vp = L.viewportText(a.viewport);
      var l = a.loc; var rich = L.hasLocation(a); var r = l.report; var k = l.locator; var pg = l.page;
      var crumbs = L.crumbsText(l);
      var hasEl = k.role || k.name || k.testid || k.areaPath;
      var hasPage = pg.build || pg.device || pg.theme || pg.locale || pg.role;
      return html`<div class="cs-anno">
        ${shot ? html`<button type="button" class="cs-anno-thumb" data-cs="lb" data-v="${shot.id}" data-name="${a.path || shot.name}" aria-label="Open the screenshot"><img src="${L.attachmentUrl(shot.id)}" alt="" loading="lazy" decoding="async" width="96" height="60"></button>` : html`<span class="cs-anno-thumb none" aria-hidden="true">${IC.image}</span>`}
        <div class="cs-anno-body"><div class="cs-anno-top"><code class="cs-chip">${a.chip}</code>${a.label ? html`<span class="cs-anno-label">${a.label}</span>` : ''}
            ${r.kind ? html`<span class="pill cs-kind cs-kind-${raw(r.kind)}">${L.REPORT_KIND[r.kind]}</span>` : ''}
            ${a.testCase ? testCaseChip(a.testCase) : ''}
            <button type="button" class="btn sm plain cs-anno-copy" data-cs="copy-brief" data-v="${n}" title="Copy this note as a brief for Claude">${IC.copy}Copy for Claude</button></div>
          ${crumbs ? html`<div class="cs-crumbs" aria-label="Location">${crumbs}</div>` : (a.path ? html`<div class="cs-anno-path mono">${a.path}</div>` : '')}
          ${a.note ? html`<div class="cs-anno-note">${a.note}</div>` : ''}
          ${r.did || r.expected || r.happened ? html`<dl class="cs-dl cs-report">
            ${r.did ? html`<dt>Did</dt><dd>${r.did}</dd>` : ''}${r.expected ? html`<dt>Expected</dt><dd>${r.expected}</dd>` : ''}${r.happened ? html`<dt>Happened</dt><dd>${r.happened}</dd>` : ''}</dl>` : ''}
          ${rich && (l.area || l.route || l.tab || l.dialog) ? html`<div class="cs-loc-line">
            ${l.area ? html`<code class="cs-chip" title="Area">${l.area}</code>` : ''}
            ${l.route ? html`<span class="mono" title="Route">${l.route}${L.queryText(l)}</span>` : ''}
            ${l.tab ? html`<span><span class="cs-k">Tab</span> ${l.tab}</span>` : ''}${l.dialog ? html`<span><span class="cs-k">Dialog</span> ${l.dialog}</span>` : ''}</div>` : ''}
          ${l.files.length ? html`<ul class="cs-src" aria-label="Source files">${l.files.map(function (f) {
            return html`<li><code>${f}</code><button type="button" class="icon-btn cs-copy" data-cs="copy-text" data-v="${f}" aria-label="Copy ${f}" title="Copy path">${IC.copy}</button></li>`; })}</ul>` : ''}
          ${l.errors.length ? html`<p class="cs-err-sum">${plural(l.errors.length, 'error')} in the 5 minutes before the note</p>` : ''}
          <details class="cs-more"><summary>Details</summary><dl class="cs-dl">
            ${a.path && crumbs ? html`<dt>Page</dt><dd class="mono">${a.path}</dd>` : ''}
            ${hasEl ? html`<dt>Element</dt><dd>${[k.role, k.name ? '“' + k.name + '”' : ''].filter(Boolean).join(' ') || '–'}${k.testid ? html`<br><span class="cs-k">testid</span> <code>${k.testid}</code>` : ''}${k.areaPath ? html`<br><span class="cs-k">path</span> <code>${k.areaPath}</code>` : ''}</dd>` : ''}
            ${a.selector ? html`<dt>Selector</dt><dd><code>${a.selector}</code></dd>` : ''}
            ${hasPage ? html`<dt>App</dt><dd>${[pg.build ? 'Build ' + pg.build : '', L.pageText(pg), pg.role ? 'Role ' + pg.role : ''].filter(Boolean).join(' · ')}</dd>` : ''}
            ${vp ? html`<dt>Viewport</dt><dd>${vp}</dd>` : ''}
            ${a.capturedAt ? html`<dt>Captured</dt><dd>${fmtFull(a.capturedAt)}</dd>` : ''}
            ${shot ? html`<dt>Screenshot</dt><dd>${shot.width && shot.height ? shot.width + ' × ' + shot.height + ' · ' : ''}${L.fmtSize(shot.size)}</dd>` : ''}
          </dl>
          ${l.errors.length ? html`<table class="cs-errs"><caption class="sr-only">Errors before the note</caption><thead><tr><th>Time</th><th>Type</th><th>Detail</th></tr></thead><tbody>${l.errors.map(function (e) {
            return html`<tr><td>${toDate(e.at) ? html`<time datetime="${e.at}">${new Date(e.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>` : '–'}</td><td>${e.type === 'network' ? 'Network' : 'Console'}</td><td class="mono">${L.errorText(e)}</td></tr>`; })}</tbody></table>` : ''}
          </details></div></div>`;
    }
    function fileCard(f) {
      var kind = L.fileKind(f); var badge = L.scanBadge(f); var url = L.attachmentUrl(f.id);
      var icon = kind === 'image' ? IC.image : kind === 'video' ? IC.video : IC.file;
      return html`<div class="cs-file">
        ${kind === 'image' ? html`<button type="button" class="cs-file-thumb" data-cs="lb" data-v="${f.id}" data-name="${f.name}" aria-label="Open ${f.name}"><img src="${url}" alt="" loading="lazy" decoding="async"></button>` : html`<span class="cs-file-icon" aria-hidden="true">${icon}</span>`}
        <div class="cs-file-body"><span class="cs-file-name" title="${f.name}">${f.name}</span><span class="cs-file-meta">${L.fmtSize(f.size)}${badge ? html` · <span class="cs-scan">${badge}</span>` : ''}</span></div>
        <a class="btn sm plain" href="${url}" download="${f.name}" aria-label="Download ${f.name}">${IC.download}</a></div>`;
    }
    function renderConv() {
      var d = S.tk.data; var t = d.ticket; var files = attachmentsById(d);
      var noteN = 0;
      var msgs = (d.messages || []).map(function (m) {
        if (m.kind === 'system') return html`<li class="cs-msg system"><span>${m.body}</span> ${timeTag(m.occurredAt)}</li>`;
        var annos = m.kind === 'internal' ? [] : L.annotationsOf(m);
        var shotIds = {}; annos.forEach(function (a) { if (a.screenshotId) shotIds[a.screenshotId] = true; });
        var plainFiles = (m.attachments || []).filter(function (f) { return !shotIds[f.id]; });
        var who = L.authorOf(m, t);
        var label = m.kind === 'internal' ? 'Internal note · not sent to the customer' : m.kind === 'public' ? 'Reply to the customer' : m.kind === 'khaga' ? 'Before hand-off' : '';
        var delivery = '';
        if (m.kind === 'public') {
          if (m.delivery === 'failed') {
            var u = L.undeliveredFor(m, d.undelivered);
            delivery = html`<span class="cs-deliv failed">Not delivered${u ? html` · <button type="button" class="linkish cs-retry" data-cs="retry" data-v="${u.eventId}">Retry</button>` : ''}</span>`;
          } else if (m.delivery === 'pending') delivery = html`<span class="cs-deliv">Sending…</span>`;
          else if (m.delivery === 'delivered') delivery = html`<span class="cs-deliv ok">Delivered</span>`;
        }
        return html`<li class="cs-msg ${raw(m.kind)}"><div class="cs-msg-top"><span class="avatar" aria-hidden="true">${m.kind === 'khaga' ? 'K' : initials(who)}</span><b>${who}</b>${label ? html`<span class="cs-msg-kind">${label}</span>` : ''}<span class="cs-msg-when">${timeTag(m.occurredAt)}</span></div>
          ${m.body ? html`<div class="cs-msg-body">${m.body}</div>` : ''}
          ${annos.length ? html`<div class="cs-annos">${annos.map(function (a) { return annotationCard(a, files, ++noteN); })}</div>` : ''}
          ${plainFiles.length ? html`<div class="cs-files">${plainFiles.map(fileCard)}</div>` : ''}
          ${delivery}</li>`;
      });
      var loose = (d.attachments || []);
      setHTML($('[data-r="tk-conv"]', root), html`<section class="card cs-conv" aria-label="Conversation"><ol class="cs-msgs">${msgs.length ? msgs : html`<li class="cs-msg system">No messages.</li>`}</ol>
        ${loose.length ? html`<div class="cs-loose"><h3 class="group-title">Other files</h3><div class="cs-files">${loose.map(fileCard)}</div></div>` : ''}</section>`);
    }
    function renderCompose() {
      var TK = S.tk; var d = TK.data; if (!d) return; var t = d.ticket; var me = S.me;
      var r = $('[data-r="tk-compose"]', root); if (!r) return;
      if (t.redacted) { setHTML(r, ''); return; }
      if (t.status === 'closed') { setHTML(r, html`<div class="card cs-compose-off">This ticket is closed. If the customer writes again, a follow-up ticket opens.</div>`); return; }
      // The retester: Passed / Still broken in place of the composer, then their own internal note.
      if (L.isRetester(me, t)) { setHTML(r, [retestPanel(t, { mode: TK.rt.mode, text: TK.rt.text, busy: TK.busy }), TK.rt.mode ? '' : composerForm(t, true)]); return; }
      // Seen only as its retester (the result is in): their own internal note is the only write left.
      if (t.retestOnly) { setHTML(r, [html`<div class="card cs-compose-off">Your retest is recorded. ${t.assignee ? (t.assignee.name || 'The assignee') + ' or a lead' : 'A lead'} replies to the customer.</div>`, composerForm(t, true)]); return; }
      if (!L.canWork(me, t)) {
        setHTML(r, html`<div class="card cs-compose-off"><span>${t.assignee ? 'This ticket is with ' + (t.assignee.name || 'another member') + '. Only they or a lead can reply.' : 'Nobody owns this ticket yet.'}</span>
          ${L.canTake(me, t) ? html`<button type="button" class="btn sm primary" data-cs="take" data-key="${t.key}">Take it</button>` : ''}</div>`);
        return;
      }
      setHTML(r, composerForm(t, false));
    }
    // The composer. noteOnly: internal notes only (the retester), no reply, macros or status.
    function composerForm(t, noteOnly) {
      var TK = S.tk; var me = S.me;
      var C = TK.composer; var note = noteOnly || C.tab === 'note';
      var macros = S.macros || [];
      return html`<form class="card cs-compose${raw(note ? ' note' : '')}" data-cs-form="send"${raw(noteOnly ? ' data-v="note"' : '')} novalidate>
        <div class="cs-compose-top">${noteOnly ? html`<h2 class="cs-rt-h">Internal note</h2>` : html`<div class="seg" role="radiogroup" aria-label="Message type"><label><input type="radio" name="cs-ctab" value="reply"${chk(!note)}><span>Public reply</span></label><label><input type="radio" name="cs-ctab" value="note"${chk(note)}><span>Internal note</span></label></div>`}
          ${macros.length && !note ? html`<label class="cs-macro"><span class="sr-only">Insert a macro</span><select id="cs-macro"><option value="">Insert macro…</option>${macros.map(function (m) { return html`<option value="${m.id}">${m.title}</option>`; })}</select></label>` : ''}</div>
        <label class="sr-only" for="cs-text">${note ? 'Internal note' : 'Reply'}</label>
        <textarea id="cs-text" maxlength="4000" rows="5" placeholder="${note ? 'Only the support team sees notes.' : 'Write to ' + L.firstName(t.requester && t.requester.name || 'the customer') + '. They see it in Khaga Support as “' + L.firstName(me.displayName) + ' · Bodhinox Support”.'}">${C.text}</textarea>
        ${TK.macroActions ? html`<p class="hint">Macro will also ${macroActionText(TK.macroActions)} when you send.</p>` : ''}
        <div class="cs-compose-foot"><span class="hint" id="cs-count">${C.text.length} / 4000</span>
          ${note ? '' : html`<label class="cs-sendas"><span>then set</span><select id="cs-send-status"><option value="">Keep status</option><option value="pending"${sel('pending', C.status)}>Pending (wait on customer)</option><option value="on_hold"${sel('on_hold', C.status)}>On hold</option><option value="solved"${sel('solved', C.status)}>Solved</option></select></label>`}
          <button type="submit" class="btn primary"${raw(TK.busy ? ' disabled' : '')}>${note ? 'Add note' : 'Send reply'}</button></div></form>`;
    }
    function macroActionText(a) {
      var p = [];
      if (a.status) p.push('set ' + (L.STATUS[a.status] || a.status));
      if (a.priority) p.push('set priority ' + (L.PRIORITY[a.priority] || a.priority));
      if (a.tags && a.tags.length) p.push('add tags ' + a.tags.join(', '));
      return p.join(', ');
    }
    function renderSide() {
      var d = S.tk.data; var t = d.ticket; var me = S.me; var lead = L.isLead(me.role);
      var work = L.canWork(me, t); var closed = t.status === 'closed';
      var ctx = d.context || {}; var rq = d.requester; var ws = d.workspace;
      var events = (d.events || []).slice();
      var views = events.filter(function (e) { return e.kind === 'view'; }).length;
      var shownEvents = S.tk.showViews ? events : events.filter(function (e) { return e.kind !== 'view'; });
      setHTML($('[data-r="tk-side"]', root), html`
        <section class="card cs-props"><h2 class="sr-only">Properties</h2>
          <div class="cs-prop"><label for="cs-p-status">Status</label>${work ? html`<select id="cs-p-status">${L.statusChoices(me.role, t.status).map(function (s) { return html`<option value="${s}"${sel(s, t.status)}${raw(s === 'new' ? ' disabled' : '')}>${L.STATUS[s]}</option>`; })}</select>` : statusPill(t.status)}</div>
          <div class="cs-prop"><label for="cs-p-priority">Priority</label>${lead && !closed ? html`<select id="cs-p-priority">${L.PRIORITY_ORDER.map(function (p) { return html`<option value="${p}"${sel(p, t.priority)}>${L.PRIORITY[p]}</option>`; })}</select>` : html`<span>${priPill(t.priority)}${work ? html`<small class="cs-sub">Leads change priority. Suggest one in a note.</small>` : ''}</span>`}</div>
          <div class="cs-prop"><label for="cs-p-queue">Queue</label>${lead && !closed && S.queues ? html`<select id="cs-p-queue">${S.queues.map(function (q) { return html`<option value="${q.id}"${sel(q.id, t.queue && t.queue.id)}>${q.name}</option>`; })}</select>` : html`<span>${t.queue ? t.queue.name : '–'}</span>`}</div>
          <div class="cs-prop"><span class="cs-prop-k">Assignee</span><div class="cs-assignee"><span>${t.assignee ? t.assignee.name || 'Former member' : html`<span class="faint">Unassigned</span>`}</span>
            <span class="cs-row">${!closed && !t.assignee && lead ? html`<button type="button" class="btn sm" data-cs="assign" data-key="${t.key}">Assign</button>` : ''}
            ${!closed && !t.assignee && !lead && !t.retestOnly ? html`<button type="button" class="btn sm" data-cs="take" data-key="${t.key}">Take</button>` : ''}
            ${t.assignee && L.canReassign(me, t) ? html`<button type="button" class="btn sm" data-cs="reassign" data-key="${t.key}">Reassign</button>` : ''}</span></div></div>
          ${retestProp(t)}
          <div class="cs-prop"><span class="cs-prop-k">SLA</span><span>${slaChip(t)}</span></div>
          <div class="cs-prop cs-tags"><label for="cs-p-tags">Tags</label>${work ? html`<div class="cs-row"><input type="text" id="cs-p-tags" list="cs-tag-list2" value="${(t.tags || []).join(', ')}" placeholder="billing, refund" autocomplete="off"><button type="button" class="btn sm" data-cs="save-tags">Save</button></div><datalist id="cs-tag-list2">${Object.keys(S.tagsSeen).sort().map(function (g) { return html`<option value="${g}">`; })}</datalist>` : html`<div class="chips">${(t.tags || []).length ? t.tags.map(function (g) { return html`<span class="chip">${g}</span>`; }) : html`<span class="faint">None</span>`}</div>`}</div>
          ${work && !closed ? html`<div class="cs-prop"><span class="cs-prop-k">Duplicate</span><button type="button" class="btn sm plain" data-cs="duplicate">Close as duplicate…</button></div>` : ''}
        </section>
        ${testCaseCard(d)}
        ${t.retestOnly ? html`<section class="card cs-side-card"><h2>Requester</h2><p class="faint small">Not shown to retesters.</p></section>
        <section class="card cs-side-card"><h2>Workspace</h2>${ws ? html`<dl class="cs-dl"><dt>Name</dt><dd>${ws.name || '–'}</dd><dt>Locale</dt><dd>${[ws.locale, ws.tz].filter(Boolean).join(' · ') || '–'}</dd></dl>` : html`<p class="faint small">Removed.</p>`}</section>` : html`
        <section class="card cs-side-card"><h2>Requester</h2>${rq ? html`<dl class="cs-dl"><dt>Name</dt><dd>${rq.name || '–'}</dd><dt>Email</dt><dd>${rq.email || '–'}</dd><dt>Role</dt><dd>${rq.role || '–'}</dd></dl>` : html`<p class="faint small">Removed.</p>`}
          ${d.earlierTickets && d.earlierTickets.length ? html`<h3 class="group-title">Earlier tickets</h3><ul class="cs-earlier">${d.earlierTickets.map(function (e) { return html`<li><a href="${ticketHref(e.key)}" data-cs-nav><span class="t-key">${e.key}</span> ${e.subject || '(no subject)'}</a> ${statusPill(e.status)}</li>`; })}</ul>` : ''}</section>
        <section class="card cs-side-card"><h2>Workspace</h2>${ws ? html`<dl class="cs-dl"><dt>Name</dt><dd>${ws.name || '–'}</dd><dt>Plan</dt><dd>${ws.plan || '–'}${ws.subStatus ? ' · ' + ws.subStatus : ''}</dd><dt>Locale</dt><dd>${[ws.locale, ws.tz].filter(Boolean).join(' · ') || '–'}</dd><dt>Since</dt><dd>${ws.createdAt ? fmtFull(ws.createdAt) : '–'}</dd></dl>
          <a class="btn sm plain cs-console" href="${L.CONSOLE_ORIGIN + '/platform/tenants/' + encodeURIComponent(ws.accountId)}" target="_blank" rel="noopener noreferrer">${IC.ext}Open in the platform console</a>` : html`<p class="faint small">Removed.</p>`}</section>`}
        <section class="card cs-side-card"><h2>Page and browser</h2><dl class="cs-dl">
          <dt>Page</dt><dd class="mono">${L.safePath(ctx.path) || '–'}</dd><dt>Browser</dt><dd>${[ctx.browser, ctx.os].filter(Boolean).join(' on ') || '–'}</dd>
          <dt>Viewport</dt><dd>${ctx.viewport || '–'}</dd><dt>App build</dt><dd class="mono">${ctx.build || '–'}</dd>${ctx.at ? html`<dt>Sent</dt><dd>${fmtFull(ctx.at)}</dd>` : ''}</dl></section>
        <section class="card cs-side-card"><div class="cs-row cs-tl-head"><h2>Timeline</h2>${views ? html`<button type="button" class="btn sm plain" data-cs="toggle-views">${S.tk.showViews ? 'Hide views' : 'Show ' + plural(views, 'view')}</button>` : ''}</div>
          <ol class="cs-tl">${shownEvents.length ? shownEvents.map(function (e) { return html`<li class="cs-ev-${raw(String(e.kind).replace(/[^a-z_]/g, ''))}"><span>${L.eventText(e, agentNameOrBlank)}</span>${timeTag(e.at)}</li>`; }) : html`<li class="faint">Nothing yet.</li>`}</ol></section>`);
    }

    /* ---------- Ticket actions ---------- */
    function afterChange(promise, okMsg) {
      var TK = S.tk; TK.busy = true;
      return promise.then(function (res) {
        TK.busy = false; TK.banner = null;
        if (okMsg) toast(okMsg);
        if (res && res.ticket && TK.data && res.ticket.key === TK.data.ticket.key) TK.data.ticket = res.ticket;
        return S.shown === 'ticket' ? loadTicket() : loadList(false, true);
      }, function (e) {
        TK.busy = false;
        if (handleErr(e, true)) return;
        if (e.status === 409 && e.code === 'conflict') {
          if (S.shown === 'ticket') { TK.banner = { text: L.conflictText(e), tone: 'warn' }; renderBanner(); renderCompose(); }
          toast(L.conflictText(e), true);
          return;
        }
        toast(e.message, true);
        if (S.shown === 'ticket' && TK.data) { renderCompose(); renderSide(); }
      });
    }
    function curTicket(key) {
      if (S.shown === 'ticket' && S.tk.data && S.tk.data.ticket.key === key) return S.tk.data.ticket;
      return (S.list.items || []).filter(function (t) { return t.key === key; })[0] || null;
    }
    function send(noteOnly) {
      var TK = S.tk; var t = TK.data.ticket; var C = TK.composer;
      if (noteOnly) C.tab = 'note';
      var text = ($('#cs-text', root).value || '').trim();
      if (!text) { toast('Write something first.', true); return; }
      if (text.length > 4000) { toast('A message can be at most 4000 characters.', true); return; }
      var p;
      if (C.tab === 'note') p = API.note(t.key, text);
      else {
        var status = ($('#cs-send-status', root) || {}).value || '';
        var acts = TK.macroActions;
        p = API.reply(t.key, t.version, text, status || null).then(function (res) {
          if (!acts) return res;
          var ch = {}; var tk = res.ticket;
          if (acts.priority && L.isLead(S.me.role) && acts.priority !== tk.priority) ch.priority = acts.priority;
          if (acts.tags && acts.tags.length) { var tags = (tk.tags || []).slice(); acts.tags.forEach(function (g) { if (tags.indexOf(g) < 0) tags.push(g); }); if (tags.length !== (tk.tags || []).length) ch.tags = tags; }
          return Object.keys(ch).length ? API.edit(t.key, tk.version, ch) : res;
        });
      }
      afterChange(p.then(function (res) { C.text = ''; C.status = ''; TK.macroActions = null; return res; }), C.tab === 'note' ? 'Note added.' : 'Reply sent.');
      var b = $('.cs-compose [type=submit]', root); if (b) b.disabled = true;
    }
    function applyMacro(id) {
      if (!id) return;
      var TK = S.tk;
      API.renderMacro(id, TK.key).then(function (d) {
        var ta = $('#cs-text', root); var cur = ta ? ta.value : TK.composer.text;
        TK.composer.text = cur ? cur.replace(/\s+$/, '') + '\n\n' + d.body : d.body;
        var a = d.actions || {};
        TK.macroActions = (a.priority || (a.tags && a.tags.length)) ? { priority: a.priority, tags: a.tags } : null;
        if (a.status) TK.composer.status = a.status;
        renderCompose(); focusSoon('#cs-text');
      }, function (e) { handleErr(e); });
    }
    function setProp(kind, value) {
      var t = S.tk.data.ticket;
      if (kind === 'status') return afterChange(API.setStatus(t.key, t.version, value), 'Status set to ' + L.STATUS[value] + '.');
      if (kind === 'priority') return afterChange(API.edit(t.key, t.version, { priority: value }), 'Priority set to ' + L.PRIORITY[value] + '.');
      if (kind === 'queue') return afterChange(API.edit(t.key, t.version, { queueId: Number(value) }), 'Queue changed.');
    }
    function saveTags() {
      var t = S.tk.data.ticket; var inp = $('#cs-p-tags', root);
      var r = L.parseTags(inp ? inp.value : '');
      if (r.bad.length) { toast('Tags are letters, digits, spaces, - or _, up to 40 characters: ' + r.bad.join(', '), true); return; }
      if (r.tags.length > 20) { toast('At most 20 tags.', true); return; }
      afterChange(API.edit(t.key, t.version, { tags: r.tags }), 'Tags saved.');
    }
    function retry(eventId) {
      API.retry(eventId).then(function () { toast('Queued to send again.'); if (S.shown === 'ticket') loadTicket(); else if (S.shown === 'link') loadHealthPage(); }, function (e) { handleErr(e); });
    }
    // Retest moves: any 409 (stale version, or the retest moved on) reloads the ticket so the page shows the truth.
    function retestChange(promise, okMsg, onOk) {
      var TK = S.tk; TK.busy = true;
      return promise.then(function (res) {
        TK.busy = false; TK.banner = null; if (onOk) onOk();
        if (res && res.ticket && TK.data && res.ticket.key === TK.data.ticket.key) TK.data.ticket = res.ticket;
        toast(okMsg); pollBadges();
        return S.shown === 'ticket' ? loadTicket() : loadList(false, true);
      }, function (e) {
        TK.busy = false;
        if (handleErr(e, true)) return;
        if (e.status === 409) { toast(e.code === 'conflict' ? L.conflictText(e) + ' Reloaded.' : e.message, true); TK.stale = null; TK.banner = null; return loadTicket(); }
        toast(e.message, true);
        if (S.shown === 'ticket' && TK.data) renderCompose();
      });
    }
    function submitRetestResult(outcome) {
      var TK = S.tk; var t = TK.data.ticket; var ta = $('#cs-rt-text', root);
      var text = ((ta && ta.value) || '').trim(); if (ta) TK.rt.text = ta.value;
      var pass = outcome === 'pass';
      if (!text) { toast(pass ? 'Write the reply to the customer first.' : 'Say what is still broken. It stays with the team.', true); if (ta) ta.focus(); return; }
      if (text.length > (pass ? 4000 : 2000)) { toast(pass ? 'A reply can be at most 4000 characters.' : 'A note can be at most 2000 characters.', true); return; }
      var b = $('.cs-rt-panel [type=submit]', root); if (b) b.disabled = true;
      retestChange(API.retestResult(t.key, t.version, outcome, pass ? { reply: text } : { note: text }),
        pass ? t.key + ' passed. Your reply went to the customer and the ticket is solved.' : t.key + ' went back to ' + personNameOf(t.assignee) + '.',
        function () { TK.rt = { mode: '', text: '' }; });
    }
    function openRetest(key) {
      var t = curTicket(key); if (!t) return;
      loadAgents(true).then(function (agents) {
        var rows = L.pickerRows(agents, { exclude: S.me.userId });
        var cur = t.retest && t.retest.state === 'assigned' && t.retest.assignee ? t.retest.assignee.id : null;
        openDlg({ kind: 'retest', key: key, version: t.version },
          html`<form method="dialog" data-cs-form="dlg" class="cs-dlg-form"><div class="cs-dlg-bar"><h2 id="cs-dlg-h">${cur ? 'Change the retester of ' + key : 'Send ' + key + ' for retest'}</h2><button type="button" class="icon-btn" data-cs="dlg-close" aria-label="Close">${IC.close}</button></div>
            <div class="cs-dlg-body"><p class="muted small">Who checks the fix? The ticket stays as it is and the customer sees no change until the retest passes.</p>
            ${pickerList(rows, cur)}
            <label class="field-label" for="cs-rt-note">Note for the tester <span class="req">Optional · team only, never sent to the customer</span></label>
            <textarea id="cs-rt-note" maxlength="2000" rows="3" placeholder="What you fixed and how to check it">${cur && t.retest.note ? t.retest.note : ''}</textarea>
            <div class="inline-error" id="cs-dlg-err" hidden></div></div>
            <div class="cs-dlg-foot"><button type="button" class="btn" data-cs="dlg-close">Cancel</button><button type="submit" class="btn primary">${cur ? 'Change retester' : 'Send for retest'}</button></div></form>`);
      }, function (e) { handleErr(e); });
    }
    function take(key) {
      var t = curTicket(key); if (!t) return;
      afterChange(API.assign(key, t.version, S.me.userId), key + ' is yours now.');
    }

    /* ---------- Dialogs: assign, reassign, bulk, duplicate, confirm ---------- */
    function openDlg(state, body) {
      S.dlg = state;
      setHTML(dlg, body);
      if (!dlg.open) dlg.showModal();
      var f = $('input:not([type=hidden]), textarea, select', dlg); if (f) f.focus();
    }
    function pickerList(rows, current) {
      if (!rows.length) return html`<p class="empty">No other active support members.</p>`;
      return html`<div class="cs-pick" role="radiogroup" aria-label="Members">${rows.map(function (a) {
        return html`<label class="cs-pick-row${raw(a.away ? ' away' : '')}"><input type="radio" name="cs-pick" value="${a.id}"${chk(a.id === current)}><span class="avatar">${initials(a.name)}</span>
          <span class="grow"><b>${a.name}</b><small>${L.ROLE[a.role] || a.role}</small></span><span class="cs-pick-meta">${a.open} open${a.breaching ? html` · <span class="cs-sla cs-sla-breach">${a.breaching} breaching</span>` : ''}${a.retest ? ' · ' + a.retest + ' to retest' : ''}${a.away ? html` · <span class="pill">Away</span>` : ''}</span></label>`;
      })}</div>`;
    }
    function openAssign(key, reassign) {
      var t = curTicket(key); if (!t) return;
      loadAgents(true).then(function (agents) {
        var rows = L.pickerRows(agents, { exclude: reassign && t.assignee ? t.assignee.id : null });
        openDlg({ kind: reassign ? 'reassign' : 'assign', key: key, version: t.version },
          html`<form method="dialog" data-cs-form="dlg" class="cs-dlg-form"><div class="cs-dlg-bar"><h2 id="cs-dlg-h">${reassign ? 'Reassign' : 'Assign'} ${key}</h2><button type="button" class="icon-btn" data-cs="dlg-close" aria-label="Close">${IC.close}</button></div>
            <div class="cs-dlg-body"><p class="muted small">${t.subject || ''}</p>${reassign && t.assignee ? html`<p class="small">Now with <b>${t.assignee.name || 'a former member'}</b>.</p>` : ''}
            ${pickerList(rows, null)}
            ${reassign ? html`<label class="field-label" for="cs-reason">Reason <span class="req">Required · team only, never sent to the customer</span></label><textarea id="cs-reason" maxlength="500" rows="3" required placeholder="Why it should move, so the next person has the context"></textarea>` : ''}
            <div class="inline-error" id="cs-dlg-err" hidden></div></div>
            <div class="cs-dlg-foot"><button type="button" class="btn" data-cs="dlg-close">Cancel</button><button type="submit" class="btn primary">${reassign ? 'Reassign' : 'Assign'}</button></div></form>`);
      }, function (e) { handleErr(e); });
    }
    function dlgError(msg) { var el = $('#cs-dlg-err', dlg); if (el) { el.textContent = msg; el.hidden = !msg; } }
    function submitDlg() {
      var st = S.dlg; if (!st) return;
      var picked = $('input[name="cs-pick"]:checked', dlg);
      var btn = $('[type=submit]', dlg);
      var done = function (p, msg) {
        if (btn) btn.disabled = true;
        p.then(function (res) {
          dlg.close(); S.dlg = null; if (msg) toast(typeof msg === 'function' ? msg(res) : msg);
          if (S.shown === 'ticket') loadTicket(); else { loadList(false, true); if (mode === 'admin' && L.isLead(S.me.role)) loadStats(); }
          pollBadges();
        }, function (e) {
          if (btn) btn.disabled = false;
          if (handleErr(e, true)) return;
          // Retest: the ticket moved meanwhile (stale version or state); reload it rather than retry blind.
          if (st.kind === 'retest' && e.status === 409) {
            dlg.close(); S.dlg = null; toast(e.code === 'conflict' ? L.conflictText(e) + ' Reloaded.' : e.message, true);
            if (S.shown === 'ticket') loadTicket(); else loadList(false, true);
            return;
          }
          dlgError(e.status === 409 && e.code === 'conflict' ? L.conflictText(e) : e.message);
        });
      };
      if (st.kind === 'assign' || st.kind === 'reassign') {
        if (!picked) { dlgError('Choose a member.'); return; }
        var name = picked.closest('label').querySelector('b').textContent;
        if (st.kind === 'assign') done(API.assign(st.key, st.version, picked.value), st.key + ' assigned to ' + name + '.');
        else {
          var reason = ($('#cs-reason', dlg).value || '').trim();
          if (!reason) { dlgError('Enter a reason. It stays with the team.'); $('#cs-reason', dlg).focus(); return; }
          done(API.reassign(st.key, st.version, picked.value, reason), st.key + ' reassigned to ' + name + '.');
        }
      } else if (st.kind === 'retest') {
        if (!picked) { dlgError('Choose who retests it.'); return; }
        var rn = picked.closest('label').querySelector('b').textContent;
        var rnote = ($('#cs-rt-note', dlg).value || '').trim();
        if (rnote.length > 2000) { dlgError('The note can be at most 2000 characters.'); return; }
        done(API.retest(st.key, st.version, picked.value, rnote || null), st.key + ' sent to ' + rn + ' for retest.');
      } else if (st.kind === 'duplicate') {
        var of = L.normKey($('#cs-dup', dlg).value);
        if (!of) { dlgError('Enter a ticket number such as CS-0040.'); return; }
        done(API.duplicate(st.key, st.version, of), st.key + ' closed as a duplicate of ' + of + '.');
      } else if (st.kind === 'confirm') {
        done(st.run(), st.ok);
      }
    }
    function bulkAssign() {
      var to = ($('#cs-bulk-to', root) || {}).value;
      if (!to) { toast('Choose a member to assign to.', true); return; }
      var items = Object.keys(S.list.selected).map(function (k) { return { key: k, version: S.list.selected[k] }; });
      var b = $('[data-cs="bulk-assign"]', root); if (b) b.disabled = true;
      API.bulkAssign(to, items).then(function (d) {
        var res = d.results || []; var ok = res.filter(function (x) { return x.ok; }).length;
        var failed = res.filter(function (x) { return !x.ok; });
        S.list.selected = {}; failed.forEach(function (x) { var t = curTicket(x.key); if (t) S.list.selected[x.key] = t.version; });
        toast('Assigned ' + ok + ' of ' + res.length + '.' + (failed.length ? ' ' + failed.map(function (x) { return x.key + (x.error === 'conflict' ? ' changed meanwhile' : ' (' + x.error + ')'); }).join(', ') + '. Check and try again.' : ''), failed.length > 0);
        loadList(false, true); loadStats(); pollBadges(); renderBulk();
      }, function (e) { if (b) b.disabled = false; handleErr(e); });
    }
    function confirmDlg(titleText, text, okLabel, run, ok, danger) {
      openDlg({ kind: 'confirm', run: run, ok: ok }, html`<form method="dialog" data-cs-form="dlg" class="cs-dlg-form"><div class="cs-dlg-bar"><h2 id="cs-dlg-h">${titleText}</h2><button type="button" class="icon-btn" data-cs="dlg-close" aria-label="Close">${IC.close}</button></div>
        <div class="cs-dlg-body"><p>${text}</p><div class="inline-error" id="cs-dlg-err" hidden></div></div>
        <div class="cs-dlg-foot"><button type="button" class="btn" data-cs="dlg-close">Cancel</button><button type="submit" class="btn primary${raw(danger ? ' danger' : '')}">${okLabel}</button></div></form>`);
    }

    /* ---------- Lightbox ---------- */
    function openLb(id, name) {
      setHTML(lb, html`<div class="cs-lb-bar"><span>${name || ''}</span><a class="icon-btn" href="${L.attachmentUrl(id)}" download aria-label="Download">${IC.download}</a><button type="button" class="icon-btn" data-cs="lb-close" aria-label="Close">${IC.close}</button></div><img src="${L.attachmentUrl(id)}" alt="${name || 'Screenshot'}">`);
      lb.showModal();
    }

    /* ---------- Settings: macros and SLA (leads, admins) ---------- */
    function showSettings() {
      S.shown = 'settings';
      setHTML(root, html`<div class="cs">${head('Canned replies and response times for the whole team.', 'settings')}<div data-r="macros"></div><div data-r="sla"></div></div>`);
      Promise.all([API.macros(), API.sla()]).then(function (r) { S.macros = r[0].macros || []; S.sla = r[1].policies || []; S.editMacro = null; renderMacros(); renderSla(); }, function (e) {
        if (!handleErr(e, true)) setHTML($('[data-r="macros"]', root), html`<div class="card error-box" role="alert"><p>${e.message}</p></div>`);
      });
    }
    function macroForm(m) {
      var a = (m && m.actions) || {};
      return html`<form class="cs-macro-form" data-cs-form="macro" data-v="${m ? m.id : ''}" novalidate>
        <label class="field-label" for="cs-m-title">Title</label><input type="text" id="cs-m-title" maxlength="100" required value="${m ? m.title : ''}">
        <label class="field-label" for="cs-m-body">Reply text</label><textarea id="cs-m-body" maxlength="4000" rows="5">${m ? m.body : ''}</textarea>
        <p class="hint">Placeholders: {{requester.first_name}}, {{requester.name}}, {{agent.first_name}}, {{ticket.key}}, {{workspace.name}}</p>
        <div class="ed-pair"><div><label class="field-label" for="cs-m-status">Then set status</label><select id="cs-m-status"><option value="">Keep</option>${['pending', 'on_hold', 'solved', 'open'].map(function (s) { return html`<option value="${s}"${sel(s, a.status)}>${L.STATUS[s]}</option>`; })}</select></div>
          <div><label class="field-label" for="cs-m-priority">Set priority (leads)</label><select id="cs-m-priority"><option value="">Keep</option>${L.PRIORITY_ORDER.map(function (p) { return html`<option value="${p}"${sel(p, a.priority)}>${L.PRIORITY[p]}</option>`; })}</select></div></div>
        <label class="field-label" for="cs-m-tags">Add tags</label><input type="text" id="cs-m-tags" value="${(a.tags || []).join(', ')}" placeholder="refund, billing">
        <div class="cs-row"><button type="submit" class="btn primary sm">${m ? 'Save macro' : 'Add macro'}</button>${m ? html`<button type="button" class="btn sm plain" data-cs="macro-cancel">Cancel</button>` : ''}</div></form>`;
    }
    function renderMacros() {
      var list = S.macros || [];
      setHTML($('[data-r="macros"]', root), html`<section class="card cs-set"><div class="card-head"><div><h2>Macros</h2><p>Canned replies with optional status, priority and tag changes.</p></div></div>
        <ul class="list">${list.length ? list.map(function (m) {
          if (S.editMacro === m.id) return html`<li class="cs-set-row">${macroForm(m)}</li>`;
          return html`<li class="cs-set-row"><div class="grow"><b>${m.title}</b><span class="cs-sub">${m.body.slice(0, 140)}${m.body.length > 140 ? '…' : ''}</span>
            <span class="cs-sub">Used ${plural(m.uses || 0, 'time')}${m.actions && (m.actions.status || m.actions.priority || (m.actions.tags || []).length) ? ' · also ' + macroActionText(m.actions) : ''}</span></div>
            <span class="cs-row"><button type="button" class="btn sm" data-cs="macro-edit" data-v="${m.id}">Edit</button><button type="button" class="btn sm plain danger" data-cs="macro-del" data-v="${m.id}">Delete</button></span></li>`;
        }) : html`<li class="empty">No macros yet.</li>`}</ul>
        ${S.editMacro === 'new' ? html`<div class="card-body">${macroForm(null)}</div>` : html`<div class="card-body"><button type="button" class="btn sm" data-cs="macro-new">New macro</button></div>`}</section>`);
    }
    function saveMacro(form) {
      var id = form.getAttribute('data-v');
      var tags = L.parseTags($('#cs-m-tags', form).value);
      if (tags.bad.length) { toast('Bad tag: ' + tags.bad.join(', '), true); return; }
      var actions = {}; var st = $('#cs-m-status', form).value; var pr = $('#cs-m-priority', form).value;
      if (st) actions.status = st; if (pr) actions.priority = pr; if (tags.tags.length) actions.tags = tags.tags;
      var m = { title: $('#cs-m-title', form).value.trim(), body: $('#cs-m-body', form).value, actions: actions };
      if (!m.title) { toast('Give the macro a title.', true); return; }
      (id ? API.editMacro(id, m) : API.createMacro(m)).then(function () { toast('Macro saved.'); return API.macros(); }).then(function (d) { if (d) { S.macros = d.macros || []; S.editMacro = null; renderMacros(); } }, function (e) { handleErr(e); });
    }
    function renderSla() {
      var p = S.sla || [];
      setHTML($('[data-r="sla"]', root), html`<section class="card cs-set"><div class="card-head"><div><h2>SLA response times</h2><p>Calendar time. Pending and On hold pause the clock. Changes apply to new tickets and priority changes.</p></div></div>
        <form data-cs-form="sla" class="card-body" novalidate><table class="cs-table"><thead><tr><th>Priority</th><th>First response (minutes)</th><th>Next response (minutes)</th></tr></thead><tbody>
        ${p.map(function (x) { return html`<tr><td>${priPill(x.priority)}</td><td><input type="number" min="1" max="100000" data-sla="${x.priority}" data-f="first" value="${x.firstResponseMin}" aria-label="${L.PRIORITY[x.priority]} first response in minutes"> <small class="faint">${L.fmtMinutes(x.firstResponseMin)}</small></td>
          <td><input type="number" min="1" max="100000" data-sla="${x.priority}" data-f="next" value="${x.nextResponseMin}" aria-label="${L.PRIORITY[x.priority]} next response in minutes"> <small class="faint">${L.fmtMinutes(x.nextResponseMin)}</small></td></tr>`; })}
        </tbody></table><div class="cs-row"><button type="submit" class="btn primary sm">Save response times</button></div></form></section>`);
    }
    function saveSla(form) {
      var by = {};
      $all('[data-sla]', form).forEach(function (i) { var k = i.getAttribute('data-sla'); by[k] = by[k] || { priority: k }; by[k][i.getAttribute('data-f') === 'first' ? 'firstResponseMin' : 'nextResponseMin'] = Number(i.value); });
      var policies = Object.keys(by).map(function (k) { return by[k]; });
      if (!policies.every(function (x) { return Number.isInteger(x.firstResponseMin) && x.firstResponseMin >= 1 && Number.isInteger(x.nextResponseMin) && x.nextResponseMin >= 1; })) { toast('Use whole minutes from 1 up.', true); return; }
      API.saveSla(policies).then(function (d) { S.sla = d.policies || policies; renderSla(); toast('Response times saved.'); }, function (e) { handleErr(e); });
    }

    /* ---------- Support team (admin) ---------- */
    function showTeam() {
      S.shown = 'team';
      setHTML(root, html`<div class="cs">${head('Who works customer tickets, their role, queues and two-step sign-in.', 'team')}<div data-r="team"></div></div>`);
      loadTeam();
    }
    function loadTeam() {
      return Promise.all([loadAgents(true), S.queues ? Promise.resolve() : API.queues().then(function (d) { S.queues = d.queues || []; })]).then(renderTeam, function (e) {
        if (!handleErr(e, true)) setHTML($('[data-r="team"]', root), html`<div class="card error-box" role="alert"><p>${e.message}</p></div>`);
      });
    }
    function renderTeam() {
      var r = $('[data-r="team"]', root); if (!r) return;
      var qs = S.queues || [];
      var agents = (S.agents || []).slice().sort(function (a, b) { return (b.active !== false) - (a.active !== false) || String(a.displayName).localeCompare(String(b.displayName)); });
      keepFocus(r, function () {
        setHTML(r, html`<section class="card cs-set"><div class="card-head"><div><h2>Add a member</h2><p>They need an approved Quality Hub account first. They set up two-step sign-in on their first visit.</p></div></div>
          <form class="card-body cs-add" data-cs-form="add-agent" novalidate>
            <div><label class="field-label" for="cs-a-email">Email</label><input type="text" id="cs-a-email" inputmode="email" autocomplete="off" required></div>
            <div><label class="field-label" for="cs-a-name">Name shown to customers</label><input type="text" id="cs-a-name" maxlength="80" placeholder="First name is shown: “Asha · Bodhinox Support”"></div>
            <div><label class="field-label" for="cs-a-role">Role</label><select id="cs-a-role"><option value="agent">Agent</option><option value="lead">Lead</option><option value="admin">Support admin</option></select></div>
            <fieldset class="cs-queues"><legend class="field-label">Queues</legend>${qs.map(function (q) { return html`<label class="check"><input type="checkbox" name="cs-a-q" value="${q.id}" checked>${q.name}</label>`; })}</fieldset>
            <button type="submit" class="btn primary sm">Add to support team</button></form></section>
          <section class="card cs-set"><div class="card-head"><div><h2>Support team</h2><p>Agents work their own tickets. Leads also assign, change priority and edit macros and SLA. Support admins also manage this list and the link.</p></div></div>
          <ul class="list">${agents.map(function (a) {
            var inactive = a.active === false;
            return html`<li class="cs-agent${raw(inactive ? ' inactive' : '')}"><span class="avatar">${initials(a.displayName)}</span>
              <div class="grow"><b>${a.displayName}</b><span class="cs-sub">${a.email || ''}${inactive ? ' · Removed' : ''}</span>
                <span class="cs-sub">${a.load ? a.load.open + ' open · ' + a.load.breaching + ' breaching · ' + (Number(a.load.retest) || 0) + ' to retest · ' + a.load.solvedWeek + ' solved this week' : ''}</span>
                <span class="cs-sub">Two-step sign-in: ${a.mfaEnrolled ? 'on' : 'not set up yet'}</span></div>
              <div class="cs-agent-ctl">
                <label><span class="sr-only">Role of ${a.displayName}</span><select data-cs-agent="role" data-v="${a.userId}"${raw(inactive ? ' disabled' : '')}>${['agent', 'lead', 'admin'].map(function (x) { return html`<option value="${x}"${sel(x, a.role)}>${L.ROLE[x]}</option>`; })}</select></label>
                <label class="check"><input type="checkbox" data-cs-agent="away" data-v="${a.userId}"${chk(a.away)}${raw(inactive ? ' disabled' : '')}>Away</label>
                <details class="cs-qdet"><summary>Queues (${(a.queues || []).length})</summary>${qs.map(function (q) { return html`<label class="check"><input type="checkbox" data-cs-agent="queue" data-v="${a.userId}" value="${q.id}"${chk((a.queues || []).indexOf(q.id) >= 0)}>${q.name}</label>`; })}</details>
                ${a.mfaEnrolled ? html`<button type="button" class="btn sm plain" data-cs="mfa-reset" data-v="${a.userId}">Reset two-step</button>` : ''}
                ${a.userId === S.me.userId ? '' : inactive ? html`<button type="button" class="btn sm" data-cs="agent-active" data-v="${a.userId}" data-on="1">Restore</button>` : html`<button type="button" class="btn sm plain danger" data-cs="agent-active" data-v="${a.userId}" data-on="0">Remove</button>`}
              </div></li>`;
          })}</ul></section>`);
      });
    }
    function editAgent(id, changes, msg) {
      return API.editAgent(id, changes).then(function () { if (msg) toast(msg); return loadTeam(); }, function (e) { handleErr(e); return loadTeam(); });
    }
    function addAgent(form) {
      var email = $('#cs-a-email', form).value.trim();
      if (!email) { toast('Enter their email.', true); return; }
      var b = { email: email, role: $('#cs-a-role', form).value, queueIds: $all('input[name="cs-a-q"]:checked', form).map(function (i) { return Number(i.value); }) };
      var nm = $('#cs-a-name', form).value.trim(); if (nm) b.displayName = nm;
      API.addAgent(b).then(function () { toast(email + ' added to the support team.'); loadTeam(); }, function (e) { handleErr(e); });
    }

    /* ---------- Link health (admin) ---------- */
    function showLink() {
      S.shown = 'link';
      setHTML(root, html`<div class="cs">${head('Delivery between this app and Bodhinox Chat. Failed events are never cleared on their own.', 'link')}<div data-r="link"></div></div>`);
      loadHealthPage();
    }
    function loadHealthPage(silent) {
      return API.linkHealth().then(function (h) { S.health = h; renderLink(); }, function (e) {
        if (!handleErr(e, true) && !silent) setHTML($('[data-r="link"]', root), html`<div class="card error-box" role="alert"><p>${e.message}</p></div>`);
      });
    }
    function renderLink() {
      var h = S.health; var r = $('[data-r="link"]', root); if (!h || !r) return;
      var on = function (b) { return b ? html`<span class="pill pass">On</span>` : html`<span class="pill fail">Off</span>`; };
      keepFocus(r, function () {
        setHTML(r, html`<div class="kpis cs-kpis">
          ${tile('Failed', h.outbox.failed, 'Needs a retry', null, h.outbox.failed > 0)}${tile('Waiting', h.outbox.pending, 'In the outbox')}${tile('Sent in 24 h', h.outbox.delivered24h, 'Delivered to chat')}</div>
          <section class="card cs-set"><div class="card-head"><div><h2>Connection</h2></div><button type="button" class="btn sm" data-cs="link-test">${IC.link}Test connection</button></div>
          <dl class="cs-dl card-body"><dt>From chat (inbound)</dt><dd>${on(h.inboundEnabled)} last event ${h.lastInAt ? timeTag(h.lastInAt) : 'never'}</dd>
            <dt>To chat (outbound)</dt><dd>${on(h.outboundEnabled)} last delivery ${h.lastOutAt ? timeTag(h.lastOutAt) : 'never'}</dd>
            <dt>Catch-up pull</dt><dd>${h.lastPullAt ? timeTag(h.lastPullAt) : 'never'}</dd></dl><p class="card-body hint" id="cs-link-test" aria-live="polite"></p></section>
          <section class="card cs-set"><div class="card-head"><div><h2>Not delivered</h2><p>Each was tried 8 times. Retry sends it again; chat ignores a repeat.</p></div></div>
          ${h.failed && h.failed.length ? html`<table class="cs-table"><thead><tr><th>Event</th><th>Ticket</th><th class="n">Attempts</th><th>Last error</th><th>Created</th><th></th></tr></thead><tbody>${h.failed.map(function (f) {
            return html`<tr><td class="mono">${f.kind}</td><td>${f.ticketKey ? html`<a href="${ticketHref(f.ticketKey)}" data-cs-nav>${f.ticketKey}</a>` : '–'}</td><td class="n">${f.attempts}</td><td class="small">${f.lastError || '–'}</td><td>${timeTag(f.createdAt)}</td><td><button type="button" class="btn sm" data-cs="retry" data-v="${f.eventId}">Retry</button></td></tr>`;
          })}</tbody></table>` : html`<p class="empty">Everything was delivered.</p>`}</section>`);
      });
    }

    /* ---------- Events ---------- */
    function onClick(e) {
      var nav = e.target.closest('a[data-cs-nav]');
      if (nav && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
        e.preventDefault(); if (dlg.open) dlg.close(); navTo(nav.getAttribute('href')); return;
      }
      var el = e.target.closest('[data-cs]'); if (!el || el.disabled) return;
      var act = el.getAttribute('data-cs'); var key = el.getAttribute('data-key'); var v = el.getAttribute('data-v');
      switch (act) {
        case 'reinit': S.gate = 'loading'; render(); init().then(render); break;
        case 'enrol-start': enrolStart(); break;
        case 'key-copy': copy(S.enrol ? S.enrol.secret : ''); break;
        case 'codes-copy': copy((S.recovery || []).join('\n')); break;
        case 'codes-dl': downloadText('bodhinox-support-recovery-codes.txt', L.recoveryText(S.recovery, S.me && S.me.displayName)); break;
        case 'codes-done': S.recovery = null; S.gate = 'ready'; S.mfa.enrolled = true; S.mfa.fresh = true; render(); pollBadges(); break;
        case 'toggle-recovery': S.useRecovery = !S.useRecovery; render(); break;
        case 'reload-list': S.list.items = null; loadList(false); break;
        case 'reload-ticket': S.tk.banner = null; S.tk.stale = null; loadTicket(); break;
        case 'more': loadList(true); break;
        case 'view': setView(v); break;
        case 'filter-status': S.list.status = v; var fs = $('#cs-f-status', root); if (fs) fs.value = v; setView('all'); break;
        case 'by-member': S.list.member = v; setView('by_member'); break;
        case 'nav': navTo(v); break;
        case 'assign': openAssign(key, false); break;
        case 'reassign': openAssign(key, true); break;
        case 'take': take(key); break;
        case 'retest': openRetest(key); break;
        case 'rt-pass': S.tk.rt = { mode: 'pass', text: S.tk.rt.mode === 'pass' && S.tk.rt.text ? S.tk.rt.text : L.RETEST_PASS_REPLY }; renderCompose(); focusSoon('#cs-rt-text'); break;
        case 'rt-fail': S.tk.rt = { mode: 'fail', text: S.tk.rt.mode === 'fail' ? S.tk.rt.text : '' }; renderCompose(); focusSoon('#cs-rt-text'); break;
        case 'rt-back': S.tk.rt = { mode: '', text: '' }; renderCompose(); break;
        case 'sel-all': (S.list.items || []).forEach(function (t) { if (el.checked) S.list.selected[t.key] = t.version; else delete S.list.selected[t.key]; }); renderTable(); renderBulk(); break;
        case 'sel': if (el.checked) S.list.selected[key] = (curTicket(key) || {}).version; else delete S.list.selected[key]; renderBulk(); var all = $('[data-cs="sel-all"]', root); if (all) all.checked = (S.list.items || []).every(function (t) { return S.list.selected[t.key] !== undefined; }); break;
        case 'bulk-assign': bulkAssign(); break;
        case 'bulk-clear': S.list.selected = {}; renderTable(); renderBulk(); break;
        case 'dlg-close': dlg.close(); S.dlg = null; break;
        case 'lb': openLb(v, el.getAttribute('data-name')); break;
        case 'copy-text': copy(v || ''); break;
        case 'copy-brief': if (S.tk.data) copy(L.buildBrief(S.tk.data, { origin: location.origin, note: v ? Number(v) : 0 }), v ? 'Copied note ' + v + ' for Claude.' : 'Copied the brief for Claude.'); break;
        case 'retry': el.disabled = true; retry(v); break;
        case 'save-tags': saveTags(); break;
        case 'toggle-views': S.tk.showViews = !S.tk.showViews; renderSide(); break;
        case 'duplicate':
          var t = S.tk.data.ticket;
          openDlg({ kind: 'duplicate', key: t.key, version: t.version }, html`<form method="dialog" data-cs-form="dlg" class="cs-dlg-form"><div class="cs-dlg-bar"><h2 id="cs-dlg-h">Close ${t.key} as a duplicate</h2><button type="button" class="icon-btn" data-cs="dlg-close" aria-label="Close">${IC.close}</button></div>
            <div class="cs-dlg-body"><label class="field-label" for="cs-dup">Original ticket from the same workspace</label><input type="text" id="cs-dup" placeholder="CS-0040" autocomplete="off"><p class="hint">This ticket closes. The customer is told it is resolved.</p><div class="inline-error" id="cs-dlg-err" hidden></div></div>
            <div class="cs-dlg-foot"><button type="button" class="btn" data-cs="dlg-close">Cancel</button><button type="submit" class="btn primary">Close as duplicate</button></div></form>`);
          break;
        case 'macro-new': S.editMacro = 'new'; renderMacros(); focusSoon('#cs-m-title'); break;
        case 'macro-edit': S.editMacro = v; renderMacros(); focusSoon('#cs-m-title'); break;
        case 'macro-cancel': S.editMacro = null; renderMacros(); break;
        case 'macro-del':
          var m = (S.macros || []).filter(function (x) { return x.id === v; })[0];
          confirmDlg('Delete macro', 'Delete “' + (m ? m.title : 'this macro') + '” for the whole team?', 'Delete', function () {
            return API.deleteMacro(v).then(function () { return API.macros(); }).then(function (d) { S.macros = d.macros || []; renderMacros(); });
          }, 'Macro deleted.', true);
          break;
        case 'mfa-reset':
          confirmDlg('Reset two-step sign-in', 'They will set up two-step sign-in again on their next visit and are signed out of customer tickets now.', 'Reset', function () {
            return API.resetAgentMfa(v).then(loadTeam);
          }, 'Two-step sign-in reset.', true);
          break;
        case 'agent-active':
          var on = el.getAttribute('data-on') === '1';
          if (on) editAgent(v, { active: true }, 'Restored to the support team.');
          else confirmDlg('Remove from support', 'They lose access to customer tickets now. Their tickets stay assigned until you reassign them.', 'Remove', function () {
            return API.editAgent(v, { active: false }).then(loadTeam);
          }, 'Removed from the support team.', true);
          break;
        case 'link-test':
          el.disabled = true;
          API.linkTest().then(function (r) {
            el.disabled = false; var out = $('#cs-link-test', root);
            if (out) out.textContent = r.ok ? 'Bodhinox Chat answered (HTTP ' + r.status + ').' : 'No good answer: ' + (r.status ? 'HTTP ' + r.status : r.error || 'error') + '.';
            loadHealthPage(true);
          }, function (er) { el.disabled = false; handleErr(er); });
          break;
      }
    }
    function setView(v) {
      var LS = S.list; LS.view = v; LS.items = null; LS.selected = {};
      var seg = $('#cs-views', root); if (seg) setHTML(seg, viewsSeg());
      var mw = $('#cs-member-wrap', root); if (mw) mw.hidden = !memberFilterOn(v);
      renderBulk(); loadList(false); markSeen();
    }
    var debounceT = {};
    function debounce(k, fn, ms) { clearTimeout(debounceT[k]); debounceT[k] = setTimeout(fn, ms); }
    function onInput(e) {
      var t = e.target;
      if (t.id === 'cs-q') { S.list.q = t.value; debounce('q', function () { S.list.items = null; loadList(false); }, 300); }
      else if (t.id === 'cs-f-tag') { S.list.tag = t.value; debounce('tag', function () { loadList(false); }, 400); }
      else if (t.id === 'cs-text') { S.tk.composer.text = t.value; var c = $('#cs-count', root); if (c) c.textContent = t.value.length + ' / 4000'; }
      else if (t.id === 'cs-rt-text') { S.tk.rt.text = t.value; var rc = $('#cs-rt-count', root); if (rc) rc.textContent = t.value.length + ' / ' + (S.tk.rt.mode === 'pass' ? 4000 : 2000); }
      else if (t.id === 'cs-code') mfaError('');
    }
    function onChange(e) {
      var t = e.target;
      if (t.name === 'cs-view') { setView(t.value); return; }
      var f = t.getAttribute('data-cs-f');
      if (f && f !== 'q' && f !== 'tag') { S.list[f] = t.value; S.list.items = null; loadList(false); return; }
      if (t.name === 'cs-ctab') { S.tk.composer.tab = t.value; var ta = $('#cs-text', root); if (ta) S.tk.composer.text = ta.value; renderCompose(); focusSoon('#cs-text'); return; }
      if (t.id === 'cs-macro') { var id = t.value; t.value = ''; applyMacro(id); return; }
      if (t.id === 'cs-send-status') { S.tk.composer.status = t.value; return; }
      if (t.id === 'cs-p-status') { setProp('status', t.value); return; }
      if (t.id === 'cs-p-priority') { setProp('priority', t.value); return; }
      if (t.id === 'cs-p-queue') { setProp('queue', t.value); return; }
      if (t.id === 'cs-codes-ok') { var b = $('#cs-codes-done', root); if (b) b.disabled = !t.checked; return; }
      if (t.getAttribute('data-cs') === 'away') {
        var away = t.checked;
        API.setAway(away).then(function () { S.me.away = away; var s = t.parentNode.querySelector('span'); if (s) s.textContent = away ? 'Away' : 'Available'; toast(away ? 'You are away. New tickets skip you.' : 'You are available.'); }, function (er) { t.checked = !away; handleErr(er); });
        return;
      }
      var ag = t.getAttribute('data-cs-agent');
      if (ag) {
        var uid = t.getAttribute('data-v');
        if (ag === 'role') editAgent(uid, { role: t.value }, 'Role changed.');
        else if (ag === 'away') editAgent(uid, { away: t.checked }, t.checked ? 'Marked away.' : 'Marked available.');
        else if (ag === 'queue') editAgent(uid, { queueIds: $all('input[data-cs-agent="queue"][data-v="' + uid + '"]:checked', root).map(function (i) { return Number(i.value); }) }, 'Queues saved.');
      }
    }
    function onSubmit(e) {
      var f = e.target.getAttribute('data-cs-form'); if (!f) return;
      e.preventDefault();
      if (f === 'enrol-confirm') enrolConfirm();
      else if (f === 'verify') verify();
      else if (f === 'send') send(e.target.getAttribute('data-v') === 'note');
      else if (f === 'retest-result') submitRetestResult(e.target.getAttribute('data-v'));
      else if (f === 'dlg') submitDlg();
      else if (f === 'macro') saveMacro(e.target);
      else if (f === 'sla') saveSla(e.target);
      else if (f === 'add-agent') addAgent(e.target);
    }
    function onKey(e) {
      if (e.target && e.target.id === 'cs-text' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); var f = e.target.closest('form'); send(!!f && f.getAttribute('data-v') === 'note'); }
    }

    return {
      show: show, start: start, init: init, refresh: function () { tick(); return Promise.resolve(); },
      isMember: function () { return S.member; }, me: function () { return S.me; }
    };
  }

  return {
    create: create, testCaseChip: function (id) { return val(testCaseChip(id)); }, testCaseCard: function (d) { return val(testCaseCard(d)); },
    retestBanner: function (t) { return val(retestBanner(t)); }, retestPanel: function (t, rt) { return val(retestPanel(t, rt)); }
  };
})();
