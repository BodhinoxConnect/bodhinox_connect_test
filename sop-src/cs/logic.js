/* Customer tickets: pure helpers shared by the admin module (/admin) and the team page (/support).
 * No DOM and no network here, so test/cs-ui.test.js runs them in node. The build inlines this file
 * (with qr.js, api.js and ui.js) into both pages; it defines one global, CSL. */
var CSL = (function () {
  'use strict';

  var STATUS = { new: 'New', open: 'Open', pending: 'Pending', on_hold: 'On hold', solved: 'Solved', closed: 'Closed' };
  var STATUS_ORDER = ['new', 'open', 'pending', 'on_hold', 'solved', 'closed'];
  var OPEN_STATUSES = ['new', 'open', 'pending', 'on_hold'];
  var PRIORITY = { urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low' };
  var PRIORITY_ORDER = ['urgent', 'high', 'normal', 'low'];
  var ROLE = { agent: 'Agent', lead: 'Lead', admin: 'Support admin' };
  var TOPIC = { question: 'Question', broken: "Something's broken", billing: 'Billing', idea: 'Idea' };
  var CONSOLE_ORIGIN = 'https://app.bodhinoxconnect.in';

  // Saved views. Admin module (leads and admins) and the team page (agents; leads get two more).
  var ADMIN_VIEWS = [['unassigned', 'Unassigned'], ['all_open', 'All open'], ['breaching', 'Breaching'], ['pending', 'Pending'], ['retest', 'Retest'], ['solved', 'Solved'], ['by_member', 'By member'], ['all', 'All']];
  var TEAM_VIEWS = [['mine', 'My tickets'], ['retest', 'Retest'], ['unassigned', 'Unassigned in my queues'], ['solved_by_me', 'Solved by me']];
  var TEAM_LEAD_VIEWS = TEAM_VIEWS.concat([['all_open', 'All open'], ['breaching', 'Breaching']]);

  function viewsFor(mode, role) {
    if (mode === 'admin') return ADMIN_VIEWS;
    return role === 'agent' ? TEAM_VIEWS : TEAM_LEAD_VIEWS;
  }
  function defaultView(mode) { return mode === 'admin' ? 'unassigned' : 'mine'; }
  function isLead(role) { return role === 'lead' || role === 'admin'; }

  // Query string for GET /api/cs/tickets from the list state. Empty values are left out.
  var FILTER_KEYS = ['status', 'priority', 'queue', 'assignee', 'workspace', 'tag', 'from', 'to', 'q'];
  function listQuery(st) {
    var p = [];
    var add = function (k, v) { if (v !== undefined && v !== null && String(v).trim() !== '') p.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v).trim())); };
    add('view', st.view);
    // by_member needs a member; the retest view takes one optionally (a lead's filter; the server ignores it for agents).
    if (st.view === 'by_member' || st.view === 'retest') add('member', st.member);
    FILTER_KEYS.forEach(function (k) { add(k, st[k]); });
    if (st.cursor) add('cursor', st.cursor);
    return p.length ? '?' + p.join('&') : '';
  }
  // The by_member view needs a member before it can load.
  function listReady(st) { return st.view !== 'by_member' || !!st.member; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // "45m", "3h 20m", "2d 4h". Rounds down to minutes; under a minute is "<1m".
  function fmtDuration(ms) {
    ms = Math.abs(Number(ms) || 0);
    var m = Math.floor(ms / 60000);
    if (m < 1) return '<1m';
    if (m < 60) return m + 'm';
    var h = Math.floor(m / 60); var mm = m % 60;
    if (h < 24) return mm ? h + 'h ' + mm + 'm' : h + 'h';
    var d = Math.floor(h / 24); var hh = h % 24;
    return hh ? d + 'd ' + hh + 'h' : d + 'd';
  }
  // Minutes as policy text: 60 -> "1h", 1440 -> "1d", 90 -> "1h 30m".
  function fmtMinutes(min) { return fmtDuration(Number(min) * 60000); }

  // The SLA chip of a ticket: { text, tone: 'breach'|'soon'|'ok'|'paused'|'' }. `now` is a ms timestamp.
  var SOON_MS = 60 * 60 * 1000;
  function slaChip(t, now) {
    if (!t) return { text: '', tone: '' };
    if (t.status === 'pending' || t.status === 'on_hold') return { text: 'Paused', tone: 'paused' };
    if (t.status === 'solved' || t.status === 'closed') return { text: '', tone: '' };
    var due = t.sla && t.sla.dueAt ? Date.parse(t.sla.dueAt) : NaN;
    if (isNaN(due)) return { text: '', tone: '' };
    var left = due - now;
    if (left <= 0 || (t.sla && t.sla.breaching)) return { text: 'Breached ' + fmtDuration(now - due), tone: 'breach' };
    return { text: 'Due in ' + fmtDuration(left), tone: left <= SOON_MS ? 'soon' : 'ok' };
  }

  function fmtSize(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10 * 1024 ? 1 : 0).replace(/\.0$/, '') + ' KB';
    return (b / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
  }
  var IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  function isImage(f) { return !!f && IMAGE_MIMES.indexOf(f.mime) >= 0; }
  function fileKind(f) {
    var m = (f && f.mime) || '';
    if (IMAGE_MIMES.indexOf(m) >= 0) return 'image';
    if (m === 'application/pdf') return 'pdf';
    if (m.indexOf('video/') === 0) return 'video';
    if (/spreadsheet|csv/.test(m)) return 'sheet';
    if (/wordprocessing/.test(m)) return 'doc';
    if (m.indexOf('text/') === 0 || m === 'application/json') return 'text';
    return 'file';
  }
  // Every file is "Not scanned" in R1 (malware scanning is R2); a clean scan drops the badge.
  function scanBadge(f) {
    var s = f && f.scanState;
    if (s === 'clean') return '';
    if (s === 'infected') return 'Blocked: infected';
    return 'Not scanned';
  }
  function attachmentUrl(id) { return '/api/cs/attachments/' + encodeURIComponent(String(id)); }

  // The element an annotation points at, as a monospace chip: <button/>, <a role="tab"/>.
  function elementChip(el) {
    var tag = el && typeof el.tag === 'string' ? el.tag.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) : '';
    if (!tag) tag = 'element';
    var role = el && typeof el.role === 'string' ? el.role.replace(/[^a-z-]/gi, '').slice(0, 30) : '';
    return '<' + tag + (role && role !== tag ? ' role="' + role + '"' : '') + '/>';
  }
  // A page path for display: no query string or hash, at most 200 characters.
  function safePath(p) {
    if (typeof p !== 'string' || !p) return '';
    var s = p.split('#')[0].split('?')[0];
    return s.length > 200 ? s.slice(0, 199) + '…' : s;
  }
  // Annotations on a message, normalised; anything malformed is dropped.
  function annotationsOf(m) {
    var a = m && m.annotations;
    if (!Array.isArray(a)) return [];
    return a.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      var el = x.element && typeof x.element === 'object' ? x.element : {};
      return {
        id: String(x.id || ''), path: safePath(x.path), chip: elementChip(el),
        role: typeof el.role === 'string' ? el.role.replace(/[^a-z-]/gi, '').slice(0, 30) : '',
        label: typeof el.label === 'string' ? el.label.slice(0, 120) : '',
        note: typeof x.note === 'string' ? x.note : '', selector: typeof x.selector === 'string' ? x.selector.slice(0, 300) : '',
        viewport: x.viewport && typeof x.viewport === 'object' ? x.viewport : null,
        screenshotId: typeof x.screenshot_id === 'string' && x.screenshot_id ? x.screenshot_id : (typeof x.screenshotId === 'string' ? x.screenshotId : ''),
        capturedAt: typeof x.captured_at === 'string' ? x.captured_at : (typeof x.capturedAt === 'string' ? x.capturedAt : ''),
        testCase: testCaseIdOf(x.test_case && x.test_case.id),
        loc: locationOf(x)
      };
    });
  }
  function viewportText(v) {
    if (!v) return '';
    var w = Number(v.w !== undefined ? v.w : v.width); var h = Number(v.h !== undefined ? v.h : v.height);
    return w && h ? w + ' × ' + h : '';
  }

  // The location fields of a note (support-link/v1, cleaned by the server; re-checked here so an odd
  // stored value never breaks the page). Missing parts come back empty.
  function strOr(v, max) { return typeof v === 'string' && v ? v.slice(0, max) : ''; }
  function strList(v, n, max) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x; }).slice(0, n).map(function (x) { return x.slice(0, max); }) : []; }
  function objOr(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function locationOf(x) {
    var l = objOr(x.location); var k = objOr(x.locator); var p = objOr(x.page); var r = objOr(x.report);
    var q = objOr(l.query); var query = [];
    Object.keys(q).slice(0, 6).forEach(function (key) { if (typeof q[key] === 'string' && q[key]) query.push([key.slice(0, 20), q[key].slice(0, 40)]); });
    var errors = (Array.isArray(x.errors) ? x.errors : []).filter(function (e) { return e && (e.type === 'network' || e.type === 'console'); }).slice(-10).map(function (e) {
      return e.type === 'network'
        ? { type: 'network', at: strOr(e.at, 40), method: strOr(e.method, 10), route: strOr(e.route, 160), status: Number.isInteger(e.status) ? e.status : null }
        : { type: 'console', at: strOr(e.at, 40), name: strOr(e.name, 60) || 'Error', source: strOr(e.source, 160) };
    });
    return {
      area: strOr(l.area, 80), crumbs: strList(l.crumbs, 8, 60), files: strList(l.files, 5, 160), route: strOr(l.route, 160), query: query,
      tab: strOr(l.tab, 60), dialog: strOr(l.dialog, 80),
      locator: { testid: strOr(k.testid, 80), areaPath: strOr(k.areaPath, 300), role: strOr(k.role, 30), name: strOr(k.name, 80) },
      page: { build: strOr(p.build, 40), theme: strOr(p.theme, 10), locale: strOr(p.locale, 10), device: strOr(p.device, 10), role: strOr(p.role, 20) },
      errors: errors,
      report: { kind: REPORT_KIND[r.kind] ? r.kind : '', did: strOr(r.did, 500), expected: strOr(r.expected, 500), happened: strOr(r.happened, 500) }
    };
  }
  var REPORT_KIND = { bug: 'Bug', idea: 'Idea', question: 'Question' };
  function hasLocation(a) {
    var l = a && a.loc; if (!l) return false;
    return !!(l.area || l.crumbs.length || l.files.length || l.route || l.tab || l.dialog || l.errors.length || l.report.kind || l.report.did || l.report.expected || l.report.happened ||
      l.locator.testid || l.locator.areaPath || l.locator.name || l.page.build || l.page.device);
  }
  function crumbsText(l) { return l && l.crumbs ? l.crumbs.join(' › ') : ''; }
  function queryText(l) { return l && l.query && l.query.length ? '?' + l.query.map(function (kv) { return kv[0] + '=' + kv[1]; }).join('&') : ''; }
  // "POST /api/contacts/[id]/tags → 500" or "TypeError @ src/app/page.tsx:120".
  function errorText(e) {
    if (!e) return '';
    if (e.type === 'network') return (e.method || 'GET') + ' ' + (e.route || '/') + ' → ' + (e.status === null || e.status === undefined ? '?' : e.status);
    return (e.name || 'Error') + (e.source ? ' @ ' + e.source : '');
  }
  function timeOfDay(iso) { var m = /T(\d{2}:\d{2}:\d{2})/.exec(String(iso || '')); return m ? m[1] + ' UTC' : ''; }
  function pageText(pg) { return pg ? [pg.device, pg.theme, pg.locale].filter(Boolean).join('/') : ''; }

  // Every note on the ticket in thread order, numbered from 1. Internal notes never carry annotations,
  // and only customer-visible messages are read.
  function notesOf(messages) {
    var out = [];
    (messages || []).forEach(function (m) {
      if (!m || m.kind === 'internal' || m.kind === 'system') return;
      annotationsOf(m).forEach(function (a) { out.push({ n: out.length + 1, message: m, a: a }); });
    });
    return out;
  }

  // Quality Hub test cases (support-link/v1 annotation test_case; the server sends the brief in
  // d.testCases). An id that fails the pattern is ignored.
  var TEST_CASE_RE = /^[A-Z]{2,5}-[A-Z0-9]{2,12}-\d{2,3}$/;
  function testCaseIdOf(v) { return typeof v === 'string' && TEST_CASE_RE.test(v) ? v : ''; }
  // { id, unknown: true } or the brief { id, moduleTitle, areaTitle, title, severity, goal, pre, steps, expected }.
  function testCaseOf(d, id) {
    var m = d && d.testCases && typeof d.testCases === 'object' ? d.testCases[id] : null;
    if (!id) return null;
    if (!m || m.unknown || typeof m.title !== 'string') return { id: id, unknown: true };
    return m;
  }
  // The guide's page for one test (the Quality Hub opens #<test id>).
  function testCaseHref(id) { return '/#' + encodeURIComponent(String(id || '')); }
  // The markdown block of one test case for the brief, as lines.
  function testCaseLines(d, id) {
    var tc = testCaseOf(d, id);
    if (!tc) return [];
    if (tc.unknown) return ['Test case ' + md(id) + ': not found in the Quality Hub'];
    var out = ['## Test case ' + md(tc.id) + ': ' + md(tc.title)];
    out.push('Module: ' + md(tc.moduleTitle) + (tc.areaTitle ? ' › ' + md(tc.areaTitle) : '') + (tc.severity ? ' · Severity: ' + md(tc.severity) : ''));
    if (tc.goal) out.push('Goal: ' + md(tc.goal));
    var pre = Array.isArray(tc.pre) ? tc.pre.map(md).filter(Boolean) : [];
    if (pre.length) out.push('Before you start: ' + pre.join('; '));
    var steps = Array.isArray(tc.steps) ? tc.steps.filter(function (x) { return x && (x.do || x.see); }) : [];
    if (steps.length) {
      out.push('Steps:');
      steps.forEach(function (x, i) { out.push((i + 1) + '. ' + md(x.do) + (x.see ? ' → ' + md(x.see) : '')); });
    }
    var exp = Array.isArray(tc.expected) ? tc.expected.map(md).filter(Boolean) : [];
    if (exp.length) {
      out.push('Expected:');
      exp.forEach(function (e) { out.push('- ' + e); });
    }
    out.push('Compare the bug above with this test case before fixing: say whether the app breaks the expected result, or the test case is out of date.');
    return out;
  }

  // "Copy for Claude": a markdown brief of the ticket (docs/support-link-v1.md, "Copy for Claude").
  // d = GET /api/cs/tickets/:key; opts.origin makes the screenshot links absolute; opts.note (1-based)
  // limits the notes to one. No requester name or email; internal notes are never included.
  var TOPIC_KIND = { broken: 'bug', idea: 'idea', question: 'question', billing: 'billing' };
  function md(s) { return String(s === null || s === undefined ? '' : s).replace(/`/g, "'").replace(/[\r\n]+/g, ' ').trim(); }
  function buildBrief(d, opts) {
    opts = opts || {};
    var t = (d && d.ticket) || {}; var ws = d && d.workspace; var rq = d && d.requester; var ctx = (d && d.context) || {};
    var notes = notesOf(d && d.messages);
    var firstReport = notes.filter(function (x) { return x.a.loc.report.kind; })[0];
    var firstPage = notes.filter(function (x) { return x.a.loc.page.build || x.a.loc.page.device; })[0];
    var kind = firstReport ? firstReport.a.loc.report.kind : (TOPIC_KIND[t.topic] || t.topic || 'question');
    var pg = firstPage ? firstPage.a.loc.page : {};
    var lines = [];
    lines.push('# ' + md(t.key) + ' · ' + (md(t.subject) || '(no subject)') + '   (' + [kind, PRIORITY[t.priority] || t.priority, STATUS[t.status] || t.status].filter(Boolean).map(md).join(' · ') + ')');
    var meta = [];
    meta.push('Workspace: ' + (ws && ws.name ? md(ws.name) + (ws.plan ? ' (' + md(ws.plan) + ')' : '') : 'unknown'));
    meta.push('Requester role: ' + md(pg.role || (rq && rq.role) || 'unknown'));
    meta.push('Build: ' + md(pg.build || ctx.build || 'unknown'));
    var dev = pageText(pg); if (dev) meta.push(md(dev));
    lines.push(meta.join(' · '));
    var files = {};
    ((d && d.messages) || []).forEach(function (m) { (m.attachments || []).forEach(function (f) { files[f.id] = f; }); });
    ((d && d.attachments) || []).forEach(function (f) { files[f.id] = f; });
    notes.filter(function (x) { return !opts.note || x.n === opts.note; }).forEach(function (x) {
      var a = x.a; var l = a.loc;
      lines.push('');
      lines.push('## Note ' + x.n + ': ' + (md(crumbsText(l)) || md(a.label) || md(a.path) || 'Page note'));
      var bits = [];
      if (l.area) bits.push('Area: `' + md(l.area) + '`');
      if (l.files.length) bits.push('Files: ' + l.files.map(function (f) { return '`' + md(f) + '`'; }).join(', '));
      if (bits.length) lines.push('- ' + bits.join(' · '));
      bits = [];
      var route = l.route || a.path;
      if (route) bits.push('Route: `' + md(route) + '`' + (l.query.length ? ' ' + md(queryText(l)) : ''));
      if (l.tab) bits.push('Tab: ' + md(l.tab));
      if (l.dialog) bits.push('Dialog: ' + md(l.dialog));
      if (bits.length) lines.push('- ' + bits.join(' · '));
      var k = l.locator; var role = k.role || a.role || ''; var name = k.name || a.label;
      var el = [];
      if (role || name) el.push(md([role, name ? '"' + md(name) + '"' : ''].filter(Boolean).join(' ')));
      if (k.testid) el.push('testid `' + md(k.testid) + '`');
      if (k.areaPath) el.push('path `' + md(k.areaPath) + '`');
      var elLine = el.join(' · ');
      if (a.selector) elLine += (elLine ? ' ' : '') + '(fallback selector `' + md(a.selector) + '`)';
      if (elLine) lines.push('- Element: ' + elLine);
      if (a.note) lines.push('- Note: ' + md(a.note));
      var r = l.report; var rep = [];
      if (r.did) rep.push('Did: ' + md(r.did));
      if (r.expected) rep.push('Expected: ' + md(r.expected));
      if (r.happened) rep.push('Happened: ' + md(r.happened));
      if (rep.length) lines.push('- ' + rep.join(' / '));
      if (l.errors.length) {
        lines.push('- Errors (last 5 min): ' + l.errors.map(function (e) {
          if (e.type === 'network') return '`' + md(errorText(e)) + '`' + (timeOfDay(e.at) ? ' at ' + timeOfDay(e.at) : '');
          return '`' + md(e.name) + '`' + (e.source ? ' at `' + md(e.source) + '`' : (timeOfDay(e.at) ? ' at ' + timeOfDay(e.at) : ''));
        }).join('; '));
      }
      if (a.screenshotId && files[a.screenshotId]) lines.push('- Screenshot: ' + (opts.origin || '') + attachmentUrl(a.screenshotId));
      if (a.testCase) { lines.push(''); testCaseLines(d, a.testCase).forEach(function (s) { lines.push(s); }); }
    });
    // The ticket's test case once, when no note carries one.
    var ticketTest = testCaseIdOf(t.testId);
    if (ticketTest && !notes.some(function (x) { return x.a.testCase; })) {
      lines.push('');
      testCaseLines(d, ticketTest).forEach(function (s) { lines.push(s); });
    }
    lines.push('');
    lines.push('## Customer messages');
    var thread = ((d && d.messages) || []).filter(function (m) { return m && (m.kind === 'customer' || m.kind === 'khaga' || m.kind === 'public'); })
      .slice().sort(function (x, y) { return String(x.occurredAt || '').localeCompare(String(y.occurredAt || '')); });
    if (!thread.length) lines.push('(none)');
    thread.forEach(function (m) {
      var who = m.kind === 'customer' ? 'Customer' : m.kind === 'khaga' ? 'Khaga' : 'Support';
      var body = String(m.body || '').replace(/\r\n?/g, '\n').trim();
      lines.push('- **' + who + '** ' + (m.occurredAt || '') + ': ' + (body ? body.replace(/\n/g, '\n  ') : '(no text)'));
    });
    return lines.join('\n') + '\n';
  }

  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
  function personName(p, fallback) { return p && p.name ? p.name : (fallback || 'Former member'); }

  // One timeline line for a cs_events row (no message text ever reaches the timeline).
  // nameOf(userId) names the retester of a `retest` event (its detail holds only the id); optional.
  function eventText(e, nameOf) {
    var who = e.actor && e.actor.name ? e.actor.name : (e.actor ? 'Former member' : 'System');
    var d = e.detail && typeof e.detail === 'object' ? e.detail : {};
    var to = e.toName || (e.to ? 'a former member' : 'nobody');
    switch (e.kind) {
      case 'created': return 'Ticket created from Khaga Support' + (d.topic && TOPIC[d.topic] ? ' · ' + TOPIC[d.topic] : '');
      case 'follow_up':
        if (d.follow_up_of) return 'Follow-up of CS-' + pad4(d.follow_up_of) + ' (the customer wrote after it closed)';
        return d.follow_up ? 'Customer wrote again; follow-up CS-' + pad4(d.follow_up) + ' opened' : 'Follow-up ticket';
      case 'assign': return e.to ? who + ' assigned it to ' + to : who + ' unassigned it';
      case 'reassign': return who + ' reassigned it from ' + (e.fromName || 'nobody') + ' to ' + to + (d.reason ? ' · Reason: ' + d.reason : '');
      case 'status': return (e.actor ? who : (d.auto ? 'Auto-close' : 'Customer')) + ' changed status ' + (STATUS[e.from] || e.from || '') + ' → ' + (STATUS[e.to] || e.to || '');
      case 'priority': return who + ' changed priority ' + (PRIORITY[e.from] || e.from) + ' → ' + (PRIORITY[e.to] || e.to);
      case 'queue': return who + ' moved it to the ' + (d.queue || 'other') + ' queue';
      case 'tags': {
        var parts = [];
        if (Array.isArray(d.added) && d.added.length) parts.push('added ' + d.added.join(', '));
        if (Array.isArray(d.removed) && d.removed.length) parts.push('removed ' + d.removed.join(', '));
        return who + ' ' + (parts.join('; ') || 'changed tags');
      }
      case 'reply': return who + ' replied to the customer';
      case 'note': return who + ' added an internal note';
      case 'view': return d.attachment ? who + ' opened a file' : who + ' viewed the ticket';
      case 'retry': return who + ' retried a delivery';
      case 'duplicate': return who + ' closed it as a duplicate of ' + (e.to || 'another ticket');
      case 'customer_message': case 'message': return 'Customer replied';
      case 'csat': return 'Customer rated it ' + (e.to === 'good' ? 'Good' : e.to === 'bad' ? 'Bad' : (e.to || ''));
      case 'redacted': return 'Customer content removed (workspace or member deleted)';
      case 'retest': {
        var rt = d.assignee && typeof nameOf === 'function' ? nameOf(d.assignee) : '';
        if (e.to === 'assigned') {
          var tail = rt ? ' to ' + rt : '';
          if (e.from === 'assigned') return who + ' changed the retester' + tail;
          if (e.from === 'failed') return who + ' fixed it again and sent it for retest' + tail;
          return who + ' marked it fixed and sent it for retest' + tail;
        }
        if (e.to === 'passed') return who + ': retest passed';
        if (e.to === 'failed') return who + ': retest failed, still broken';
        if (e.to === 'cancelled') return 'Retest cancelled: solved without it';
        return who + ' · retest';
      }
      default: return who + ' · ' + String(e.kind || 'event').replace(/_/g, ' ');
    }
  }

  // Members for the assign picker, least loaded first; away members sink to the bottom.
  function pickerRows(agents, opts) {
    opts = opts || {};
    return (agents || []).filter(function (a) { return a && a.userId && a.userId !== opts.exclude; }).map(function (a) {
      var l = a.load || {};
      var open = Number(a.open !== undefined ? a.open : l.open) || 0;
      var breaching = Number(a.breaching !== undefined ? a.breaching : l.breaching) || 0;
      var retest = Number(a.retest !== undefined ? a.retest : l.retest) || 0;
      var bits = [open + ' open'];
      if (breaching) bits.push(breaching + ' breaching');
      if (retest) bits.push(retest + ' to retest');
      if (a.away) bits.push('Away');
      return { id: a.userId, name: a.displayName || 'Member', role: a.role || '', away: !!a.away, open: open, breaching: breaching, retest: retest, meta: bits.join(' · ') };
    }).sort(function (x, y) {
      return (x.away - y.away) || (x.open - y.open) || (x.breaching - y.breaching) || x.name.localeCompare(y.name);
    });
  }

  // Statuses a person may set from the ticket page.
  function statusChoices(role, current) {
    var list = ['open', 'pending', 'on_hold', 'solved'];
    if (isLead(role)) list.push('closed');
    if (current === 'new') list.unshift('new');
    return list;
  }
  // Agents work only their own tickets; leads and admins work any.
  function canWork(me, t) { return !!me && !!t && t.status !== 'closed' && (isLead(me.role) || (t.assignee && t.assignee.id === me.userId)); }
  function canTake(me, t) { return !!me && !!t && !t.assignee && t.status !== 'closed'; }
  function canReassign(me, t) {
    if (!me || !t || t.status === 'closed') return false;
    return isLead(me.role) || (!!t.assignee && t.assignee.id === me.userId);
  }
  function canAssign(me) { return !!me && isLead(me.role); }

  // Retest (docs/cs-api.md). The server decides; these only pick what the page offers.
  var RETEST_STATES = ['open', 'pending', 'on_hold'];
  var RETEST_PASS_REPLY = 'This is fixed now. Please reload the page and try again. Reply here if you still see it.';
  // "Fixed · send for retest" (or change the retester): the assignee or a lead, on a live ticket.
  function canSendRetest(me, t) {
    if (!me || !t || t.retestOnly || t.redacted || RETEST_STATES.indexOf(t.status) < 0) return false;
    return isLead(me.role) || (!!t.assignee && t.assignee.id === me.userId);
  }
  // The person asked to retest, while it waits for them: they get Passed / Still broken.
  function isRetester(me, t) {
    var r = t && t.retest;
    return !!me && !!r && r.state === 'assigned' && !!r.assignee && r.assignee.id === me.userId && RETEST_STATES.indexOf(t.status) >= 0 && !t.redacted;
  }
  // The retest banner: { tone, title, note } or null. tone: 'wait' | 'fail' | 'pass'.
  function retestBanner(t) {
    var r = t && t.retest;
    if (!r || ['assigned', 'failed', 'passed'].indexOf(r.state) < 0) return null;
    var who = personName(r.assignee, 'a former member');
    if (r.state === 'assigned') return { tone: 'wait', title: 'Waiting for retest by ' + who, at: r.assignedAt, by: r.assignedBy ? personName(r.assignedBy) : '', note: r.note || '' };
    if (r.state === 'failed') return { tone: 'fail', title: 'Retest failed · ' + who, at: r.doneAt, note: r.resultNote || '' };
    return { tone: 'pass', title: 'Retest passed · ' + who, at: r.doneAt, note: r.resultNote || '' };
  }
  // The list chip: "Retest · Asha" while it waits, "Retest failed · Asha" after a fail; nothing otherwise.
  function retestChip(t) {
    var r = t && t.retest;
    if (!r || (r.state !== 'assigned' && r.state !== 'failed') || OPEN_STATUSES.indexOf(t.status) < 0) return '';
    return (r.state === 'failed' ? 'Retest failed · ' : 'Retest · ') + personName(r.assignee);
  }

  // The 409 answer of a stale page: "updated by X".
  function conflictText(err) {
    var by = err && err.extra && err.extra.updatedBy;
    return 'This ticket was updated by ' + (by || 'someone else') + '. Reload to see the latest before you change it.';
  }

  // Tags typed as "billing, Refund  ,later" -> ['billing','later','refund']; bad ones are returned separately.
  var TAG_RE = /^[a-z0-9][a-z0-9 _-]{0,39}$/;
  function parseTags(text) {
    var ok = []; var bad = [];
    String(text || '').split(',').forEach(function (raw) {
      var t = raw.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!t) return;
      if (TAG_RE.test(t)) { if (ok.indexOf(t) < 0) ok.push(t); } else bad.push(raw.trim());
    });
    ok.sort();
    return { tags: ok, bad: bad };
  }

  // A TOTP key shown for typing: groups of four.
  function groupKey(k) { return String(k || '').replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim(); }
  function codeOk(code) { return /^\d{6}$/.test(String(code || '').replace(/\s+/g, '')); }
  function recoveryText(codes, who) {
    return 'Bodhinox Connect Support: two-step sign-in recovery codes' + (who ? ' for ' + who : '') + '\n' +
      'Each code works once. Keep them somewhere safe.\n\n' + (codes || []).join('\n') + '\n';
  }

  // The undelivered outbox event behind a failed reply: only the one naming that message, so each
  // reply's Retry resends its own event even when one ticket has several failed replies.
  function undeliveredFor(message, undelivered) {
    var list = Array.isArray(undelivered) ? undelivered : [];
    for (var i = 0; i < list.length; i++) if (list[i].messageId && list[i].messageId === message.id) return list[i];
    return null;
  }

  // Routes. Admin: #cs, #cs/CS-0042, #cs/team, #cs/settings, #cs/link. Team page: /support, /support/tickets/CS-0042, #ticket/CS-0042.
  var KEY_RE = /^CS-\d{1,9}$/i;
  function normKey(k) { var m = /^(?:CS-)?(\d{1,9})$/i.exec(String(k || '')); return m ? 'CS-' + pad4(m[1]) : null; }
  function pad4(s) { s = String(Number(s)); while (s.length < 4) s = '0' + s; return s; }
  function routeOf(mode, pathname, hash) {
    var h = String(hash || '').replace(/^#/, '');
    var parts = h.split('/');
    if (mode === 'admin') {
      if (parts[0] !== 'cs') return { page: 'list' };
      if (parts[1] && normKey(parts[1])) return { page: 'ticket', key: normKey(parts[1]) };
      if (parts[1] === 'team' || parts[1] === 'settings' || parts[1] === 'link') return { page: parts[1] };
      return { page: 'list' };
    }
    var pm = /^\/support\/tickets\/([^/]+)$/.exec(String(pathname || ''));
    if (pm && normKey(decodeURIComponentSafe(pm[1]))) return { page: 'ticket', key: normKey(decodeURIComponentSafe(pm[1])) };
    if (parts[0] === 'ticket' && normKey(parts[1])) return { page: 'ticket', key: normKey(parts[1]) };
    if (parts[0] === 'settings') return { page: 'settings' };
    return { page: 'list' };
  }
  function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }
  function ticketHash(mode, key) { return mode === 'admin' ? '#cs/' + key : '#ticket/' + key; }
  function listHash(mode) { return mode === 'admin' ? '#cs' : '#'; }

  // "(3) Customer tickets": the count of new work for the tab title.
  function tabTitle(count, base) { count = Number(count) || 0; return (count > 0 ? '(' + (count > 99 ? '99+' : count) + ') ' : '') + base; }
  function badgeCount(b, mode) {
    if (!b) return 0;
    return mode === 'admin' ? (Number(b.unassigned) || 0) : (Number(b.assignedToYouNew) || 0) + (Number(b.unassignedNew) || 0) + (Number(b.retestNew) || 0);
  }

  // Message author label in the conversation.
  function authorOf(m, t) {
    if (m.kind === 'customer') return t && t.requester && t.requester.name ? t.requester.name : 'Customer';
    if (m.kind === 'khaga') return 'Khaga Support';
    if (m.kind === 'system') return 'System';
    return m.author && m.author.name ? m.author.name : 'Former member';
  }

  return {
    STATUS: STATUS, STATUS_ORDER: STATUS_ORDER, OPEN_STATUSES: OPEN_STATUSES, PRIORITY: PRIORITY, PRIORITY_ORDER: PRIORITY_ORDER,
    ROLE: ROLE, TOPIC: TOPIC, CONSOLE_ORIGIN: CONSOLE_ORIGIN, KEY_RE: KEY_RE,
    viewsFor: viewsFor, defaultView: defaultView, isLead: isLead, listQuery: listQuery, listReady: listReady,
    fmtDuration: fmtDuration, fmtMinutes: fmtMinutes, slaChip: slaChip, fmtSize: fmtSize, isImage: isImage, fileKind: fileKind,
    scanBadge: scanBadge, attachmentUrl: attachmentUrl, elementChip: elementChip, safePath: safePath, annotationsOf: annotationsOf,
    viewportText: viewportText, firstName: firstName, personName: personName, eventText: eventText, pickerRows: pickerRows,
    statusChoices: statusChoices, canWork: canWork, canTake: canTake, canReassign: canReassign, canAssign: canAssign,
    conflictText: conflictText, parseTags: parseTags, groupKey: groupKey, codeOk: codeOk, recoveryText: recoveryText,
    undeliveredFor: undeliveredFor, normKey: normKey, routeOf: routeOf, ticketHash: ticketHash, listHash: listHash,
    tabTitle: tabTitle, badgeCount: badgeCount, authorOf: authorOf, pad: pad,
    REPORT_KIND: REPORT_KIND, hasLocation: hasLocation, crumbsText: crumbsText, queryText: queryText, errorText: errorText,
    pageText: pageText, notesOf: notesOf, buildBrief: buildBrief,
    testCaseIdOf: testCaseIdOf, testCaseOf: testCaseOf, testCaseHref: testCaseHref, testCaseLines: testCaseLines,
    RETEST_PASS_REPLY: RETEST_PASS_REPLY, canSendRetest: canSendRetest, isRetester: isRetester, retestBanner: retestBanner, retestChip: retestChip
  };
})();
