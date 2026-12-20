VladisLinks: статичний сайт для Netlify.
Як оновити: Netlify -> Deploys -> перетягнути СЮДИ папку з цього архіву (не сам zip).

Адреси сторінок (з завершальним слешем):
  /                              головна
  /kraud-posylannya/             крауд на форумах
  /sabmity-ta-profili/           сабміти й профілі
  /posylannya-katalohy/          каталоги й дошки оголошень
  /posylannya-v-blohakh/         статті в блогах
  /linkbuilding-pid-kliuch/      лінкбілдинг під ключ
  /quora-vidpovidi/              Quora
  /ahrefs-vyvantazhennya/        вивантаження з Ahrefs
  /white-label/                  white label для агенцій
  /keis-avtobusnyi-perevizdnyk/  кейс 1
  /keis-medychnyi-tsentr/        кейс 2
Старі адреси (/forums.html тощо) переадресовуються автоматично (файл _redirects).

Після покупки домену: canonical, sitemap.xml і robots.txt треба перебудувати з адресою домену.
Адреса *.netlify.app автоматично закривається від індексації (noindex у коді сторінок).

Російська версія: папка /ru/ (/ru/ — головна, /ru/kraud-ssylki/, /ru/sabmity-i-profili/, /ru/ssylki-katalogi/, /ru/ssylki-v-blogah/,
/ru/linkbuilding-pod-kliuch/, /ru/quora-otvety/, /ru/ahrefs-vygruzka/, /ru/white-label/, /ru/keis-avtobusnyi-perevozchik/,
/ru/keis-medicinskii-centr/, /ru/politika-konfidencialnosti/, /ru/publichnaya-oferta/).
Перемикач UA | RU є в шапці кожної сторінки, hreflang і sitemap уже налаштовані для обох мов.
