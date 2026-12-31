/**
 * NikahanKu — API Client, Session Storage & In-Memory Cache
 * Menggunakan POST text/plain;charset=utf-8 agar bebas blokir CORS GAS.
 */

window.NikahanApi = (function () {
  var LS_GAS_URL = 'nikahanku_gas_url';
  var LS_SESSION_TOKEN = 'nikahanku_session_token';
  var LS_USER = 'nikahanku_user';

  var memoryCache = {};

  function getGasUrl() {
    var saved = localStorage.getItem(LS_GAS_URL) || '';
    if (saved) return saved;
    if (window.NIKAHANKU_CONFIG && window.NIKAHANKU_CONFIG.GAS_WEB_APP_URL) {
      return window.NIKAHANKU_CONFIG.GAS_WEB_APP_URL;
    }
    return '';
  }

  function setGasUrl(url) {
    localStorage.setItem(LS_GAS_URL, String(url || '').trim());
  }

  function getSessionToken() {
    return localStorage.getItem(LS_SESSION_TOKEN) || '';
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(LS_SESSION_TOKEN, token);
    if (user) localStorage.setItem(LS_USER, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(LS_SESSION_TOKEN);
    localStorage.removeItem(LS_USER);
    invalidateAllCache();
  }

  function getSavedUser() {
    try {
      var raw = localStorage.getItem(LS_USER);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function makeCacheKey(action, payload) {
    return action + '::' + JSON.stringify(payload || {});
  }

  function getCached(action, payload) {
    var key = makeCacheKey(action, payload);
    return Object.prototype.hasOwnProperty.call(memoryCache, key) ? memoryCache[key] : null;
  }

  function setCached(action, payload, data) {
    var key = makeCacheKey(action, payload);
    memoryCache[key] = data;
  }

  function invalidatePrefixes(prefixes) {
    var keys = Object.keys(memoryCache);
    for (var i = 0; i < keys.length; i++) {
      for (var p = 0; p < prefixes.length; p++) {
        if (keys[i].indexOf(prefixes[p]) === 0) {
          delete memoryCache[keys[i]];
          break;
        }
      }
    }
  }

  function invalidateAllCache() {
    memoryCache = {};
  }

  function call(action, payload, options) {
    var opts = options || {};
    var url = getGasUrl();
    if (!url) {
      return Promise.reject(new Error('URL Server Google Apps Script belum diatur.'));
    }

    if (opts.useCache) {
      var hit = getCached(action, payload);
      if (hit) {
        return Promise.resolve(hit);
      }
    }

    var body = JSON.stringify({
      action: String(action),
      payload: payload || {},
      sessionToken: getSessionToken()
    });

    return fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: body
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP Error ' + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok) {
          if (data && data.code === 'UNAUTHORIZED') {
            clearSession();
            if (typeof window.onNikahanUnauthorized === 'function') {
              window.onNikahanUnauthorized(data.error);
            }
          }
          throw new Error((data && data.error) ? data.error : 'Permintaan gagal.');
        }
        if (opts.useCache) {
          setCached(action, payload, data);
        }
        return data;
      });
  }

  return {
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    getSessionToken: getSessionToken,
    setSession: setSession,
    clearSession: clearSession,
    getSavedUser: getSavedUser,
    call: call,
    getCached: getCached,
    setCached: setCached,
    invalidatePrefixes: invalidatePrefixes,
    invalidateAllCache: invalidateAllCache
  };
})();
