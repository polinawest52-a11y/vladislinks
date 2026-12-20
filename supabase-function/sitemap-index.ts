// Supabase Edge Function "sitemap": збирає sitemap.xml зі сторінок сайту (sitemap-pages.xml) і опублікованих статей та кейсів.
// Підключення описане в ІНСТРУКЦІЯ-КАБІНЕТ.txt. Нічого змінювати в коді не потрібно.
const SITE = 'https://vladislinks.com';
const BASES: Record<string, Record<string, string>> = {
  post: { uk: '/blog/', ru: '/ru/blog/', en: '/en/blog/' },
  case: { uk: '/keisy/', ru: '/ru/keisy/', en: '/en/case-studies/' },
};

export async function build(env: { url: string; key: string }, fetchFn: typeof fetch = fetch): Promise<string> {
  const r = await fetchFn(`${env.url}/rest/v1/posts?select=kind,lang,slug,updated_at,published_at&published=eq.true&noindex=eq.false&limit=5000`, {
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
  });
  const rows: Array<{ kind: string; lang: string; slug: string; updated_at?: string; published_at?: string }> = r.ok ? await r.json() : [];
  const pages = await (await fetchFn(`${SITE}/sitemap-pages.xml`)).text();
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const add = rows
    .filter((p) => BASES[p.kind] && BASES[p.kind][p.lang])
    .map((p) => {
      const d = (p.updated_at || p.published_at || '').slice(0, 10);
      return `  <url><loc>${esc(SITE + BASES[p.kind][p.lang] + encodeURIComponent(p.slug) + '/')}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`;
    })
    .join('\n');
  if (!pages.includes('</urlset>')) throw new Error('sitemap-pages.xml недоступний');
  return pages.replace('</urlset>', (add ? add + '\n' : '') + '</urlset>');
}

// @ts-ignore: Deno є тільки всередині Supabase
if (typeof Deno !== 'undefined') {
  // @ts-ignore
  Deno.serve(async () => {
    try {
      // @ts-ignore
      const xml = await build({ url: Deno.env.get('SUPABASE_URL')!, key: Deno.env.get('SUPABASE_ANON_KEY')! });
      return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
    } catch (e) {
      return new Response('sitemap error', { status: 502 });
    }
  });
}
