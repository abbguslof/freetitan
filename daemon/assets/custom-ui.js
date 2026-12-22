/* FreeTitan custom UI helper.
 *
 * Include this script in a custom Home page served from the custom UI
 * directory. Inside the TV Home hook iframe it sends the ready and alive
 * messages the hook needs, forwards parent events as DOM CustomEvents, and
 * gives your page a small API helper with the access code handling.
 *
 * Standalone in a desktop browser it does nothing to the handshake and only
 * provides the helpers.
 */
(function () {
  'use strict';

  var FRAME = window.parent !== window;
  var TOKEN_KEY = 'freetitan.token';
  var listeners = {};
  var announced = false;

  function post(message) {
    if (!FRAME) return;
    var msg = {};
    for (var key in message) msg[key] = message[key];
    msg.src = 'cactarium-launcher';
    try { window.parent.postMessage(msg, '*'); } catch (e) { /* frame gone */ }
  }

  function emit(type, detail) {
    try {
      window.dispatchEvent(new CustomEvent('freetitan:' + type, { detail: detail }));
    } catch (e) {
      var ev = document.createEvent('CustomEvent');
      ev.initCustomEvent('freetitan:' + type, false, false, detail);
      window.dispatchEvent(ev);
    }
    var list = listeners[type] || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](detail); } catch (e) { setTimeout(function () { throw e; }, 0); }
    }
  }

  function on(type, handler) {
    if (typeof handler !== 'function') return function () {};
    if (!listeners[type]) listeners[type] = [];
    listeners[type].push(handler);
    return function () {
      var list = listeners[type] || [];
      var at = list.indexOf(handler);
      if (at >= 0) list.splice(at, 1);
    };
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || typeof data !== 'object' || data.src !== 'cactarium-hook') return;
    if (FRAME && event.source !== window.parent) return;
    emit(data.type || 'message', data);
  });

  function announce() {
    if (!FRAME || announced) return;
    announced = true;
    post({ type: 'ready', info: { w: window.innerWidth, h: window.innerHeight } });
    window.setInterval(function () { post({ type: 'alive' }); }, 2000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', announce);
  } else {
    setTimeout(announce, 0);
  }

  function token() {
    try {
      var q = new URLSearchParams(window.location.search).get('token');
      if (q) {
        try { window.localStorage.setItem(TOKEN_KEY, q); } catch (e) { /* private mode */ }
        return q;
      }
      return window.localStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setToken(value) {
    try {
      if (value) window.localStorage.setItem(TOKEN_KEY, value);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch (e) { /* private mode */ }
  }

  function api(path, options) {
    options = options || {};
    var init = { method: options.method || 'GET', headers: {} };
    var headers = options.headers || {};
    for (var key in headers) init.headers[key] = headers[key];
    var tok = token();
    if (tok) init.headers['X-Cactarium-Token'] = tok;
    var body = options.body;
    if (body !== undefined && body !== null) {
      var isBinary = (typeof Blob !== 'undefined' && body instanceof Blob) ||
        (typeof ArrayBuffer !== 'undefined' && body instanceof ArrayBuffer);
      if (isBinary) {
        init.body = body;
      } else if (typeof body === 'string') {
        init.body = body;
      } else {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
    }
    return window.fetch(path, init).then(function (res) {
      return res.text().then(function (text) {
        if (res.status === 401) {
          var unauthorized = new Error('Access code required');
          unauthorized.unauthorized = true;
          throw unauthorized;
        }
        if (!res.ok) throw new Error(res.status + ' ' + text.trim());
        if (!text) return undefined;
        try { return JSON.parse(text); } catch (e) { return text; }
      });
    });
  }

  function sendKey(ev, keyCode, key, repeat) {
    post({ type: 'key', ev: ev, keyCode: keyCode, key: key || null, repeat: !!repeat });
  }

  window.FreeTitan = {
    frame: FRAME,
    post: post,
    on: on,
    api: api,
    key: sendKey,
    sendKey: sendKey,
    token: token,
    setToken: setToken,
    ready: announce
  };
})();
