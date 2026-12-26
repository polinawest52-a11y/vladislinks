/* VladisLinks: інтерактив у статтях блогу.
   Працює тільки в статтях, де є потрібні заголовки, решту сторінок не чіпає:
   - H2, що починається з «Калькулятор аутрич…»: після першої таблиці під ним з’являється калькулятор;
   - H2, що починається з «Чек-лист»: список під ним стає інтерактивним, з підсумком;
   - блоки <pre> (шаблони листів): кнопка «Скопіювати».
   Без скрипта стаття читається повністю: лишаються таблиця, список і текст листів. */
(function () {
  var L = (document.documentElement.lang || 'uk').slice(0, 2);
  var T = {
    ru: {
      h: 'Посчитайте на своих цифрах', links: 'Публикаций в месяц', reply: 'Ответят на письмо, %', pub: 'Из ответивших опубликуют, %',
      min: 'Минут на один сайт (поиск, проверка, письмо)', art: 'Часов на одну статью', rate: 'Ваш час работы, грн', fee: 'Оплата площадке за публикацию, грн',
      price: 'Цена под заказ за публикацию, грн', rl: 'Писем отправить', rh: 'Часов работы', rs: 'Своими силами', r1: 'За одну публикацию', ro: 'Под заказ',
      uah: ' грн', cheapO: 'По этим цифрам заказать дешевле на ', cheapS: 'По этим цифрам своими силами дешевле на ', same: 'По этим цифрам разницы почти нет.',
      note: '800 грн — минимальная цена, точная зависит от сайта. Доли 16% и 31% взяты из исследования Adsy за 2026 год, остальное замените своими данными.',
      bad: 'Проверьте поля: публикации и обе доли должны быть больше нуля, доли — не больше 100%.',
      copy: 'Скопировать', copied: 'Скопировано', reset: 'Сбросить', of: ' из ', start: 'Отмечайте пункты, которые выполняются.',
      v3: 'Подходит: можно писать.', v2: 'Под вопросом: разберитесь, что не сошлось.', v1: 'Лучше поискать другой сайт.', crit: 'Не выполнен один из трёх обязательных пунктов. Сайт лучше пропустить.'
    },
    uk: {
      h: 'Порахуйте на своїх цифрах', links: 'Публікацій на місяць', reply: 'Відповідять на лист, %', pub: 'Із тих, хто відповів, опублікують, %',
      min: 'Хвилин на один сайт (пошук, перевірка, лист)', art: 'Годин на одну статтю', rate: 'Ваша година роботи, грн', fee: 'Оплата майданчику за публікацію, грн',
      price: 'Ціна під замовлення за публікацію, грн', rl: 'Листів надіслати', rh: 'Годин роботи', rs: 'Власними силами', r1: 'За одну публікацію', ro: 'Під замовлення',
      uah: ' грн', cheapO: 'За цими цифрами замовити дешевше на ', cheapS: 'За цими цифрами власними силами дешевше на ', same: 'За цими цифрами різниці майже немає.',
      note: '800 грн — мінімальна ціна, точна залежить від сайту. Частки 16% і 31% взято з дослідження Adsy за 2026 рік, решту замініть своїми даними.',
      bad: 'Перевірте поля: публікації та обидві частки мають бути більшими за нуль, частки — не більшими за 100%.',
      copy: 'Скопіювати', copied: 'Скопійовано', reset: 'Скинути', of: ' із ', start: 'Позначайте пункти, які виконуються.',
      v3: 'Підходить: можна писати.', v2: 'Під питанням: з’ясуйте, що не зійшлося.', v1: 'Краще пошукати інший сайт.', crit: 'Не виконано один із трьох обов’язкових пунктів. Сайт краще пропустити.'
    }
  }[L];
  if (!T) return;

  var CSS = '.vlc{margin:1.6em 0;padding:24px;border:1px solid var(--line,#D3E0DB);border-radius:22px;background:var(--g50,#EEF3F1);font-size:16px;line-height:1.45}' +
    '.vlc-h{font-weight:700;font-size:20px;margin:0 0 16px}' +
    '.vlc-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:14px 18px}' +
    '.vlc-f label{display:flex;flex-direction:column;justify-content:space-between;gap:6px;font-size:14px;font-weight:600;color:var(--ink,#071A1C)}' +
    '.vlc-f input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;font-weight:400;padding:10px 12px;border:1px solid var(--line,#D3E0DB);border-radius:12px;background:#fff;color:#071A1C}' +
    '.vlc input:focus-visible,.vlc button:focus-visible,.vlc-copy:focus-visible{outline:3px solid var(--o500,#FF6A1F);outline-offset:2px}' +
    '.vlc-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:20px 0 0;padding:0}' +
    '.vlc-r div{background:#fff;border:1px solid var(--line,#D3E0DB);border-radius:14px;padding:12px 14px}' +
    '.vlc-r dt{font-size:13px;color:var(--muted,#4B5F5C)}.vlc-r dd{margin:4px 0 0;font-size:21px;font-weight:700;color:#071A1C;white-space:nowrap}' +
    '.vl-art .vlc-v{margin:16px 0 0;font-weight:700}.vl-art .vlc-n{margin:8px 0 0;font-size:14px;color:var(--muted,#4B5F5C)}' +
    '.vl-art ul.vlc-l{list-style:none;padding:0;margin:0}.vlc-l li{margin:0!important;border-top:1px solid var(--line,#D3E0DB)}.vlc-l li:first-child{border-top:0}' +
    '.vlc-l label{display:flex;gap:12px;align-items:flex-start;padding:11px 0;cursor:pointer}.vlc-l input{flex:none;width:20px;height:20px;margin:2px 0 0;accent-color:var(--g600,#0F8A6C)}' +
    '.vlc-b{margin-top:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}' +
    '.vlc button,.vlc-copy{font:600 14px/1 inherit;font-family:inherit;padding:10px 14px;border:1px solid var(--line,#D3E0DB);border-radius:999px;background:#fff;color:#071A1C;cursor:pointer}' +
    '.vl-art pre.vlc-pre{white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:16px;line-height:1.6;margin-bottom:8px}.vlc-copy{margin:0 0 1em}';

  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }
  function nf(n, d) { return n.toLocaleString(L === 'ru' ? 'ru-RU' : 'uk-UA', { maximumFractionDigits: d || 0 }); }

  /* формула окремо, щоб її було легко перевірити */
  function calc(v) {
    if (!(v.links > 0 && v.reply > 0 && v.reply <= 100 && v.pub > 0 && v.pub <= 100)) return null;
    if (![v.min, v.art, v.rate, v.fee, v.price].every(function (x) { return x >= 0 && isFinite(x); })) return null;
    var letters = Math.ceil(v.links / (v.reply / 100 * v.pub / 100) - 1e-9);
    var hours = letters * v.min / 60 + v.links * v.art;
    var self = hours * v.rate + v.links * v.fee;
    return { letters: letters, hours: hours, self: self, one: self / v.links, order: v.links * v.price };
  }

  function buildCalc() {
    var box = el('div', 'vlc'); box.setAttribute('data-vlc', 'calc');
    box.appendChild(el('p', 'vlc-h', T.h));
    var F = [['links', 3, 1], ['reply', 16, 1], ['pub', 31, 1], ['min', 15, 1], ['art', 3, .5], ['rate', 200, 10], ['fee', 0, 50], ['price', 800, 50]];
    var form = el('div', 'vlc-f'), inp = {};
    F.forEach(function (f) {
      var l = el('label'), i = el('input');
      l.appendChild(el('span', '', T[f[0]]));
      i.type = 'number'; i.min = 0; i.step = 'any'; i.value = f[1]; i.inputMode = 'decimal';
      if (f[0] === 'reply' || f[0] === 'pub') i.max = 100;
      inp[f[0]] = i; l.appendChild(i); form.appendChild(l);
    });
    box.appendChild(form);
    var dl = el('dl', 'vlc-r'), out = {};
    ['rl', 'rh', 'rs', 'r1', 'ro'].forEach(function (k) { var d = el('div'); d.appendChild(el('dt', '', T[k])); d.appendChild(out[k] = el('dd')); dl.appendChild(d); });
    box.appendChild(dl);
    var ver = el('p', 'vlc-v'); ver.setAttribute('role', 'status'); box.appendChild(ver);
    box.appendChild(el('p', 'vlc-n', T.note));
    function upd() {
      var v = {}; F.forEach(function (f) { var s = inp[f[0]].value; v[f[0]] = s === '' ? NaN : Number(s); });
      var r = calc(v);
      if (!r) { ['rl', 'rh', 'rs', 'r1', 'ro'].forEach(function (k) { out[k].textContent = '—'; }); ver.textContent = T.bad; return; }
      out.rl.textContent = nf(r.letters); out.rh.textContent = nf(r.hours, 1); out.rs.textContent = nf(r.self) + T.uah; out.r1.textContent = nf(r.one) + T.uah; out.ro.textContent = nf(r.order) + T.uah;
      var d = r.self - r.order;
      ver.textContent = Math.abs(d) < Math.max(r.self, r.order) * .03 ? T.same : (d > 0 ? T.cheapO : T.cheapS) + nf(Math.abs(d)) + T.uah + '.';
    }
    form.addEventListener('input', upd); upd();
    return box;
  }

  function buildList(ul) {
    var box = el('div', 'vlc'), list = el('ul', 'vlc-l'), cb = [];
    box.setAttribute('data-vlc', 'list');
    [].slice.call(ul.children).forEach(function (li) {
      var n = el('li'), l = el('label'), c = el('input'); c.type = 'checkbox'; cb.push(c);
      l.appendChild(c); l.appendChild(el('span', '', li.textContent)); n.appendChild(l); list.appendChild(n);
    });
    box.appendChild(list);
    var bar = el('div', 'vlc-b'), res = el('span'), rst = el('button', '', T.reset); res.setAttribute('role', 'status'); res.style.fontWeight = '700'; rst.type = 'button';
    bar.appendChild(res); bar.appendChild(rst); box.appendChild(bar);
    function upd() {
      var n = cb.filter(function (c) { return c.checked; }).length, all = cb.length, k = n / all;
      if (!n) { res.textContent = T.start; return; }
      var must = cb.slice(0, 3).every(function (c) { return c.checked; });
      var v = k <= .5 ? T.v1 : !must ? T.crit : k >= .9 ? T.v3 : T.v2;
      res.textContent = n + T.of + all + '. ' + v;
    }
    list.addEventListener('change', upd);
    rst.addEventListener('click', function () { cb.forEach(function (c) { c.checked = false; }); upd(); });
    upd();
    return box;
  }

  function nextTag(h, tag) { for (var n = h.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) if (n.tagName === tag) return n; return null; }

  function enhance() {
    var art = document.querySelector('.vl-art'); if (!art) return;
    var hs = [].slice.call(art.querySelectorAll('h2'));
    var hc = hs.filter(function (h) { return /^\s*калькулятор аутр[иі]ч/i.test(h.textContent); })[0];
    var hl = hs.filter(function (h) { return /^\s*чек-?лист/i.test(h.textContent); })[0];
    if (!hc && !hl) return;
    if (!document.getElementById('vlc-css')) { var st = el('style'); st.id = 'vlc-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (hc && !art.querySelector('[data-vlc=calc]')) { var t = nextTag(hc, 'TABLE'); if (t) { var p = t.nextElementSibling; t.parentNode.insertBefore(buildCalc(), p); } }
    if (hl && !art.querySelector('[data-vlc=list]')) { var u = nextTag(hl, 'UL'); if (u) u.parentNode.replaceChild(buildList(u), u); }
    [].slice.call(art.querySelectorAll('pre:not(.vlc-pre)')).forEach(function (pre) {
      pre.classList.add('vlc-pre');
      if (!navigator.clipboard) return;
      var b = el('button', 'vlc-copy', T.copy); b.type = 'button';
      b.addEventListener('click', function () { navigator.clipboard.writeText(pre.textContent).then(function () { b.textContent = T.copied; setTimeout(function () { b.textContent = T.copy; }, 1800); }).catch(function () {}); });
      pre.parentNode.insertBefore(b, pre.nextSibling);
    });
  }

  /* vl-blog.js перемальовує статтю після завантаження, тому кілька секунд стежимо за нею */
  function run() { enhance(); var n = 0, iv = setInterval(function () { enhance(); if (++n > 40) clearInterval(iv); }, 500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.VLC = { calc: calc };
})();
