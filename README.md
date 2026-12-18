# Домофон-Сервіс-Захід — сайт

Статичний сайт компанії з Чернівців (домофони VIZIT, CYFRAL, BAS-IP) у «3D»-стилі: темний hero з процедурною моделлю викличної панелі (Three.js), світлі секції, що наїжджають поверх hero, продуктова секція з трьома 3D-моделями, горизонтальний таймлайн встановлення. Готовий сайт не потребує збірки: 3D вже зібрано в `js/hero3d.bundle.js`.

## Запуск локально

Достатньо двічі клікнути `index.html` (працює з `file://` і без інтернету; лише шрифти Google Fonts без мережі замінюються системними). Або будь-який статичний сервер: `python -m http.server 8080`.

## Структура

```
index.html                головна
obladnannya.html          публічний договір
tsini.html                ціни
tekhnichne-obslugovuvannya.html   технічне обслуговування
novini-ta-aktsiji.html    новини та акції
contakt.html              контакти
oplata.html               on-line оплата
nashi-proekty.html        проєкти
404.html                  сторінка помилки (noindex, кореневі абсолютні шляхи)
robots.txt, sitemap.xml, site.webmanifest, favicon.ico, apple-touch-icon.png
css/tokens.css            ВСІ кольори, шрифти, радіуси (акцент міняється одним рядком --accent)
css/base.css              скидання, типографіка, reveal-анімації, reduced-motion
css/components.css        навігація-пігулка, кнопки, банер, картки, CTA, футер
css/home.css              hero, продукти, таймлайн, тарифи (головна)
css/pages.css             внутрішні сторінки
js/main.js                меню, поява елементів, скрол-ефекти, копіювання реквізитів, форма
js/src/models.js          вихідники 3D: процедурні моделі (панелі, монітор, брелок)
js/src/hero3d.js          вихідники 3D: сцени hero і продуктів, рендер лише у viewport
js/hero3d.bundle.js       зібраний (esbuild, IIFE) бандл із Three.js 0.170.0 — підключається в index.html
images/                   WebP-фото, логотип, BAS-IP мініатюри
favicon.svg
```

## URL і SEO

Сторінки лежать у корені зі СТАРИМИ slug-ами Joomla-проду (`/tsini.html`, `/obladnannya.html` = договір, …), щоб після заміни сайту не втратити індекс і зовнішні посилання. Кожна сторінка має title/description, canonical і og:url на `https://www.dsz.com.ua/...`, Open Graph, Twitter Card, хлібні крихти (видимі + BreadcrumbList), JSON-LD (на головній `HomeAndConstructionBusiness` + `WebSite`). `og-cover.jpg` — 1200×630. Посилання «Головна» ведуть на `index.html` (щоб працювало й з `file://`); дубль `/` та `/index.html` знімає canonical. Тарифи в мета і JSON-LD позначено датою 01.01.2027.

Open Graph: `og:image` вказує на абсолютну адресу `https://www.dsz.com.ua/images/fallback-video.webp`, тобто на домен чинного (старого) прод-сайту. Після деплою нової версії файл буде доступний за цією адресою; якщо домен зміниться, поправте мета-тег.

Акцент: у `css/tokens.css` — фірмовий помаранчевий `--accent: #FF8A00` (градієнт кнопок `--accent-grad`, текст на світлому `--accent-deep`, контрове світло 3D `--rim-light`). 3D читає ці токени з CSS; після зміни кольорів у `js/src` перезберіть бандл.

## 3D і деградація

Three.js 0.170.0 вбудовано в `js/hero3d.bundle.js` (CDN не потрібен). Статичне фото показується замість канви, якщо: увімкнено `prefers-reduced-motion`, WebGL недоступний або 3D не стартувала за 3 секунди (страховка в `main.js`). Рендер ставиться на паузу, коли hero перекрито наступною секцією, а продуктова канва — поза viewport; DPR обмежено до 2. Колір світіння береться з `--accent`.

## Мобільні

На сенсорних/вузьких екранах 3D легша: без згладжування й тіней, DPR ≤ 1.5, ~20 кадрів/с, пауза через 4 с без дій і у фоновій вкладці. На <1024 px продукти — без пін-скролу: сцена, під нею карусель карток зі scroll-snap і крапки; у hero камера не наближається при скролі, а модель вписана з запасом від габаритів. Кнопка дзвінка ховається біля футера й CTA.

## Як перезібрати 3D

Після змін у `js/src/*.js` бандл збирається один раз у тимчасовій папці (`node_modules` у репозиторій не кладемо):

```
mkdir %TEMP%\build3d && cd %TEMP%\build3d
npm init -y
npm i three@0.170.0 esbuild
set NODE_PATH=%CD%\node_modules
npx esbuild <шлях до repo>/js/src/hero3d.js --bundle --format=iife --minify --target=es2019 --outfile=<шлях до repo>/js/hero3d.bundle.js
```

У bash/PowerShell замість `set` — `export NODE_PATH="$PWD/node_modules"` / `$env:NODE_PATH="$PWD\node_modules"`.

## Контент

Тексти, ціни, контакти, договір і реквізити — з чинного сайту https://www.dsz.com.ua/ (знято 2026-12-17). Сторінка `nashi-proekty.html` збережена з попередньої версії репозиторію, на проді її немає. Форма на сторінці контактів відкриває поштовий клієнт (mailto), бекенду немає.

## Фото та ліцензії

Усі фото — безкоштовні за Pexels License / Unsplash License (комерційне використання дозволене, атрибуція не обов'язкова, але вказана у футері). Оригінали й джерела описані в `assets-raw/SOURCES.md` (поза репозиторієм); у `images/` лежать стиснені WebP-версії.

| файл | автор | джерело |
|---|---|---|
| fallback-video.webp | Simone Pepe | Pexels |
| fallback-audio.webp, banner-payment.webp | Joshua Brown | Pexels |
| banner-prices.webp | Joshua Brown | Pexels |
| banner-maintenance.webp | Jan van der Wolf | Pexels |
| banner-news.webp | Kampus Production | Pexels |
| fallback-monitor.webp | brunxs | Pexels |
| how-hand.webp, banner-contract.webp | Mike Jones | Pexels |
| banner-contacts.webp | Linus Belanger | Unsplash |
| banner-projects.webp | Bernard Hermant | Unsplash |

`basip-1..3.png` — мініатюри обладнання BAS-IP з попередньої версії; `logo.webp` — логотип із прозорим фоном (оригінал `logo.jpg` був на білому). На `how-hand.webp` і `fallback-video.webp` таблички з прізвищами розмито.

