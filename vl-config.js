/* Налаштування підключення до Supabase. Заповни два значення (див. ІНСТРУКЦІЯ-КАБІНЕТ.txt).
   Тут можна тримати ТІЛЬКИ публічний ключ «anon public». Ключ «service_role» сюди вставляти не можна. */
window.VL_CONFIG = {
  url: 'https://cwhpnrjovrokfxerkfqu.supabase.co',   // наприклад: 'https://abcdxyz.supabase.co'
  key: 'sb_publishable_eUjyfVrYds4J9NYmqbLkcw_hfxs13W6',   // довгий ключ «anon public»
  notify: 'https://hook.eu1.make.com/bq0shisa4nsgcewoa8unax2wm41v953i'  // вебхук сповіщень про замовлення з кабінету (можна лишити як є)
};

/* Прибрати крапку перед підзаголовками розділів на всіх сторінках. */
(function(){var s=document.createElement('style');s.textContent='.eyebrow::before{display:none!important}';(document.head||document.documentElement).appendChild(s);})();
