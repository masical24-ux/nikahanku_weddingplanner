/**
 * NikahanKu — API Client, Session Storage & Multi-Layer Cache
 * Menggunakan POST text/plain;charset=utf-8 agar bebas blokir CORS GAS.
 */

window.NikahanApi = (function () {
  var LS_GAS_URL = 'nikahanku_gas_url';
  var LS_SESSION_TOKEN = 'nikahanku_session_token';
  var LS_USER = 'nikahanku_user';
  var LS_EXPIRES_AT = 'nikahanku_expires_at';
  var SS_CACHE = 'nikahanku_cache_v1';

  var memoryCache = loadSessionMirror_();

  function loadSessionMirror_() {
    try {
      var raw = sessionStorage.getItem(SS_CACHE);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveSessionMirror_() {
    try {
      sessionStorage.setItem(SS_CACHE, JSON.stringify(memoryCache));
    } catch (e) {}
  }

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

  function getSessionExpiry() {
    return localStorage.getItem(LS_EXPIRES_AT) || '';
  }

  function setSession(token, user, expiresAt) {
    if (token) localStorage.setItem(LS_SESSION_TOKEN, token);
    if (user) localStorage.setItem(LS_USER, JSON.stringify(user));
    if (expiresAt) localStorage.setItem(LS_EXPIRES_AT, String(expiresAt));
  }

  function clearSession() {
    localStorage.removeItem(LS_SESSION_TOKEN);
    localStorage.removeItem(LS_USER);
    localStorage.removeItem(LS_EXPIRES_AT);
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
    saveSessionMirror_();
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
    saveSessionMirror_();
  }

  function invalidateAllCache() {
    memoryCache = {};
    try {
      sessionStorage.removeItem(SS_CACHE);
    } catch (e) {}
  }

  function hydratePreloadBundle(bundle) {
    if (!bundle) return;
    var basePage = { search: '', filter: 'ALL', filter2: 'ALL', limit: 25, offset: 0 };
    var budgetPage = { search: '', filter: 'ALL', limit: 30, offset: 0 };
    if (bundle.profile) setCached('profile.get', {}, bundle.profile);
    if (bundle.checklist) setCached('checklist.list', basePage, bundle.checklist);
    if (bundle.budget) setCached('budget.list', budgetPage, bundle.budget);
    if (bundle.vendors) setCached('vendors.list', basePage, bundle.vendors);
    if (bundle.guests) setCached('guests.list', basePage, bundle.guests);
    if (bundle.calendar) setCached('calendar.list', { search: '', filter: 'ALL', limit: 30, offset: 0 }, bundle.calendar);
    if (bundle.documents) setCached('documents.list', budgetPage, bundle.documents);
    if (bundle.notifications) setCached('notifications.list', {}, bundle.notifications);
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
            throw new Error('Server GAS mengembalikan respons kosong.');
          }
          if (trimmed.charAt(0) === '<' || trimmed.toLowerCase().indexOf('<!doctype') === 0) {
            throw new Error('Server GAS mengembalikan halaman HTML. Pastikan akses GAS diset "Anyone" dan URL berakhiran /exec.');
          }
          var data;
          try {
            data = JSON.parse(trimmed);
          } catch (parseErr) {
            throw new Error('Respons server bukan JSON valid.');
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
          var errMsg = (data && data.error) ? data.error : 'Permintaan ke server gagal.';
          throw new Error(errMsg);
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
    getSessionExpiry: getSessionExpiry,
    setSession: setSession,
    clearSession: clearSession,
    getSavedUser: getSavedUser,
    call: call,
    getCached: getCached,
    setCached: setCached,
    hydratePreloadBundle: hydratePreloadBundle,
    invalidatePrefixes: invalidatePrefixes,
    invalidateAllCache: invalidateAllCache
  };
})();
