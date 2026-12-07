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
  var ADMIN_VIEWS = [['unassigned', 'Unassigned'], ['all_open', 'All open'], ['breaching', 'Breaching'], ['pending', 'Pending'], ['solved', 'Solved'], ['by_member', 'By member'], ['all', 'All']];
  var TEAM_VIEWS = [['mine', 'My tickets'], ['unassigned', 'Unassigned in my queues'], ['solved_by_me', 'Solved by me']];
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
    if (st.view === 'by_member') add('member', st.member);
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
        label: typeof el.label === 'string' ? el.label.slice(0, 120) : '',
        note: typeof x.note === 'string' ? x.note : '', selector: typeof x.selector === 'string' ? x.selector.slice(0, 300) : '',
        viewport: x.viewport && typeof x.viewport === 'object' ? x.viewport : null,
        screenshotId: typeof x.screenshot_id === 'string' && x.screenshot_id ? x.screenshot_id : (typeof x.screenshotId === 'string' ? x.screenshotId : ''),
        capturedAt: typeof x.captured_at === 'string' ? x.captured_at : (typeof x.capturedAt === 'string' ? x.capturedAt : '')
      };
    });
  }
  function viewportText(v) {
    if (!v) return '';
    var w = Number(v.w !== undefined ? v.w : v.width); var h = Number(v.h !== undefined ? v.h : v.height);
    return w && h ? w + ' × ' + h : '';
  }

  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
  function personName(p, fallback) { return p && p.name ? p.name : (fallback || 'Former member'); }

  // One timeline line for a cs_events row (no message text ever reaches the timeline).
  function eventText(e) {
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
      var bits = [open + ' open'];
      if (breaching) bits.push(breaching + ' breaching');
      if (a.away) bits.push('Away');
      return { id: a.userId, name: a.displayName || 'Member', role: a.role || '', away: !!a.away, open: open, breaching: breaching, meta: bits.join(' · ') };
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

  // The undelivered outbox event behind a failed reply: the one naming the message, else the oldest
  // undelivered staff message (the API lists them oldest first).
  function undeliveredFor(message, undelivered) {
    var list = Array.isArray(undelivered) ? undelivered : [];
    for (var i = 0; i < list.length; i++) if (list[i].messageId && list[i].messageId === message.id) return list[i];
    if (list.some(function (u) { return u.messageId; })) return null;
    for (var j = 0; j < list.length; j++) if (list[j].kind === 'staff.message.created') return list[j];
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
    return mode === 'admin' ? (Number(b.unassigned) || 0) : (Number(b.assignedToYouNew) || 0) + (Number(b.unassignedNew) || 0);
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
    tabTitle: tabTitle, badgeCount: badgeCount, authorOf: authorOf, pad: pad
  };
})();
