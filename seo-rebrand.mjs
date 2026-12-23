import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { seoConfig, pageOverrides } from './src/seo/config.js';
import { toPosix, slugify, legacyPaths, buildLinkMap, rewriteInternalToolLinks, canonicalForSlug } from './src/seo/canonical.js';
import { rawTitle, seoName, shortDescription, longDescription, resolvePageMeta, renderHeadMeta, extractH1 } from './src/seo/metadata.js';
import { writeSitemap } from './src/seo/sitemap.js';

const ROOT = process.cwd();
const SITE_NAME = seoConfig.siteName;
const FULL_SITE_NAME = seoConfig.fullSiteName;
const BASE_URL = seoConfig.siteUrl;
const CONTACT_URL = seoConfig.contactUrl;
const GA_MEASUREMENT_ID = seoConfig.analytics.gaMeasurementId;
const GTM_CONTAINER_ID = seoConfig.analytics.gtmContainerId;
const JQUERY_SCRIPT = '<script src="assets/vendor/jquery/3.7.1/jquery.min.js" defer></script>';
const GRAPICK_CSS = 'assets/vendor/grapick/0.1.13/grapick.min.css';
const GRAPICK_JS = 'assets/vendor/grapick/0.1.13/grapick.min.js';
const CRYPTO_JS = 'assets/vendor/crypto-js/4.2.0/crypto-js.js';
const JS_SHA3 = 'assets/vendor/js-sha3/0.9.3/sha3.min.js';
const JS_SHA1 = 'assets/vendor/js-sha1/0.7.0/sha1.min.js';
const JS_SHA256 = 'assets/vendor/js-sha256/0.11.0/sha256.min.js';
const JS_SHA512 = 'assets/vendor/js-sha512/0.9.0/sha512.min.js';
const TINY_COLOR_PICKER = 'assets/vendor/tinyColorPicker/1.1.1/jqColorPicker.min.js';
const TINY_COLOR_PICKER_COLORS = 'assets/vendor/tinyColorPicker/1.1.1/colors.min.js';
const CRYPTO_API = 'assets/vendor/crypto-api/latest/crypto-api.min.js';
const JSON_VIEWER = 'assets/vendor/json-viewer/iife/index.js';
const HIGHLIGHT_JS = 'assets/vendor/highlight.js/11.11.1/highlight.min.js';
const HIGHLIGHT_STYLE_BASE = 'assets/vendor/highlight.js/11.11.1/styles';
const HIGHLIGHT_STYLE_RENAMES = {
  'atelier-cave-dark.min.css': 'base16/atelier-cave.min.css',
  'atelier-cave-light.min.css': 'base16/atelier-cave-light.min.css',
  'atelier-dune-dark.min.css': 'base16/atelier-dune.min.css',
  'atelier-dune-light.min.css': 'base16/atelier-dune-light.min.css',
  'atelier-estuary-dark.min.css': 'base16/atelier-estuary.min.css',
  'atelier-estuary-light.min.css': 'base16/atelier-estuary-light.min.css',
  'atelier-forest-dark.min.css': 'base16/atelier-forest.min.css',
  'atelier-forest-light.min.css': 'base16/atelier-forest-light.min.css',
  'atelier-heath-dark.min.css': 'base16/atelier-heath.min.css',
  'atelier-heath-light.min.css': 'base16/atelier-heath-light.min.css',
  'atelier-lakeside-dark.min.css': 'base16/atelier-lakeside.min.css',
  'atelier-lakeside-light.min.css': 'base16/atelier-lakeside-light.min.css',
  'atelier-plateau-dark.min.css': 'base16/atelier-plateau.min.css',
  'atelier-plateau-light.min.css': 'base16/atelier-plateau-light.min.css',
  'atelier-savanna-dark.min.css': 'base16/atelier-savanna.min.css',
  'atelier-savanna-light.min.css': 'base16/atelier-savanna-light.min.css',
  'atelier-seaside-dark.min.css': 'base16/atelier-seaside.min.css',
  'atelier-seaside-light.min.css': 'base16/atelier-seaside-light.min.css',
  'atelier-sulphurpool-dark.min.css': 'base16/atelier-sulphurpool.min.css',
  'atelier-sulphurpool-light.min.css': 'base16/atelier-sulphurpool-light.min.css',
  'darkula.min.css': 'base16/darcula.min.css',
  'dracula.min.css': 'base16/dracula.min.css',
  'github-gist.min.css': 'github.min.css',
  'gruvbox-dark.min.css': 'base16/gruvbox-dark-hard.min.css',
  'gruvbox-light.min.css': 'base16/gruvbox-light-hard.min.css',
  'hopscotch.min.css': 'base16/hopscotch.min.css',
  'kimbie.dark.min.css': 'kimbie-dark.min.css',
  'kimbie.light.min.css': 'kimbie-light.min.css',
  'ocean.min.css': 'base16/ocean.min.css',
  'qtcreator_dark.min.css': 'qtcreator-dark.min.css',
  'qtcreator_light.min.css': 'qtcreator-light.min.css',
  'railscasts.min.css': 'base16/railscasts.min.css',
  'solarized-dark.min.css': 'base16/solarized-dark.min.css',
  'solarized-light.min.css': 'base16/solarized-light.min.css',
  'tomorrow.min.css': 'base16/tomorrow.min.css',
  'tomorrow-night.min.css': 'base16/tomorrow-night.min.css',
  'tomorrow-night-eighties.min.css': 'base16/eighties.min.css',
  'zenburn.min.css': 'base16/zenburn.min.css'
};
const TODAY = new Date().toISOString().slice(0, 10);

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const rewriteHighlightStyleUrls = (html) => html.replace(
  /https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/highlight\.js\/9\.5\.0\/styles\/([^"']+)/g,
  (_, style) => `${HIGHLIGHT_STYLE_BASE}/${HIGHLIGHT_STYLE_RENAMES[style] || style}`
).replace(
  /https:\/\/cdn\.jsdelivr\.net\/npm\/@highlightjs\/cdn-assets@11\.11\.1\/styles\/([^"']+)/g,
  (_, style) => `${HIGHLIGHT_STYLE_BASE}/${HIGHLIGHT_STYLE_RENAMES[style] || style}`
);

const googleTagManagerBody = () => `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;

const rewriteAnalytics = (html) => html
  .replace(/G-WT6N5R6W6Z/g, GA_MEASUREMENT_ID)
  .replace(new RegExp(`<script>\\(function\\(w,d,s,l,i\\)\\{[\\s\\S]*?googletagmanager\\.com/gtm\\.js\\?id='\\+i\\+dl;f\\.parentNode\\.insertBefore\\(j,f\\);\\}\\)\\(window,document,'script','dataLayer','GTM-[A-Z0-9]+'\\);</script>`, 'g'), '')
  .replace(/<noscript><iframe src="https:\/\/www\.googletagmanager\.com\/ns\.html\?id=GTM-[A-Z0-9]+"[\s\S]*?<\/iframe><\/noscript>/g, '')
  .replace(/<body>/i, `<body>${googleTagManagerBody()}`);

const rewriteHtml = (html, page, linkMap, isHome = false, isNotFound = false, indexable = true) => {
  let next = rewriteAnalytics(html);
  next = next.replace(/<title>[\s\S]*?(?=<link rel="icon")/i, renderHeadMeta({ meta: page.meta, indexable: indexable && !isNotFound }));
  next = next.replace(/<base href="\/online-tools\/">/gi, '<base href="/">');
  next = next.replace(/\/online-tools\//g, '/');
  next = next.replace(/https:\/\/github\.com\/itisuniqueofficial-gh\/discussions/g, CONTACT_URL);
  next = next.replace(/<h2>Online Tools<\/h2>/g, '<h2>Online Tools</h2>');
  next = next.replace(/alt="Logo"/g, 'alt="Online Tools logo"');
  next = rewriteInternalToolLinks(next, linkMap);
  next = next.replace(/document\.removeEventListener\(event\.type, initGTMOnEvent\);/g, 'document.removeEventListener(e.type, initGTMOnEvent);');
  next = next.replace(/<script src="https:\/\/code\.jquery\.com\/jquery-[^"]+\.min\.js"(?:\s+integrity="[^"]*")?(?:\s+crossorigin="[^"]*")? defer><\/script>/g, JQUERY_SCRIPT);
  next = next.replace(/<script src="assets\/vendor\/jquery\/3\.7\.1\/jquery\.min\.js" defer><\/script>/g, JQUERY_SCRIPT);
  next = next.replace(/js\/main\.js\?v=\d+/g, 'js/main.js?v=43');
  next = next.replace(/https:\/\/artf\.github\.io\/grapick\/dist\/grapick\.min\.css/g, GRAPICK_CSS);
  next = next.replace(/https:\/\/artf\.github\.io\/grapick\/dist\/grapick\.min\.js/g, GRAPICK_JS);
  next = next.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/grapick@0\.1\.13\/dist\/grapick\.min\.(css|js)/g, (_, ext) => ext === 'css' ? GRAPICK_CSS : GRAPICK_JS);
  next = next.replace(new RegExp(`(<link rel="stylesheet" href="${escapeRegExp(GRAPICK_CSS)}") integrity="[^"]+" crossorigin="anonymous"`, 'g'), '$1');
  next = next.replace(new RegExp(`(<noscript><link rel="stylesheet" href="${escapeRegExp(GRAPICK_CSS)}") integrity="[^"]+" crossorigin="anonymous"`, 'g'), '$1');
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/crypto-js\/4\.2\.0\/crypto-js\.min\.js/g, CRYPTO_JS);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/js-sha3\/0\.9\.3\/sha3\.min\.js/g, JS_SHA3);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/js-sha1\/0\.7\.0\/sha1\.min\.js/g, JS_SHA1);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/js-sha256\/0\.11\.0\/sha256\.min\.js/g, JS_SHA256);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/js-sha512\/0\.9\.0\/sha512\.min\.js/g, JS_SHA512);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/tinyColorPicker\/1\.1\.1\/jqColorPicker\.min\.js/g, TINY_COLOR_PICKER);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/tinyColorPicker\/1\.1\.1\/colors\.min\.js/g, TINY_COLOR_PICKER_COLORS);
  next = next.replace(/https:\/\/nf404\.github\.io\/crypto-api\/crypto-api\.min\.js/g, CRYPTO_API);
  next = next.replace(/https:\/\/pfau-software\.de\/json-viewer\/dist\/iife\/index\.js/g, JSON_VIEWER);
  next = next.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/highlight\.js\/(?:9\.5\.0|11\.11\.1)\/highlight\.min\.js/g, HIGHLIGHT_JS);
  next = next.replace(/src: 'assets\/vendor\/(?:crypto-js\/4\.2\.0\/crypto-js\.js|crypto-api\/latest\/crypto-api\.min\.js|json-viewer\/iife\/index\.js|js-sha3\/0\.9\.3\/sha3\.min\.js|js-sha1\/0\.7\.0\/sha1\.min\.js|js-sha256\/0\.11\.0\/sha256\.min\.js|js-sha512\/0\.9\.0\/sha512\.min\.js|tinyColorPicker\/1\.1\.1\/(?:jqColorPicker|colors)\.min\.js|highlight\.js\/11\.11\.1\/highlight\.min\.js|grapick\/0\.1\.13\/grapick\.min\.js)',\s*\r?\n(?:\s*integrity: '[^']+',\s*\r?\n)?(?:\s*crossOrigin: '[^']+',\s*\r?\n)?/g, (match) => match.replace(/\s*integrity: '[^']+',\s*\r?\n/g, '').replace(/\s*crossOrigin: '[^']+',\s*\r?\n/g, ''));
  next = rewriteHighlightStyleUrls(next);

  if (isHome) {
    next = next.replace(/<header><h1>[\s\S]*?<\/h1><p>[\s\S]*?<\/p><\/header>/i, `<header><h1>${escapeHtml(FULL_SITE_NAME)}</h1><p>${escapeHtml(page.meta.description)}</p></header>`);
  } else if (!isNotFound) {
    next = next.replace(/<header><h1>[\s\S]*?<\/h1><p>[\s\S]*?<\/p><\/header>/i, `<header><h1>${escapeHtml(page.meta.name)}</h1><p>${escapeHtml(longDescription(page.meta.name))}</p></header>`);
  }
  return next;
};

