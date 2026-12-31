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
        return res.text().then(function (rawText) {
          if (!res.ok) {
            throw new Error('HTTP Error ' + res.status + ' dari server GAS.');
          }
          var trimmed = String(rawText || '').trim();
          if (!trimmed) {
            throw new Error('Server GAS mengembalikan respons kosong. Pastikan Web App sudah di-deploy sebagai versi terbaru.');
          }
          if (trimmed.charAt(0) === '<' || trimmed.toLowerCase().indexOf('<!doctype') === 0) {
            throw new Error('Server GAS membalas halaman HTML (bukan JSON). Pastikan URL berakhiran /exec dan deployment GAS diset "Who has access: Anyone".');
          }
          var data;
          try {
            data = JSON.parse(trimmed);
          } catch (parseErr) {
            throw new Error('Respons server bukan JSON valid: ' + trimmed.slice(0, 120));
          }
          return data;
        });
      })
      .then(function (data) {
        if (!data || !data.ok) {
          if (data && data.code === 'UNAUTHORIZED') {
            clearSession();
            if (typeof window.onNikahanUnauthorized === 'function') {
              window.onNikahanUnauthorized(data.error);
            }
          }
          var errMsg = (data && data.error) ? data.error : ('Respons server tidak valid: ' + JSON.stringify(data || {}).slice(0, 140));
          throw new Error(errMsg);
        }
        if (opts.useCache) {
          setCached(action, payload, data);
        }
        return data;
      });
  }

  function testConnection(customUrl) {
    var url = String(customUrl || getGasUrl() || '').trim();
    if (!url) {
      return Promise.reject(new Error('URL Server GAS masih kosong.'));
    }
    var pingUrl = url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=ping';
    return fetch(pingUrl, { method: 'GET' })
      .then(function (res) {
        return res.text().then(function (rawText) {
          if (!res.ok) throw new Error('HTTP Error ' + res.status);
          var trimmed = String(rawText || '').trim();
          if (trimmed.charAt(0) === '<') {
            throw new Error('Akses ditolak / butuh login Google. Pastikan URL /exec dan akses GAS = "Anyone".');
          }
          var data = JSON.parse(trimmed);
          if (!data || !data.ok) {
            throw new Error((data && data.error) ? data.error : 'Endpoint tidak merespons format NikahanKu API.');
          }
          return data;
        });
      });
  }

  function buildShareLink(customUrl) {
    var url = String(customUrl || getGasUrl() || '').trim();
    var base = window.location.origin + window.location.pathname;
    if (!url) return base;
    return base + '?gas=' + encodeURIComponent(url);
  }

  return {
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    getSessionToken: getSessionToken,
    setSession: setSession,
    clearSession: clearSession,
    getSavedUser: getSavedUser,
    call: call,
    testConnection: testConnection,
    buildShareLink: buildShareLink,
    getCached: getCached,
    setCached: setCached,
    invalidatePrefixes: invalidatePrefixes,
    invalidateAllCache: invalidateAllCache
  };
})();
