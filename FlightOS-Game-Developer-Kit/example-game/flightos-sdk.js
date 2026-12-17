/**
 * FlightOS Game SDK v1 — Framework-independent, zero-dependency bridge.
 *
 * Works inside FlightOS sandboxed iframe runtime (via postMessage) AND
 * includes an automatic localStorage fallback when opened standalone on desktop.
 */
(function (global) {
  'use strict';

  var SDK_VERSION = 1;
  var PROTOCOL = 'flightos-sdk-v1';
  var REQUEST_TIMEOUT_MS = 8000;
  var pending = Object.create(null);
  var pauseHandlers = [];
  var resumeHandlers = [];
  var reqCounter = 0;

  var isEmbedded = false;
  try {
    isEmbedded = global.parent && global.parent !== global;
  } catch (_) {
    isEmbedded = true;
  }

  // Session token supplied by FlightOS runtime via URL hash (#flightos_token=...)
  // (or window.__FLIGHTOS_TOKEN__, set by the FlightOS sandbox loader)
  var sessionToken = '';
  try {
    var hash = String(global.location.hash || '');
    var m = hash.match(/flightos_token=([a-zA-Z0-9_-]+)/);
    if (m) sessionToken = m[1];
    if (!sessionToken && typeof global.__FLIGHTOS_TOKEN__ === 'string' && /^[a-zA-Z0-9_-]+$/.test(global.__FLIGHTOS_TOKEN__)) {
      sessionToken = global.__FLIGHTOS_TOKEN__;
    }
  } catch (_) {
    sessionToken = '';
  }

  var useHostBridge = isEmbedded && Boolean(sessionToken);

  function devStorageKey(slot) {
    var base = 'flightos_dev_save:' + String(global.location.pathname || 'local') + ':';
    return base + String(slot);
  }

  function sendHostRequest(action, payload) {
    return new Promise(function (resolve, reject) {
      var id = 'req_' + ++reqCounter + '_' + Date.now().toString(36);
      var timer = setTimeout(function () {
        delete pending[id];
        reject(new Error('FlightOS SDK request timed out: ' + action));
      }, REQUEST_TIMEOUT_MS);

      pending[id] = {
        resolve: function (val) {
          clearTimeout(timer);
          resolve(val);
        },
        reject: function (err) {
          clearTimeout(timer);
          reject(err);
        },
      };

      global.parent.postMessage(
        {
          protocol: PROTOCOL,
          token: sessionToken,
          requestId: id,
          action: action,
          payload: payload || {},
        },
        '*'
      );
    });
  }

  if (useHostBridge) {
    global.addEventListener('message', function (event) {
      var msg = event.data;
      if (!msg || typeof msg !== 'object' || msg.protocol !== PROTOCOL) return;
      if (msg.token !== sessionToken) return;

      if (msg.type === 'event') {
        if (msg.event === 'pause') {
          pauseHandlers.forEach(function (fn) {
            try { fn(); } catch (_) {}
          });
        } else if (msg.event === 'resume') {
          resumeHandlers.forEach(function (fn) {
            try { fn(); } catch (_) {}
          });
        }
        return;
      }

      if (msg.type === 'response' && msg.requestId && pending[msg.requestId]) {
        var entry = pending[msg.requestId];
        delete pending[msg.requestId];
        if (msg.ok) entry.resolve(msg.result);
        else entry.reject(new Error(msg.error || 'FlightOS host error'));
      }
    });
  }

  var FlightOS = {
    sdkVersion: SDK_VERSION,
    isHosted: useHostBridge,

    ready: function () {
      if (!useHostBridge) {
        return Promise.resolve({
          hosted: false,
          sdkVersion: SDK_VERSION,
          settings: { reducedEffects: false, targetFPS: 30, muted: false },
          capabilities: { offline: true, touch: 'ontouchstart' in global },
        });
      }
      return sendHostRequest('ready', { sdkVersion: SDK_VERSION });
    },

    save: function (slot, data) {
      var slotName = String(slot || 'auto').slice(0, 64);
      if (!useHostBridge) {
        try {
          var serialized = JSON.stringify({ slot: slotName, savedAt: Date.now(), data: data });
          global.localStorage.setItem(devStorageKey(slotName), serialized);
          return Promise.resolve({ ok: true, slot: slotName, savedAt: Date.now() });
        } catch (err) {
          return Promise.reject(err);
        }
      }
      return sendHostRequest('save', { slot: slotName, data: data });
    },

    load: function (slot) {
      var slotName = String(slot || 'auto').slice(0, 64);
      if (!useHostBridge) {
        try {
          var raw = global.localStorage.getItem(devStorageKey(slotName));
          if (!raw) return Promise.resolve(null);
          var parsed = JSON.parse(raw);
          return Promise.resolve(parsed.data !== undefined ? parsed.data : null);
        } catch (err) {
          return Promise.reject(err);
        }
      }
      return sendHostRequest('load', { slot: slotName });
    },

    listSaves: function () {
      if (!useHostBridge) {
        var prefix = devStorageKey('');
        var slots = [];
        try {
          for (var i = 0; i < global.localStorage.length; i++) {
            var k = global.localStorage.key(i);
            if (k && k.indexOf(prefix) === 0) {
              var parsed = JSON.parse(global.localStorage.getItem(k) || '{}');
              slots.push({ slot: k.slice(prefix.length), savedAt: parsed.savedAt || 0 });
            }
          }
        } catch (_) {}
        return Promise.resolve(slots);
      }
      return sendHostRequest('listSaves', {});
    },

    deleteSave: function (slot) {
      var slotName = String(slot || 'auto').slice(0, 64);
      if (!useHostBridge) {
        try {
          global.localStorage.removeItem(devStorageKey(slotName));
          return Promise.resolve({ ok: true });
        } catch (err) {
          return Promise.reject(err);
        }
      }
      return sendHostRequest('deleteSave', { slot: slotName });
    },

    getSettings: function () {
      if (!useHostBridge) {
        return Promise.resolve({ reducedEffects: false, targetFPS: 30, muted: false });
      }
      return sendHostRequest('getSettings', {});
    },

    getCapabilities: function () {
      if (!useHostBridge) {
        return Promise.resolve({
          offline: true,
          touch: 'ontouchstart' in global,
          dpr: Math.min(global.devicePixelRatio || 1, 2),
        });
      }
      return sendHostRequest('getCapabilities', {});
    },

    exit: function () {
      if (!useHostBridge) return Promise.resolve({ ok: true });
      return sendHostRequest('exit', {});
    },

    reportAchievement: function (achievementId) {
      var id = String(achievementId || '').slice(0, 64);
      if (!useHostBridge) return Promise.resolve({ ok: true, id: id });
      return sendHostRequest('reportAchievement', { id: id });
    },

    onPause: function (cb) {
      if (typeof cb === 'function') pauseHandlers.push(cb);
    },

    onResume: function (cb) {
      if (typeof cb === 'function') resumeHandlers.push(cb);
    },
  };

  global.FlightOS = FlightOS;
})(typeof window !== 'undefined' ? window : globalThis);