const htmlFiles = execSync('git ls-files "*.html"', { cwd: ROOT, encoding: 'utf8' })
  .split(/\r?\n/)
  .filter(Boolean)
  .filter((file) => !/^[^/]+-online\/index\.html$/i.test(file))
  .map((file) => path.join(ROOT, file));

const sourcePages = htmlFiles
  .map((file) => {
    const rel = toPosix(path.relative(ROOT, file));
    const html = fs.readFileSync(file, 'utf8');
    if (rel === '404.html' || !/<header><h1>/i.test(html)) return null;
    const isHome = rel === 'index.html';
    const raw = rawTitle(html, rel);
    const name = isHome ? FULL_SITE_NAME : seoName(extractH1(html) || raw, rel);
    const slug = isHome ? '' : slugify(name);
    const url = isHome ? canonicalForSlug('', true) : canonicalForSlug(slug, false);
    const meta = resolvePageMeta({ rel, html, slug, isHome });
    return { rel, html, name, slug, url, description: meta.description, file, isHome, meta };
  })
  .filter(Boolean);

const linkMap = buildLinkMap(sourcePages);
const canonicalPages = new Map();
const pageRank = (page) => {
  if (page.isHome) return 0;
  if (!page.rel.includes('/') && page.rel.endsWith('.html')) return 1;
  if (page.rel === `${page.slug}/index.html`) return 2;
  return 3;
};

