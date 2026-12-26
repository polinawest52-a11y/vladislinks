/* VladisLinks: блог із Supabase. Список статей (#vl-posts) і сторінка статті (#vl-post). */
(function () {
  var C = window.VL_CONFIG || {};
  var LANG = (document.documentElement.lang || 'uk').slice(0, 2);
  var PFX = LANG === 'uk' ? '' : '/' + LANG;
  var BASEP = { post: { uk: '/blog/', ru: '/ru/blog/', en: '/en/blog/' }, 'case': { uk: '/keisy/', ru: '/ru/keisy/', en: '/en/case-studies/' } };
  function basePath(kind) { return (BASEP[kind] || BASEP.post)[LANG] || '/blog/'; }
  var T = {
    uk: { readCase: 'Читати кейс', lead: 'Статті про лінкбілдинг: як працюють крауд-посилання, статті в блогах, каталоги й аутріч.', read: 'Читати', back: '← Усі статті', nf: 'Статтю не знайдено', nft: 'Можливо, її ще не опубліковано або адресу введено з помилкою.', err: 'Не вдалося завантажити статті. Спробуйте оновити сторінку.', home: 'Головна', blog: 'Блог', loc: 'uk-UA', suffix: ' | VladisLinks' },
    ru: { readCase: 'Читать кейс', lead: 'Статьи о линкбилдинге: как работают крауд-ссылки, статьи в блогах, каталоги и аутрич.', read: 'Читать', back: '← Все статьи', nf: 'Статья не найдена', nft: 'Возможно, она ещё не опубликована или адрес введён с ошибкой.', err: 'Не удалось загрузить статьи. Попробуйте обновить страницу.', home: 'Главная', blog: 'Блог', loc: 'ru-RU', suffix: ' | VladisLinks' },
    en: { readCase: 'Read the case', lead: 'Articles about link building: how crowd links, blog articles, directories and outreach work.', read: 'Read', back: '← All articles', nf: 'Article not found', nft: 'It may not be published yet, or the address has a typo.', err: 'Could not load the articles. Please refresh the page.', home: 'Home', blog: 'Blog', loc: 'en-GB', suffix: ' | VladisLinks' }
  }[LANG] || {};

  function headers() {
    var h = { apikey: C.key };
    if (/^eyJ/.test(C.key || '')) h.Authorization = 'Bearer ' + C.key;
    return h;
  }
  function get(path) {
    return fetch(C.url.replace(/\/$/, '') + '/rest/v1/' + path, { headers: headers() }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }

  /* ---------- очищення HTML статті (білий список) ---------- */
  var OK = { P: 1, H2: 1, H3: 1, H4: 1, UL: 1, OL: 1, LI: 1, A: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, BLOCKQUOTE: 1, BR: 1, IMG: 1, HR: 1, CODE: 1, PRE: 1, FIGURE: 1, FIGCAPTION: 1, TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1, SPAN: 1, DIV: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, TEXTAREA: 1, SELECT: 1, SVG: 1, MATH: 1, LINK: 1, META: 1, NOSCRIPT: 1, TEMPLATE: 1 };
  function safeUrl(u, img) {
    u = (u || '').trim();
    if (/^(https?:)?\/\//i.test(u) || u.charAt(0) === '/' || u.charAt(0) === '#') return u;
    if (!img && /^(mailto:|tel:)/i.test(u)) return u;
    return '';
  }
  function clean(node, out) {
    for (var n = node.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.tagName.toUpperCase();
      if (DROP[tag]) continue;
      if (!OK[tag]) { clean(n, out); continue; }
      if (tag === 'DIV' || tag === 'SPAN') { clean(n, out); continue; } // обгортки не потрібні
      var el = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        var h = safeUrl(n.getAttribute('href'));
        if (!h) { clean(n, out); continue; }
        el.setAttribute('href', h);
        if (/^(https?:)?\/\//i.test(h) && h.indexOf(location.host) < 0) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener nofollow'); }
      } else if (tag === 'IMG') {
        var s = safeUrl(n.getAttribute('src'), true);
        if (!s) continue;
        el.setAttribute('src', s); el.setAttribute('alt', n.getAttribute('alt') || ''); el.setAttribute('loading', 'lazy');
        out.appendChild(el); continue;
      } else if (tag === 'TH' || tag === 'TD') {
        var cs = parseInt(n.getAttribute('colspan'), 10); if (cs > 1 && cs < 10) el.setAttribute('colspan', cs);
      }
      if (tag !== 'BR' && tag !== 'HR') clean(n, el);
      out.appendChild(el);
    }
  }
  function sanitize(html) {
    var doc = new DOMParser().parseFromString('<body>' + (html || '') + '</body>', 'text/html');
    var box = document.createElement('div');
    clean(doc.body, box);
    return box;
  }
  window.VLB = { sanitize: sanitize };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(d) { try { return new Date(d).toLocaleDateString(T.loc, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function setMeta(sel, attr, val) { var m = document.querySelector(sel); if (m) m.setAttribute(attr, val); }
  if (!C.url || !C.key) return;

  /* ---------- список ---------- */
  function renderList(box) {
    get('posts?select=slug,title,description,cover,published_at&kind=eq.post&lang=eq.' + LANG + '&published=eq.true&order=published_at.desc.nullslast&limit=100').then(function (rows) {
      if (!rows.length) return;
      var lead = document.getElementById('vl-lead'); if (lead) lead.textContent = T.lead;
      var html = '<div class="eyebrow">' + esc(T.blog) + '</div><div style="margin-top:22px;display:grid;gap:18px">';
      rows.forEach(function (p) {
        var href = basePath('post') + encodeURIComponent(p.slug) + '/';
        html += '<a class="card" href="' + href + '" style="border:1px solid var(--line);border-radius:22px;padding:0;background:#fff;display:flex;flex-direction:column;overflow:hidden;text-decoration:none;color:inherit">' +
          (p.cover && safeUrl(p.cover, true) ? '<img src="' + esc(safeUrl(p.cover, true)) + '" alt="" loading="lazy" style="width:100%;max-height:260px;object-fit:cover;display:block">' : '') +
          '<span style="padding:22px 24px;display:flex;flex-direction:column;gap:8px">' +
          (p.published_at ? '<span class="mono" style="font-size:13px;color:var(--muted)">' + esc(fmt(p.published_at)) + '</span>' : '') +
          '<span style="font-weight:700;font-size:22px;line-height:1.25;text-wrap:balance">' + esc(p.title) + '</span>' +
          (p.description ? '<span style="font-size:16px;line-height:1.6;color:var(--muted)">' + esc(p.description) + '</span>' : '') +
          '<span class="mono" style="font-size:13px;color:var(--o700)">' + esc(T.read) + ' →</span></span></a>';
      });
      box.innerHTML = html + '</div>';
      box.setAttribute('data-done', '1');
    }).catch(function () {});
  }

  /* ---------- кейси: додаємо картки до наявних ---------- */
  function renderCases(box) {
    get('posts?select=slug,title,description,metric&kind=eq.case&lang=eq.' + LANG + '&published=eq.true&order=published_at.desc.nullslast&limit=100').then(function (rows) {
      box.setAttribute('data-done', '1');
      if (!rows.length) return;
      var html = '';
      rows.forEach(function (p) {
        html += '<a class="card" href="' + basePath('case') + encodeURIComponent(p.slug) + '/"><b>' + esc(p.title) + '</b>' + (p.metric ? '<span class="pr">' + esc(p.metric) + '</span>' : '') + (p.description ? '<p>' + esc(p.description) + '</p>' : '') + '<span class="go">' + esc(T.readCase) + ' →</span></a>';
      });
      box.insertAdjacentHTML('beforeend', html);
    }).catch(function () {});
  }

  /* ---------- відгуки ---------- */
  function stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function renderReviews(box) {
    get('reviews?select=*&published=eq.true&or=(lang.eq.all,lang.eq.' + LANG + ')&order=sort.asc,reviewed_at.desc.nullslast&limit=30').then(function (rows) {
      box.setAttribute('data-done', '1');
      if (!rows.length) return;
      var html = '';
      rows.forEach(function (r) {
        var u = r.url && safeUrl(r.url);
        html += '<figure style="margin:0;border:1px solid var(--line);border-radius:22px;padding:22px 24px;background:#fff;display:flex;flex-direction:column;gap:10px"><div style="color:var(--o500);letter-spacing:2px;font-size:18px" aria-label="' + r.rating + '/5">' + stars(r.rating) + '</div><blockquote style="margin:0;font-size:16px;line-height:1.6;text-wrap:pretty">' + esc(r.text) + '</blockquote><figcaption style="margin-top:auto;font-size:14px;color:var(--muted)"><b style="color:var(--ink)">' + esc(r.author) + '</b>' + (r.role ? ', ' + esc(r.role) : '') + '<br>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow" style="color:var(--g600)">' + esc(r.source) + '</a>' : esc(r.source)) + (r.reviewed_at ? ' · ' + esc(fmt(r.reviewed_at)) : '') + '</figcaption></figure>';
      });
      var grid = box.querySelector('[data-grid]'); grid.innerHTML = html; box.hidden = false;
    }).catch(function () {});
  }

  /* ---------- стаття ---------- */
  function renderPost(box) {
    var parts = location.pathname.replace(/\/+$/, '').split('/');
    var slug = decodeURIComponent(parts[parts.length - 1] || '');
    function fail() {
      var rb = document.querySelector('meta[name="robots"]'); if (rb) rb.setAttribute('content', 'noindex,follow');
      document.title = T.nf + T.suffix;
      var h1 = document.getElementById('vl-title'); if (h1) h1.textContent = T.nf;
      var c = document.getElementById('vl-crumb'); if (c) c.textContent = T.nf;
      box.innerHTML = '<p style="font-size:18px;line-height:1.7">' + esc(T.nft) + '</p>';
    }
    if (!slug || slug === 'post') return fail();
    var kind = box.getAttribute('data-kind') || 'post';
    get('posts?select=*&kind=eq.' + kind + '&lang=eq.' + LANG + '&slug=eq.' + encodeURIComponent(slug) + '&published=eq.true&limit=1').then(function (rows) {
      if (!rows.length) return fail();
      var p = rows[0], url = 'https://vladislinks.com' + basePath(kind) + encodeURIComponent(p.slug) + '/';
      var mt = (p.seo_title || '').trim() || (p.title + T.suffix), md = (p.seo_description || '').trim() || p.description || '';
      document.title = mt;
      setMeta('meta[name="description"]', 'content', md);
      setMeta('meta[property="og:title"]', 'content', mt);
      setMeta('meta[property="og:description"]', 'content', md);
      setMeta('meta[property="og:url"]', 'content', url);
      var cv = p.cover && safeUrl(p.cover, true);
      if (cv) setMeta('meta[property="og:image"]', 'content', /^\//.test(cv) ? 'https://vladislinks.com' + cv : cv);
      var cn = document.querySelector('link[rel="canonical"]'); if (!cn) { cn = document.createElement('link'); cn.rel = 'canonical'; document.head.appendChild(cn); } cn.setAttribute('href', url);
      var robots = document.querySelector('meta[name="robots"]'); if (robots) robots.setAttribute('content', p.noindex ? 'noindex,follow' : 'index,follow');
      var h1 = document.getElementById('vl-title'); if (h1) h1.textContent = p.title;
      var lead = document.getElementById('vl-lead'); if (lead) lead.textContent = p.description || '';
      var c = document.getElementById('vl-crumb'); if (c) c.textContent = p.title;
      box.innerHTML = '';
      if (cv) { var im = document.createElement('img'); im.src = cv; im.alt = ''; im.className = 'vl-cover'; box.appendChild(im); }
      if (p.metric) { var mm = document.createElement('p'); mm.className = 'vl-metric'; mm.textContent = p.metric; box.appendChild(mm); }
      if (p.published_at && kind === 'post') { var d = document.createElement('p'); d.className = 'vl-date mono'; d.textContent = fmt(p.published_at); box.appendChild(d); }
      var body = sanitize(p.body);
      while (body.firstChild) box.appendChild(body.firstChild);
      box.setAttribute('data-done', '1');
      var ld = document.createElement('script'); ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': kind === 'case' ? 'Article' : 'BlogPosting', headline: p.title, description: md, image: cv || undefined, datePublished: p.published_at || undefined, dateModified: p.updated_at || undefined, inLanguage: LANG, mainEntityOfPage: url, author: { '@type': 'Person', name: 'Владислава Єкімова' }, publisher: { '@type': 'Organization', name: 'VladisLinks', url: 'https://vladislinks.com/' } });
      document.head.appendChild(ld);

      // переклади: та сама адреса (slug) в інших мовах = пов'язані версії
      if (document.querySelector('link[rel="alternate"][hreflang]')) return;
      get('posts?select=lang&kind=eq.' + kind + '&slug=eq.' + encodeURIComponent(p.slug) + '&published=eq.true&noindex=eq.false').then(function (alts) {
        var have = {}; alts.forEach(function (a) { have[a.lang] = 1; }); have[LANG] = 1;
        if (Object.keys(have).length < 2) return;
        function lu(l) { return 'https://vladislinks.com' + (BASEP[kind] || BASEP.post)[l] + encodeURIComponent(p.slug) + '/'; }
        ['uk', 'ru', 'en'].forEach(function (l) {
          if (!have[l]) return;
          var ln = document.createElement('link'); ln.rel = 'alternate'; ln.hreflang = l; ln.href = lu(l); document.head.appendChild(ln);
          var sw = document.querySelector('.lang-sw a[hreflang="' + l + '"]'); if (sw) sw.setAttribute('href', (BASEP[kind] || BASEP.post)[l] + encodeURIComponent(p.slug) + '/');
        });
        var xd = have.uk ? 'uk' : (have.en ? 'en' : LANG);
        var lx = document.createElement('link'); lx.rel = 'alternate'; lx.hreflang = 'x-default'; lx.href = lu(xd); document.head.appendChild(lx);
      }).catch(function () {});
    }).catch(function () { if (box.childNodes.length) return; box.innerHTML = '<p style="font-size:18px">' + esc(T.err) + '</p>'; });
  }

  function init() {
    var list = document.getElementById('vl-posts'), post = document.getElementById('vl-post'), cases = document.getElementById('vl-cases'), rev = document.getElementById('vl-reviews');
    if (list) { renderList(list); }
    if (cases) renderCases(cases);
    if (rev) renderReviews(rev);
    if (post) {
      renderPost(post);
      // калькулятор, чек-лист і кнопки «Скопіювати» у статтях
      var cs = document.createElement('script'); cs.src = '/vl-calc.js'; cs.defer = true; document.head.appendChild(cs);
    }
    // сторінки перебудовують DOM із шаблонів: якщо контейнер замінили, малюємо знову
    if (list || post || cases || rev) {
      var tries = 0, iv = setInterval(function () {
        tries++;
        var l = document.getElementById('vl-posts'), p = document.getElementById('vl-post');
        if (l && !l.getAttribute('data-done') && l !== list) { list = l; renderList(l); }
        if (p && !p.getAttribute('data-done') && p !== post) { post = p; renderPost(p); }
        var cc = document.getElementById('vl-cases'); if (cc && !cc.getAttribute('data-done') && cc !== cases) { cases = cc; renderCases(cc); }
        var rr = document.getElementById('vl-reviews'); if (rr && !rr.getAttribute('data-done') && rr !== rev) { rev = rr; renderReviews(rr); }
        if (tries > 20) clearInterval(iv);
      }, 500);
    }
  }
  ready(init);
})();
