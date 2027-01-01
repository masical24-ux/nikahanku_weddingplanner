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
    var p = payload || {};
    var keys = Object.keys(p).sort();
    var norm = {};
    for (var i = 0; i < keys.length; i++) {
      norm[keys[i]] = p[keys[i]];
    }
    return action + '::' + JSON.stringify(norm);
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
    var p25 = { search: '', filter: 'ALL', offset: 0, limit: 25 };
    var p25f2 = { search: '', filter: 'ALL', filter2: 'ALL', offset: 0, limit: 25 };
    var p30 = { search: '', filter: 'ALL', offset: 0, limit: 30 };
    var p60 = { search: '', filter: 'ALL', offset: 0, limit: 60 };

    if (bundle.dashboard) setCached('dashboard.get', {}, bundle.dashboard);
    if (bundle.profile) setCached('profile.get', {}, bundle.profile);
    if (bundle.checklist) setCached('checklist.list', p25f2, bundle.checklist);
    if (bundle.budget) setCached('budget.list', p30, bundle.budget);
    if (bundle.vendors) setCached('vendors.list', p25, bundle.vendors);
    if (bundle.guests) {
      setCached('guests.list', p25f2, bundle.guests);
      setCached('guests.list', p30, bundle.guests);
    }
    if (bundle.calendar) setCached('calendar.list', p30, bundle.calendar);
    if (bundle.documents) setCached('documents.list', p30, bundle.documents);
    if (bundle.attire) setCached('attire.list', p25, bundle.attire);
    if (bundle.decoration) setCached('decoration.list', p25, bundle.decoration);
    if (bundle.catering) setCached('catering.list', p25, bundle.catering);
    if (bundle.souvenirs) setCached('souvenirs.list', p25, bundle.souvenirs);
    if (bundle.gifts) setCached('gifts.list', p25, bundle.gifts);
    if (bundle.media) setCached('media.list', p25, bundle.media);
    if (bundle.packing) setCached('packing.list', p25, bundle.packing);
    if (bundle.transactions) setCached('transactions.list', p25, bundle.transactions);
    if (bundle.vendorPayments) setCached('vendorPayments.list', p25, bundle.vendorPayments);
    if (bundle.familyContributions) setCached('familyContributions.list', p25, bundle.familyContributions);
    if (bundle.financeReport) setCached('finance.report', {}, bundle.financeReport);
    if (bundle.rundown) setCached('rundown.list', p60, bundle.rundown);
    if (bundle.emergency) setCached('emergency.list', p25, bundle.emergency);
    if (bundle.coordinator) setCached('coordinator.list', p25, bundle.coordinator);
    if (bundle.postWedding) setCached('postWedding.list', p25, bundle.postWedding);
    if (bundle.thankYou) setCached('thankYou.list', p25, bundle.thankYou);
    if (bundle.archive) setCached('archive.list', p25, bundle.archive);
    if (bundle.recap) setCached('recap.get', {}, bundle.recap);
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