for (const page of sourcePages) {
  const key = page.slug || '__home__';
  const existing = canonicalPages.get(key);
  if (!existing || pageRank(page) < pageRank(existing)) canonicalPages.set(key, page);
}

const pages = [...canonicalPages.values()].sort((a, b) => a.url.localeCompare(b.url));

for (const file of htmlFiles) {
  const rel = toPosix(path.relative(ROOT, file));
  const sourcePage = sourcePages.find((page) => page.rel === rel);
  const html = sourcePage?.html || fs.readFileSync(file, 'utf8');
  if (rel === '404.html') {
    const notFound = { meta: resolvePageMeta({ rel, html, slug: '', isHome: false }) };
    notFound.meta.url = `${BASE_URL}/404.html`;
    notFound.meta.pageType = 'notfound';
    notFound.meta.name = 'Page Not Found';
    notFound.meta.title = `Page Not Found - ${SITE_NAME}`;
    notFound.meta.description = pageOverrides['404.html'].description;
    notFound.meta.robots = 'noindex, follow';
    notFound.meta.includeInSitemap = false;
    notFound.meta.keywords = '404, page not found, online tools';
    fs.writeFileSync(file, rewriteHtml(html, notFound, linkMap, false, true, false));
    continue;
  }
  if (!/<header><h1>/i.test(html)) {
    fs.writeFileSync(file, html.replace(/\/online-tools\//g, '/'));
    continue;
  }
  const isCanonicalLocation = sourcePage.isHome || rel === `${sourcePage.slug}/index.html`;
  const updated = rewriteHtml(html, sourcePage, linkMap, sourcePage.isHome, false, isCanonicalLocation);
  fs.writeFileSync(file, updated);
}

for (const page of pages.filter((page) => page.slug)) {
  const outDir = path.join(ROOT, page.slug);
  fs.mkdirSync(outDir, { recursive: true });
  const sourceHtml = fs.readFileSync(page.file, 'utf8');
  const cleanHtml = rewriteHtml(sourceHtml, page, linkMap, false, false, true);
  fs.writeFileSync(path.join(outDir, 'index.html'), cleanHtml);
}

const sitemapPages = pages.filter((p) => p.meta?.includeInSitemap !== false);
writeSitemap(path.join(ROOT, 'sitemap.xml'), sitemapPages.map((p) => ({ url: p.url })), TODAY);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'ads.txt'), '# No authorized advertising sellers are configured for this site.\n');
const redirectLines = [...linkMap]
  .filter(([from]) => from.startsWith('/'))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([from, to]) => `${from} ${to} 301`);
