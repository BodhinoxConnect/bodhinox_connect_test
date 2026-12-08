/* Customer tickets: the data layer. Every /api/cs/* call the pages make is here, so the UI follows
 * the API in one place (docs/cs-api.md). Defines one global, CSAPI. Errors are CSAPI.Error with
 * { status, code, message, extra } (extra holds fields like updatedBy and enrolled). */
var CSAPI = (function () {
  'use strict';
  function ApiError(status, code, message, extra) { this.status = status; this.code = code; this.message = message; this.extra = extra || {}; }
  function defaultMessage(status) {
    if (status === 403) return "You don't have permission to do that.";
    if (status === 404) return 'Not found. It may have been removed.';
    if (status === 409) return 'That conflicts with the current state. Reload and try again.';
    if (status === 429) return 'Too many requests. Wait a moment and try again.';
    if (status >= 500) return 'The server had a problem. Try again in a moment.';
    return 'Something went wrong. Try again.';
  }
  var onSignedOut = function () { window.location.replace('/'); };

  function call(method, path, body) {
    var opts = { method: method, credentials: 'same-origin', headers: { 'X-Requested-With': 'sop', Accept: 'application/json' } };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetch(path, opts).then(function (res) {
      if (res.status === 401) { onSignedOut(); throw new ApiError(401, 'unauthorized', 'Your session ended. Sign in again.'); }
      if (res.status === 204) return null;
      var ct = res.headers.get('content-type') || '';
      var p = ct.indexOf('json') >= 0 ? res.json().catch(function () { return null; }) : Promise.resolve(null);
      return p.then(function (data) {
        if (!res.ok) {
          var extra = {};
          if (data) Object.keys(data).forEach(function (k) { if (k !== 'error' && k !== 'message') extra[k] = data[k]; });
          throw new ApiError(res.status, (data && data.error) || 'error', (data && data.message) || defaultMessage(res.status), extra);
        }
        return data;
      });
    }, function () {
      throw new ApiError(0, 'network', "Can't reach the server. Check your connection and try again.");
    });
  }
  var k = function (key) { return encodeURIComponent(String(key)); };
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }

  return {
    Error: ApiError,
    setSignedOut: function (fn) { onSignedOut = fn; },
    // Not a cs member: 404. Never needs a fresh MFA check.
    me: function () { return call('GET', '/api/cs/me'); },
    setAway: function (away) { return call('PATCH', '/api/cs/me', { away: away }); },
    mfaEnroll: function () { return call('POST', '/api/cs/mfa/enroll'); },
    mfaConfirm: function (code) { return call('POST', '/api/cs/mfa/confirm', { code: code }); },
    mfaVerify: function (code) { return call('POST', '/api/cs/mfa/verify', { code: code }); },
    mfaRecover: function (recoveryCode) { return call('POST', '/api/cs/mfa/verify', { recoveryCode: recoveryCode }); },
    newRecoveryCodes: function () { return call('POST', '/api/cs/mfa/recovery-codes'); },

    tickets: function (query) { return call('GET', '/api/cs/tickets' + (query || '')); },
    ticket: function (key) { return call('GET', '/api/cs/tickets/' + k(key)); },
    edit: function (key, version, changes) { var b = { version: version }; Object.keys(changes).forEach(function (x) { b[x] = changes[x]; }); return call('PATCH', '/api/cs/tickets/' + k(key), b); },
    reply: function (key, version, body, status) { var b = { version: version, body: body }; if (status) b.status = status; return call('POST', '/api/cs/tickets/' + k(key) + '/reply', b); },
    note: function (key, body) { return call('POST', '/api/cs/tickets/' + k(key) + '/notes', { body: body }); },
    setStatus: function (key, version, status) { return call('POST', '/api/cs/tickets/' + k(key) + '/status', { version: version, status: status }); },
    assign: function (key, version, assigneeId) { return call('POST', '/api/cs/tickets/' + k(key) + '/assign', { version: version, assigneeId: assigneeId }); },
    reassign: function (key, version, assigneeId, reason) { return call('POST', '/api/cs/tickets/' + k(key) + '/reassign', { version: version, assigneeId: assigneeId, reason: reason }); },
    duplicate: function (key, version, of) { return call('POST', '/api/cs/tickets/' + k(key) + '/duplicate', { version: version, of: of }); },
    bulkAssign: function (assigneeId, items) { return call('POST', '/api/cs/tickets/bulk-assign', { assigneeId: assigneeId, items: items }); },
    // Retest (docs/cs-api.md): send for retest or change the retester; the retester's pass (reply) or fail (note).
    retest: function (key, version, assigneeId, note) { var b = { version: version, assigneeId: assigneeId }; if (note) b.note = note; return call('POST', '/api/cs/tickets/' + k(key) + '/retest', b); },
    retestResult: function (key, version, outcome, fields) { var b = { version: version, outcome: outcome }; Object.keys(fields || {}).forEach(function (x) { b[x] = fields[x]; }); return call('POST', '/api/cs/tickets/' + k(key) + '/retest-result', b); },
    // Waiting for the caller's retest; no customer text, no fresh two-step needed.
    retestsMine: function () { return call('GET', '/api/cs/retests/mine'); },

    macros: function () { return call('GET', '/api/cs/macros'); },
    createMacro: function (m) { return call('POST', '/api/cs/macros', m); },
    editMacro: function (id, m) { return call('PATCH', '/api/cs/macros/' + k(id), m); },
    deleteMacro: function (id) { return call('DELETE', '/api/cs/macros/' + k(id)); },
    renderMacro: function (id, key) { return call('POST', '/api/cs/macros/' + k(id) + '/render', { ticket: key }); },

    queues: function () { return call('GET', '/api/cs/queues'); },
    sla: function () { return call('GET', '/api/cs/sla'); },
    saveSla: function (policies) { return call('PUT', '/api/cs/sla', { policies: policies }); },

    agents: function () { return call('GET', '/api/cs/agents'); },
    addAgent: function (a) { return call('POST', '/api/cs/agents', a); },
    editAgent: function (id, changes) { return call('PATCH', '/api/cs/agents/' + k(id), changes); },
    resetAgentMfa: function (id) { return call('POST', '/api/cs/agents/' + k(id) + '/mfa-reset'); },

    stats: function () { return call('GET', '/api/cs/stats?tz=' + encodeURIComponent(tz())); },
    badges: function () { return call('GET', '/api/cs/badges'); },
    seen: function (scope) { return call('POST', '/api/cs/seen', { scope: scope }); },

    linkHealth: function () { return call('GET', '/api/cs/link/health'); },
    retry: function (eventId) { return call('POST', '/api/cs/link/outbox/' + k(eventId) + '/retry'); },
    linkTest: function () { return call('POST', '/api/cs/link/test'); }
  };
})();
