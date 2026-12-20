/* VladisLinks: збірка сайту на Netlify.
   Копіює сайт у папку dist і для кожної опублікованої статті/кейсу створює готову сторінку
   (заголовок, опис, canonical, hreflang, текст), щоб Google бачив усе без запуску скриптів.
   Якщо Supabase недоступний, збірка не падає: сайт працює як раніше (скрипт підвантажує статті). */
const fs = require('fs');
const path = require('path');
const { parseHTML } = require('linkedom');

const ROOT = __dirname, OUT = path.join(ROOT, 'dist');
const SKIP = new Set(['node_modules', 'dist', '.git', '.gitignore', 'build.js', 'package.json', 'package-lock.json', 'netlify.toml', 'supabase_setup.sql', 'tools', 'test']);
const SITE = 'https://vladislinks.com';
const BASEP = { post: { uk: '/blog/', ru: '/ru/blog/', en: '/en/blog/' }, 'case': { uk: '/keisy/', ru: '/ru/keisy/', en: '/en/case-studies/' } };
const LOC = { uk: 'uk-UA', ru: 'ru-RU', en: 'en-GB' };
const OK = new Set('P H2 H3 H4 UL OL LI A STRONG B EM I U BLOCKQUOTE BR IMG HR CODE PRE FIGURE FIGCAPTION TABLE THEAD TBODY TR TH TD SPAN DIV'.split(' '));
const DROP = new Set('SCRIPT STYLE IFRAME OBJECT EMBED FORM INPUT BUTTON TEXTAREA SELECT SVG MATH LINK META NOSCRIPT TEMPLATE'.split(' '));

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function safeUrl(u, img) {
  u = (u || '').trim();
  if (/^(https?:)?\/\//i.test(u) || u.charAt(0) === '/' || u.charAt(0) === '#') return u;
  if (!img && /^(mailto:|tel:)/i.test(u)) return u;
  return '';
}
/* те саме очищення, що й у vl-blog.js */
function sanitize(html) {
  const { document } = parseHTML('<!doctype html><html><body>' + (html || '') + '</body></html>');
  const out = document.createElement('div');
  (function clean(node, dst) {
    for (let n = node.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName.toUpperCase();
      if (DROP.has(tag)) continue;
      if (!OK.has(tag)) { clean(n, dst); continue; }
      if (tag === 'DIV' || tag === 'SPAN') { clean(n, dst); continue; }
      const el = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        const h = safeUrl(n.getAttribute('href'));
        if (!h) { clean(n, dst); continue; }
        el.setAttribute('href', h);
        if (/^(https?:)?\/\//i.test(h) && h.indexOf('vladislinks.com') < 0) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener nofollow'); }
      } else if (tag === 'IMG') {
        const s = safeUrl(n.getAttribute('src'), true);
        if (!s) continue;
        el.setAttribute('src', s); el.setAttribute('alt', n.getAttribute('alt') || ''); el.setAttribute('loading', 'lazy');
        dst.appendChild(el); continue;
      } else if (tag === 'TH' || tag === 'TD') {
        const cs = parseInt(n.getAttribute('colspan'), 10); if (cs > 1 && cs < 10) el.setAttribute('colspan', cs);
      }
      if (tag !== 'BR' && tag !== 'HR') clean(n, el);
      dst.appendChild(el);
    }
  })(document.body, out);
  return out.innerHTML;
}
function fmt(d, lang) { try { return new Date(d).toLocaleDateString(LOC[lang], { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }

function copyAll() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const name of fs.readdirSync(ROOT)) {
    if (SKIP.has(name)) continue;
    fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true });
  }
}

async function loadPosts() {
  if (process.env.BUILD_POSTS_FILE) return JSON.parse(fs.readFileSync(process.env.BUILD_POSTS_FILE, 'utf8'));
  const cfg = fs.readFileSync(path.join(ROOT, 'vl-config.js'), 'utf8');
  const url = (cfg.match(/url:\s*'([^']+)'/) || [])[1], key = (cfg.match(/key:\s*'([^']+)'/) || [])[1];
  if (!url || !key) throw new Error('vl-config.js: немає url або key');
  const headers = { apikey: key };
  if (/^eyJ/.test(key)) headers.Authorization = 'Bearer ' + key;
  const r = await fetch(url.replace(/\/$/, '') + '/rest/v1/posts?select=*&published=eq.true&limit=5000', { headers });
  if (!r.ok) throw new Error('Supabase http ' + r.status);
  return r.json();
}

