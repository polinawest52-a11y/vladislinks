/* VladisLinks: підстановка цін з кабінету. Якщо Supabase не налаштовано або недоступний, лишаються ціни з HTML. */
(function () {
  var C = window.VL_CONFIG || {};
  var LANG = (document.documentElement.lang || 'uk').slice(0, 2);
  var ORIG = {forums_ua_1:40,forums_ua_2:50,forums_ua_3:60,forums_w_1:60,forums_w_2:85,forums_w_3:100,submits_ua:50,submits_w:90,catalogs_ua:100,catalogs_w:200,blogs_ua:100,blogs_w:200,outreach:800,quora:300,ahrefs:50};
  var RATE0 = 41.5, LS = 'vl_prices_v1';
  var cur = {}, rate = RATE0;

  function load() {
    try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o && o.p) { cur = o.p; rate = o.r || RATE0; } } catch (e) {}
  }
  function usd(x) { var v = x / rate; v = v < 10 ? Math.round(v * 10) / 10 : Math.round(v); return String(v); }
  function same(k) { return cur[k] == null || Number(cur[k]) === ORIG[k]; }

  /* для калькулятора на головній */
  window.VLP = {
    p: function (key, local) { // число в валюті сторінки
      if (same(key)) return local;
      var v = Number(cur[key]);
      return LANG === 'en' ? parseFloat(usd(v)) : v;
    },
    s: function (key, str) { // рядок із числом: «від 100 грн», «$2.40»
      if (same(key)) return str;
      var v = Number(cur[key]), n = LANG === 'en' ? usd(v) : String(v);
      return str.replace(/\d+(?:\.\d+)?/, n);
    }
  };

  function apply() {
    var els = document.querySelectorAll('[data-vp]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], k = el.getAttribute('data-vp');
      if (el.getAttribute('data-t') == null) el.setAttribute('data-t', el.textContent);
      var m = Number(el.getAttribute('data-m') || 1), o = Number(el.getAttribute('data-o'));
      if (same(k)) { el.textContent = el.getAttribute('data-t'); continue; }
      var v = Number(cur[k]) * m;
      el.textContent = LANG === 'en' ? usd(v) : String(Math.round(v));
    }
  }

  load();
  window.VLP.cur = cur;
  function run() { apply(); }
  /* сторінки перебудовують меню з шаблонів вже після завантаження: підхоплюємо нові елементи */
  try {
    var raf = 0;
    new MutationObserver(function () {
      if (raf || !document.querySelector('[data-vp]:not([data-t])')) return;
      raf = requestAnimationFrame(function () { raf = 0; apply(); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();

  if (!C.url || !C.key) return;
  var h = { apikey: C.key };
  if (/^eyJ/.test(C.key)) h.Authorization = 'Bearer ' + C.key;
  fetch(C.url.replace(/\/$/, '') + '/rest/v1/prices?select=key,value', { headers: h })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (rows) {
      var p = {}, r = RATE0;
      rows.forEach(function (x) { if (x.key === 'usd_rate') r = Number(x.value) || RATE0; else p[x.key] = Number(x.value); });
      var changed = JSON.stringify(p) !== JSON.stringify(cur) || r !== rate;
      try { localStorage.setItem(LS, JSON.stringify({ p: p, r: r })); } catch (e) {}
      if (!changed) return;
      cur = p; rate = r; window.VLP.cur = cur;
      apply();
      if (document.getElementById('vl-calc-page')) { // калькулятор читає ціни при створенні сторінки
        try { if (sessionStorage.getItem('vl_rl') === '1') return; sessionStorage.setItem('vl_rl', '1'); } catch (e) { return; }
        location.reload();
      }
    })
    .catch(function () {});
})();
