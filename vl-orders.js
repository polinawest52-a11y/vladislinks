/* VladisLinks: відправка заявки з форми сайту в базу (поруч із наявним вебхуком). */
(function () {
  var C = window.VL_CONFIG || {};
  var LANG = (document.documentElement.lang || 'uk').slice(0, 2);
  window.VLO = {
    lead: function (d) {
      if (!C.url || !C.key) return;
      var h = { apikey: C.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
      var uid = null, tok = null;
      try {
        var s = JSON.parse(localStorage.getItem('vl_acc_session') || 'null');
        if (s && s.access && s.uid && s.exp > Date.now() + 30000) { tok = s.access; uid = s.uid; }
      } catch (e) {}
      h.Authorization = 'Bearer ' + (tok || (/^eyJ/.test(C.key) ? C.key : ''));
      if (!h.Authorization.slice(7)) delete h.Authorization;
      var row = { name: String(d.name || '').slice(0, 200), contact: String(d.contact || '').slice(0, 300), site: String(d.site || '').slice(0, 300), message: String(d.message || '').slice(0, 4000), page: String(d.page || '').slice(0, 600), source: 'site', lang: LANG, status: 'new' };
      if (uid) row.client_id = uid;
      try { fetch(C.url.replace(/\/$/, '') + '/rest/v1/orders', { method: 'POST', headers: h, body: JSON.stringify(row), keepalive: true }).catch(function () {}); } catch (e) {}
    }
  };
})();
