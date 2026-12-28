import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { languages } from './mileday-content.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://windapps.github.io/';
const MAIL = 'windapps.dev@gmail.com';
const FIXED_DATE_COUNT = 3;
const today = new Date().toISOString().slice(0, 10);
const urls = ['', 'astroruya/', 'gizlilik.html', 'mileday/privacy.html'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const homeDir = (l) => posix.join('mileday', l.path, '/');
const dayDir = (l, d) => posix.join('mileday', l.path, d.slug, '/');
const rel = (from, to) => {
  const path = posix.relative(from, to) || '.';
  return to.endsWith('/') ? `${path}/` : path;
};
const longDate = (l, iso) =>
  new Intl.DateTimeFormat(l.locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(iso));

function upcoming(day) {
  if (day.dates) return day.dates.filter((d) => d >= today);
  const year = Number(today.slice(0, 4));
  return Array.from({ length: FIXED_DATE_COUNT + 1 }, (_, i) => `${year + i}-${day.rule}`)
    .filter((d) => d >= today).slice(0, FIXED_DATE_COUNT);
}

const counterData = (l, d) =>
  `${d.dates ? `data-dates="${d.dates.join(',')}"` : `data-rule="${d.rule}"`} data-locale="${l.locale}" data-units="${esc(JSON.stringify(l.ui.units))}" data-today="${esc(l.ui.today)}" data-past="${esc(l.ui.past)}"`;

function layout({ code, l, dir, title, meta, alternates, main, script = true }) {
  const r = (to) => rel(dir, to);
  const links = Object.entries(alternates)
    .map(([c, url]) => `  <link rel="alternate" hreflang="${c}" href="${SITE}${url}">`).join('\n');
  const fallback = alternates.en ?? alternates.tr;
  const switcher = Object.entries(languages).map(([c, o]) =>
    `<a href="${r(alternates[c] ?? homeDir(o))}" lang="${c}" hreflang="${c}"${c === code ? ' aria-current="true"' : ''}>${o.label}</a>`).join('\n        ');
  urls.push(dir);
  mkdirSync(join(ROOT, dir), { recursive: true });
  writeFileSync(join(ROOT, dir, 'index.html'), `<!DOCTYPE html>
<html lang="${code}" dir="${l.dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(meta)}">
  <link rel="canonical" href="${SITE}${dir}">
${links}
  <link rel="alternate" hreflang="x-default" href="${SITE}${fallback}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(meta)}">
  <meta property="og:url" content="${SITE}${dir}">
  <meta property="og:image" content="${SITE}assets/icons/mileday.png">
  <meta name="theme-color" content="#F7F6FC" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0F1020" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="${r('assets/icons/mileday.png')}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${r('assets/site.css')}">
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="${r('index.html')}">
        <div class="brand-mark" aria-hidden="true">W</div>
        <span>Wind Apps</span>
      </a>
      <nav><a href="mailto:${MAIL}">${l.ui.contact}</a></nav>
    </header>

    <main>
${main(r)}
    </main>

    <footer>
      <nav class="languages" aria-label="${l.ui.languages}">
        ${switcher}
      </nav>
      <span>© 2026 Wind Apps</span>
      <span>${l.ui.support} <a href="mailto:${MAIL}">${MAIL}</a></span>
    </footer>
  </div>${script ? `\n  <script src="${r('assets/day-counter.js')}" defer></script>` : ''}
</body>
</html>
`);
}

const playUrl = (l) => `https://play.google.com/store/apps/details?id=com.windtech.mileday&amp;hl=${l.play}`;
const privacyUrl = (l, r) => `${r('mileday/privacy.html')}#${l.privacy}`;

const dayCards = (l, days, r) => `        <div class="day-links">
${days.map((d) => `          <a class="day-link" href="${r(dayDir(l, d))}">
            <span class="day-link-name">${esc(d.name)}</span>${d.military ? '' : `
            <span class="day-link-count" data-counter="compact" ${counterData(l, d)}></span>`}
          </a>`).join('\n')}
        </div>`;

function home(code, l) {
  const u = l.ui;
  const alternates = Object.fromEntries(Object.entries(languages).map(([c, o]) => [c, homeDir(o)]));
  layout({ code, l, dir: homeDir(l), title: u.title, meta: u.meta, alternates, main: (r) => `      <article class="app mileday">
        <div class="app-head">
          <img src="${r('assets/icons/mileday.png')}" alt="${esc(u.icon)}" width="72" height="72">
          <div>
            <h1>Mileday</h1>
            <p>${u.tagline}</p>
            <span class="status">${u.status}</span>
          </div>
        </div>
        <p class="desc">${u.desc}</p>
        <div class="actions">
          <a class="btn btn-primary" href="${playUrl(l)}">${u.download}</a>
          <a class="btn btn-ghost" href="${privacyUrl(l, r)}">${u.privacy}</a>
        </div>
      </article>

      <section class="section">
        <h2>${u.daysTitle}</h2>
${dayCards(l, l.days, r)}
      </section>

      <section class="section">
        <h2>${u.featuresTitle}</h2>
        <div class="features">
${u.features.map(([h, p]) => `          <div class="feature">
            <h3>${h}</h3>
            <p>${p}</p>
          </div>`).join('\n')}
        </div>
      </section>

      <section class="section">
        <h2>${u.privacyTitle}</h2>
        <div class="feature">
          <p>${u.privacyText.replace('{link}', `<a href="${privacyUrl(l, r)}">${u.privacyLink}</a>`)}</p>
        </div>
      </section>` });
}

const counter = (l, d) => {
  const next = upcoming(d)[0];
  return `        <div class="counter" data-counter="full" ${counterData(l, d)} aria-live="polite">
          <p class="counter-number"></p>
          <p class="counter-unit"></p>
          <p class="counter-date">${next ? longDate(l, next) : l.ui.past}</p>
        </div>`;
};

const militaryForm = (l, d) => `        <form class="counter-form" data-military data-locale="${l.locale}" data-units="${esc(JSON.stringify(l.ui.units))}" data-text="${esc(JSON.stringify(d.form))}">
          <label>${d.form.start}<input type="date" name="start" required></label>
          <label>${d.form.length}<select name="months">${Object.entries(d.form.months).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
          <label>${d.form.extra}<input type="number" name="extra" min="0" max="365" value="0" inputmode="numeric"></label>
        </form>
        <div class="counter" id="military-result" aria-live="polite">
          <p class="counter-number"></p>
          <p class="counter-unit">${d.form.empty}</p>
          <p class="counter-date"></p>
          <progress class="counter-progress" max="100" value="0" hidden></progress>
        </div>`;

function dayPage(code, l, d) {
  const u = l.ui;
  const alternates = {};
  for (const [c, o] of Object.entries(languages)) {
    const twin = o.days.find((x) => x.key === d.key);
    if (twin) alternates[c] = dayDir(o, twin);
  }
  const dates = d.military ? '' : `
      <section class="section">
        <h2>${u.datesTitle}</h2>
        <ul class="date-list">
${upcoming(d).map((iso) => `          <li><time datetime="${iso}">${longDate(l, iso)}</time></li>`).join('\n')}
        </ul>
      </section>
`;
  layout({ code, l, dir: dayDir(l, d), title: `${d.h1} | Mileday`, meta: d.meta, alternates, main: (r) => `      <section class="hero hero-day">
        <a class="eyebrow" lang="en" href="${r(homeDir(l))}">Mileday</a>
        <h1>${esc(d.h1)}</h1>
${d.military ? militaryForm(l, d) : counter(l, d)}
      </section>

      <section class="section">
        <h2>${u.about}</h2>
        <div class="feature facts">
${d.facts.map((f) => `          <p>${esc(f)}</p>`).join('\n')}
        </div>
      </section>
${dates}
      <section class="section">
        <article class="app mileday">
          <div class="app-head">
            <img src="${r('assets/icons/mileday.png')}" alt="${esc(u.icon)}" width="72" height="72">
            <div>
              <h2>${u.ctaTitle}</h2>
              <p>Mileday · ${u.tagline}</p>
            </div>
          </div>
          <p class="desc">${u.ctaText}</p>
          <div class="actions">
            <a class="btn btn-primary" href="${playUrl(l)}">${u.download}</a>
          </div>
        </article>
      </section>

      <section class="section">
        <h2>${u.otherDays}</h2>
${dayCards(l, l.days.filter((x) => x !== d), r)}
      </section>` });
}

for (const [code, l] of Object.entries(languages)) {
  home(code, l);
  l.days.forEach((d) => dayPage(code, l, d));
}

writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`${urls.length} URL, ${urls.length - 4} üretilen sayfa`);