function setTag(html, re, tag) { return re.test(html) ? html.replace(re, () => tag) : html; }

function render(shell, p, group) {
  const kind = p.kind === 'case' ? 'case' : 'post', lang = p.lang;
  const base = BASEP[kind], slug = encodeURIComponent(p.slug);
  const url = SITE + base[lang] + slug + '/';
  const mt = (p.seo_title || '').trim() || (p.title + ' | VladisLinks');
  const md = (p.seo_description || '').trim() || p.description || '';
  let h = shell;
  h = setTag(h, /<title>[\s\S]*?<\/title>/, '<title>' + esc(mt) + '</title>');
  h = setTag(h, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(md) + '">');
  h = setTag(h, /<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(mt) + '">');
  h = setTag(h, /<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(md) + '">');
  h = setTag(h, /<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + esc(url) + '">');
  const cv = p.cover && safeUrl(p.cover, true);
  if (cv) h = setTag(h, /<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + esc(/^\//.test(cv) ? SITE + cv : cv) + '">');
  h = setTag(h, /<meta name="robots" content="[^"]*">/, '<meta name="robots" content="' + (p.noindex ? 'noindex,follow' : 'index,follow') + '">');
  // canonical + hreflang (переклади = та сама адреса в іншій мові)
  const langs = group.filter(x => x.kind === p.kind && x.slug === p.slug && !x.noindex).map(x => x.lang);
  if (!langs.includes(lang)) langs.push(lang);
  let head = '<link rel="canonical" href="' + esc(url) + '">\n';
  const order = ['uk', 'ru', 'en'].filter(l => langs.includes(l));
  if (order.length > 1) {
    order.forEach(l => { head += '<link rel="alternate" hreflang="' + l + '" href="' + esc(SITE + base[l] + slug + '/') + '">\n'; });
    head += '<link rel="alternate" hreflang="x-default" href="' + esc(SITE + base[order.includes('uk') ? 'uk' : order[0]] + slug + '/') + '">\n';
    // перемикач мов веде на переклад
    h = h.replace(/(<span class="lang-sw"[\s\S]*?<\/span>)/, m => {
      order.forEach(l => { m = m.replace(new RegExp('href="[^"]*"(\\s+hreflang="' + l + '")'), () => 'href="' + base[l] + slug + '/"' + ' hreflang="' + l + '"'); });
      return m;
    });
  }
  h = h.replace('</head>', () => head + '</head>');
  // заголовок, опис, хлібні крихти
  h = h.replace(/(<span id="vl-title">)[\s\S]*?(<\/span>)/, (m, a, b) => a + esc(p.title) + b);
  h = h.replace(/(<span id="vl-crumb">)[\s\S]*?(<\/span>)/, (m, a, b) => a + esc(p.title) + b);
  h = h.replace(/(<p id="vl-lead"[^>]*>)[\s\S]*?(<\/p>)/, (m, a, b) => a + esc(p.description || '') + b);
  // текст статті
  let inner = '';
  if (cv) inner += '<img src="' + esc(cv) + '" alt="" class="vl-cover">';
  if (p.metric) inner += '<p class="vl-metric">' + esc(p.metric) + '</p>';
  if (p.published_at && kind === 'post') inner += '<p class="vl-date mono">' + esc(fmt(p.published_at, lang)) + '</p>';
  inner += sanitize(p.body);
  h = h.replace(/(<article id="vl-post"[^>]*>)\s*(<\/article>)/, (m, a, b) => a + inner + b);
  return h;
}

(async () => {
  copyAll();
  let posts = [];
  try { posts = await loadPosts(); } catch (e) { console.warn('[build] Статті не завантажено, пропускаю підготовку сторінок:', e.message); }
  let n = 0;
  for (const p of posts) {
    if (!p || !p.slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || !LOC[p.lang]) continue;
    const kind = p.kind === 'case' ? 'case' : 'post';
    const shellPath = path.join(OUT, BASEP[kind][p.lang], 'post', 'index.html');
    if (!fs.existsSync(shellPath)) { console.warn('[build] немає шаблону', shellPath); continue; }
    const out = render(fs.readFileSync(shellPath, 'utf8'), Object.assign({ kind }, p), posts);
    const dir = path.join(OUT, BASEP[kind][p.lang], p.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), out);
    n++;
  }
  console.log('[build] готово: сторінок статей/кейсів створено', n);
})();