redirectLines.push('/:slug/index.html /:slug/ 301', '/tools/:tool /:tool/ 301');
fs.writeFileSync(path.join(ROOT, '_redirects'), `${redirectLines.join('\n')}\n`);
const paletteCss = (css) => css
  .replace(/box-shadow:[^;}]+/g, 'box-shadow:none')
  .replace(/(?:linear|radial)-gradient\([^)]*\)/g, '#F7F7F7')
  .replace(/#[0-9a-fA-F]{3,8}\b/g, (color) => {
    const normalized = color.toLowerCase();
    if (['#fff', '#ffffff', '#eeeeee', '#f9fafb', '#f3f4f6'].includes(normalized)) return '#FFFFFF';
    if (['#e5e5e5', '#e5e7eb', '#ddd', '#ccc', '#d1d5db'].includes(normalized)) return '#E5E5E5';
    if (['#f7f7f7'].includes(normalized)) return '#F7F7F7';
    if (['#dc2626', '#b91c1c', '#00adb5', '#2563eb', '#31a7f4', '#3ec972'].includes(normalized)) return '#DC2626';
    if (['#6b7280', '#393e46', '#4b5563', '#6c757d', '#9ca3af'].includes(normalized)) return '#6B7280';
    if (['#000', '#000000', '#0a0a0a', '#111111', '#111827', '#1a1a1a', '#1e1e1e', '#1f2937', '#222831', '#272822', '#090808'].includes(normalized)) return '#111111';
    return '#6B7280';
  })
  .replace(/rgba?\([^)]*\)/g, '#E5E5E5')
  .replace(/#FFFFFF-space/g, 'white-space')
  .replace(/(:|\s)black(?=\s*[;}])/gi, '$1#111111')
  .replace(/(:|\s)white(?=\s*[;}])/gi, '$1#FFFFFF')
  .replace(/--var-primary:\s*#[0-9a-fA-F]{6}/g, '--var-primary: #DC2626')
  .replace(/--var-blue:\s*#[0-9a-fA-F]{6}/g, '--var-blue: #DC2626')
  .replace(/--var-green:\s*#[0-9a-fA-F]{6}/g, '--var-green: #DC2626')
  .replace(/--var-red:\s*#[0-9a-fA-F]{6}/g, '--var-red: #DC2626')
  .replace(/--var-white:\s*#[0-9a-fA-F]{6}/g, '--var-white: #FFFFFF')
  .replace(/--var-gray:\s*#[0-9a-fA-F]{6}/g, '--var-gray: #F7F7F7')
  .replace(/--var-gray-100:\s*#[0-9a-fA-F]{6}/g, '--var-gray-100: #FFFFFF')
  .replace(/--var-gray-200:\s*#[0-9a-fA-F]{6}/g, '--var-gray-200: #F7F7F7')
  .replace(/--var-gray-300:\s*#[0-9a-fA-F]{6}/g, '--var-gray-300: #E5E5E5')
  .replace(/--var-gray-400:\s*#[0-9a-fA-F]{6}/g, '--var-gray-400: #E5E5E5')
  .replace(/--var-gray-500:\s*#[0-9a-fA-F]{6}/g, '--var-gray-500: #6B7280')
  .replace(/--var-gray-600:\s*#[0-9a-fA-F]{6}/g, '--var-gray-600: #6B7280')
  .replace(/--var-gray-700:\s*#[0-9a-fA-F]{6}/g, '--var-gray-700: #111111')
  .replace(/--var-gray-800:\s*#[0-9a-fA-F]{6}/g, '--var-gray-800: #111111')
  .replace(/--var-gray-900:\s*#[0-9a-fA-F]{6}/g, '--var-gray-900: #111111')
  .replace(/--var-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-bg-color: #FFFFFF')
  .replace(/--var-main-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-main-bg-color: #F7F7F7')
  .replace(/--var-font-color:\s*#[0-9a-fA-F]{6}/g, '--var-font-color: #111111')
  .replace(/--var-border-color:\s*#[0-9a-fA-F]{6}/g, '--var-border-color: #E5E5E5')
  .replace(/--var-title-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-title-bg-color: #F7F7F7')
  .replace(/--var-sidebar-link-color:\s*#[0-9a-fA-F]{6}/g, '--var-sidebar-link-color: #6B7280')
  .replace(/--var-sidebar-link-color-hover:\s*#[0-9a-fA-F]{6}/g, '--var-sidebar-link-color-hover: #111111')
  .replace(/--var-sidebar-color:\s*#[0-9a-fA-F]{6}/g, '--var-sidebar-color: #FFFFFF')
  .replace(/--var-button-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-button-bg-color: #DC2626')
  .replace(/--var-button-hover-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-button-hover-bg-color: #B91C1C')
  .replace(/--var-icon-hover-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-icon-hover-bg-color: #FEF2F2')
  .replace(/--var-input-color:\s*#[0-9a-fA-F]{6}/g, '--var-input-color: #111111')
  .replace(/--var-input-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-input-bg-color: #FFFFFF')
  .replace(/--var-textarea-color:\s*#[0-9a-fA-F]{6}/g, '--var-textarea-color: #111111')
  .replace(/--var-textarea-bg-color:\s*#[0-9a-fA-F]{6}/g, '--var-textarea-bg-color: #FFFFFF');

const sidebarContrastFix = `
:root{--color-dark:#111111;--color-white:#ffffff;--color-soft-bg:#f7f7f7;--color-border:#e5e5e5;--color-red:#dc2626;--color-red-hover:#b91c1c;--color-red-faint:#fef2f2;--color-muted:#6b7280}
.sidebar,.sidebar *,.menu,.menu *,.nav,.nav *,.accordion,.accordion *,.category,.category *,.tool-list,.tool-list *,#sidebar,#sidebar *{color:var(--color-dark) !important}
.sidebar,#sidebar{background:var(--color-soft-bg) !important;border-right:1px solid var(--color-border)}
.sidebar a,.sidebar button,.sidebar .menu-item,.sidebar .category-title,#sidebar a,#sidebar button,#sidebar .menu-item,#sidebar .category-title{color:var(--color-dark) !important}
.sidebar a:hover,.sidebar button:hover,.sidebar .menu-item:hover,#sidebar a:hover,#sidebar button:hover,#sidebar .menu-item:hover{color:var(--color-red) !important;background:var(--color-red-faint) !important}
.sidebar .active,.sidebar .active *,#sidebar .active,#sidebar .active *{color:var(--color-red) !important;font-weight:600}
.sidebar svg,.sidebar i,#sidebar svg,#sidebar i{color:var(--color-muted) !important}
`;

const withSidebarContrastFix = (css) => `${css.replace(/\n?:root\{--color-dark:[\s\S]*?#sidebar svg,#sidebar i\{color:var\(--color-muted\) !important\}\n?/, '')}${sidebarContrastFix}`;

for (const cssFile of [path.join(ROOT, 'css', 'style.css'), path.join(ROOT, 'css', 'qrcode.css')]) {
  if (fs.existsSync(cssFile)) {
    const updatedCss = paletteCss(fs.readFileSync(cssFile, 'utf8'));
    fs.writeFileSync(cssFile, cssFile.endsWith(`${path.sep}style.css`) ? withSidebarContrastFix(updatedCss) : updatedCss);
  }
}

console.log(`Rebranded ${pages.length} pages and generated ${pages.length - 1} clean URL copies.`);
