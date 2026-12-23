import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { seoConfig } from './config.js';

const ROOT = process.cwd();
const BASE = seoConfig.siteUrl;

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

const errors = [];
const warnings = [];
const addErr = (page, msg) => errors.push({ page, msg });
const addWarn = (page, msg) => warnings.push({ page, msg });

const htmlFiles = execSync('git ls-files "*.html"', { cwd: ROOT, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean)
  .filter((f) => !f.startsWith('tmp/'));

const pages = htmlFiles.map((rel) => {
  const html = read(rel);
  const pick = (re) => html.match(re)?.[1] ?? null;
  const pickAll = (re) => [...html.matchAll(re)].map((m) => m[1]);
  return {
    rel,
    html,
    title: pick(/<title>([\s\S]*?)<\/title>/i),
    description: pick(/<meta name="description" content="([^"]*)">/i),
    canonical: pick(/<link rel="canonical" href="([^"]*)">/i),
    robots: pick(/<meta name="robots" content="([^"]*)">/i),
    ogTitle: pick(/<meta property="og:title" content="([^"]*)">/i),
    ogDesc: pick(/<meta property="og:description" content="([^"]*)">/i),
    ogUrl: pick(/<meta property="og:url" content="([^"]*)">/i),
    ogImage: pick(/<meta property="og:image" content="([^"]*)">/i),
    twitterCard: pick(/<meta name="twitter:card" content="([^"]*)">/i),
    twitterTitle: pick(/<meta name="twitter:title" content="([^"]*)">/i),
    twitterDesc: pick(/<meta name="twitter:description" content="([^"]*)">/i),
    twitterImage: pick(/<meta name="twitter:image" content="([^"]*)">/i),
    author: pick(/<meta name="author" content="([^"]*)">/i),
    h1: pick(/<h1[^>]*>([\s\S]*?)<\/h1>/i),
    canonicals: pickAll(/<link rel="canonical" href="([^"]*)">/gi),
    ldjson: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) => m[1])
  };
});

const indexable = pages.filter((p) => p.robots === 'index, follow');
const nonIndexable = pages.filter((p) => p.robots !== 'index, follow');

// titles/descriptions
for (const p of indexable) {
  if (!p.title) addErr(p.rel, 'Missing <title>');
  if (!p.description) addErr(p.rel, 'Missing meta description');
  if (p.title && p.title.length < 10) addWarn(p.rel, `Title very short (${p.title.length} chars)`);
  if (p.description && p.description.length < 50) addWarn(p.rel, `Description very short (${p.description.length} chars)`);
  if (p.description && p.description.length > 170) addWarn(p.rel, `Description long (${p.description.length} chars)`);
}
for (const p of nonIndexable) {
  if (!p.title && p.h1) addWarn(p.rel, 'Missing <title> on non-indexable page');
}

// duplicates among indexable
const titleMap = new Map();
const descMap = new Map();
for (const p of indexable) {
  if (p.title) titleMap.set(p.title, [...(titleMap.get(p.title) || []), p.rel]);
  if (p.description) descMap.set(p.description, [...(descMap.get(p.description) || []), p.rel]);
}
for (const [title, rels] of titleMap) {
  if (rels.length > 1) addErr(rels.join(', '), `Duplicate title: "${title}"`);
}
for (const [desc, rels] of descMap) {
  if (rels.length > 1) addErr(rels.join(', '), `Duplicate description: "${desc.slice(0, 80)}..."`);
}

// canonical
for (const p of pages) {
  if (p.canonicals.length > 1) addErr(p.rel, `Multiple canonical tags (${p.canonicals.length})`);
  if (p.canonical) {
    if (!p.canonical.startsWith(BASE + '/')) addErr(p.rel, `Canonical not on canonical domain: ${p.canonical}`);
    try { new URL(p.canonical); } catch { addErr(p.rel, `Invalid canonical URL: ${p.canonical}`); }
  } else if (p.h1) {
    addWarn(p.rel, 'Missing canonical URL');
  }
  if (p.robots === 'index, follow') {
    if (!p.canonical) addErr(p.rel, 'Indexable page missing canonical');
    if (p.canonical && p.ogUrl && p.canonical !== p.ogUrl) addErr(p.rel, `Canonical/og:url mismatch: ${p.canonical} vs ${p.ogUrl}`);
  }
}

// OG / Twitter
for (const p of indexable) {
  if (!p.ogTitle) addErr(p.rel, 'Missing og:title');
  if (!p.ogDesc) addErr(p.rel, 'Missing og:description');
  if (!p.ogUrl) addErr(p.rel, 'Missing og:url');
  if (!p.ogImage) addErr(p.rel, 'Missing og:image');
  if (!p.twitterCard) addErr(p.rel, 'Missing twitter:card');
  if (!p.twitterTitle) addErr(p.rel, 'Missing twitter:title');
  if (!p.twitterDesc) addErr(p.rel, 'Missing twitter:description');
  if (!p.twitterImage) addErr(p.rel, 'Missing twitter:image');
}

// author attribution on indexable tool/home pages
for (const p of indexable) {
  if (!p.author) addErr(p.rel, 'Missing author meta');
  else if (p.author !== seoConfig.author.name) addWarn(p.rel, `Unexpected author meta: ${p.author}`);
  if (!p.html.includes(`rel="author" href="${seoConfig.author.url}"`)) addErr(p.rel, 'Missing author portfolio link');
}

// JSON-LD
for (const p of indexable) {
  if (p.ldjson.length === 0) addErr(p.rel, 'Missing JSON-LD structured data');
  const seenTypes = new Set();
  for (const block of p.ldjson) {
    let obj;
    try { obj = JSON.parse(block); } catch (e) { addErr(p.rel, `Invalid JSON-LD: ${e.message}`); continue; }
    const type = obj['@type'];
    if (!type) addErr(p.rel, 'JSON-LD missing @type');
    const key = type + '|' + (obj.url || obj.name || '');
    if (seenTypes.has(key)) addErr(p.rel, `Duplicate JSON-LD block: ${type}`);
    seenTypes.add(key);
    // basic accuracy checks
    if (obj.url && typeof obj.url === 'string' && !obj.url.startsWith(BASE)) {
      const allowed = obj.url === seoConfig.author.url;
      if (!allowed) addWarn(p.rel, `JSON-LD url outside canonical domain: ${obj.url}`);
    }
    if (Array.isArray(obj.sameAs)) {
      for (const u of obj.sameAs) {
        if (typeof u === 'string' && u !== seoConfig.author.url && u !== seoConfig.author.x && !u.startsWith(BASE)) {
          addWarn(p.rel, `JSON-LD sameAs unexpected URL: ${u}`);
        }
      }
    }
  }
}
// 404 should not be indexed / should not have misleading schema
const notFound = pages.find((p) => p.rel === '404.html');
if (notFound) {
  if (notFound.robots !== 'noindex, follow') addErr('404.html', `404 robots should be noindex, follow (got ${notFound.robots})`);
  if (notFound.ldjson.length > 0) addWarn('404.html', '404 page has JSON-LD (usually unnecessary)');
}

// sitemap
if (!exists('sitemap.xml')) {
  addErr('sitemap.xml', 'Missing sitemap.xml');
} else {
  const xml = read('sitemap.xml');
  try {
    // basic XML parse via quick check
    if (!xml.includes('<urlset') || !xml.includes('</urlset>')) addErr('sitemap.xml', 'Invalid sitemap structure');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const seen = new Set();
    for (const loc of locs) {
      if (seen.has(loc)) addErr('sitemap.xml', `Duplicate URL: ${loc}`);
      seen.add(loc);
      if (!loc.startsWith(BASE + '/')) addErr('sitemap.xml', `Non-canonical domain URL: ${loc}`);
      if (!loc.endsWith('/')) addErr('sitemap.xml', `URL does not end with /: ${loc}`);
      try { new URL(loc); } catch { addErr('sitemap.xml', `Invalid URL: ${loc}`); }
      if (loc.includes('404')) addErr('sitemap.xml', `404 URL in sitemap: ${loc}`);
    }
    // sitemap URLs should be indexable pages
    const indexableCanonicals = new Set(indexable.map((p) => p.canonical).filter(Boolean));
    for (const loc of locs) {
      if (!indexableCanonicals.has(loc)) addErr('sitemap.xml', `Sitemap URL is not an indexable canonical page: ${loc}`);
    }
    // indexable canonical pages should be in sitemap (except where intentionally excluded)
    for (const p of indexable) {
      if (p.canonical && !seen.has(p.canonical)) addWarn(p.rel, `Indexable canonical page missing from sitemap: ${p.canonical}`);
    }
  } catch (e) {
    addErr('sitemap.xml', `Sitemap validation failed: ${e.message}`);
  }
}

// robots.txt
if (!exists('robots.txt')) {
  addErr('robots.txt', 'Missing robots.txt');
} else {
  const robots = read('robots.txt');
  const expectedSitemapLine = `sitemap: ${BASE}/sitemap.xml`.toLowerCase();
  const hasSitemapDirective = robots.split(/\r?\n/).some((line) => line.trim().toLowerCase() === expectedSitemapLine);
  if (!hasSitemapDirective) addErr('robots.txt', 'Missing or incorrect Sitemap directive');
  if (/Disallow:\s*\/\s*$/m.test(robots) && !/Allow:\s*\/\s*$/m.test(robots)) addErr('robots.txt', 'Robots blocks all crawling');
}

// internal link check (local hrefs)
const fileSet = new Set(htmlFiles);
const cleanUrlDirs = new Set(htmlFiles.filter((f) => f.endsWith('/index.html')).map((f) => f.replace(/\/index\.html$/, '')));
for (const p of pages) {
  const hrefs = [...p.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (/^(?:[a-z]+:|#|mailto:|tel:|data:)/i.test(href)) continue;
    const clean = href.split(/[?#]/)[0];
    if (!clean || clean === '/') continue;
    const local = clean.replace(/^\//, '');
    if (!local) continue;
    // accept existing file, existing clean dir, or known redirect source (skip full redirect validation)
    const asFile = local.replace(/\/$/, '');
    const ok = exists(local) || exists(asFile) || exists(path.join(local, 'index.html')) || exists(asFile + '.html') || fileSet.has(local) || fileSet.has(asFile) || cleanUrlDirs.has(asFile);
    // also allow /assets/..., images, css, js
    if (!ok && !local.startsWith('assets/') && !local.startsWith('images/') && !local.startsWith('css/') && !local.startsWith('js/')) {
      // don't hard-fail on potential redirect-handled paths; warn
      addWarn(p.rel, `Internal link target not found locally: ${href}`);
    }
  }
}

// report
const print = (items, label) => {
  if (items.length === 0) return;
  console.log(`\n${label} (${items.length}):`);
  for (const it of items.slice(0, 200)) console.log(`- [${it.page}] ${it.msg}`);
  if (items.length > 200) console.log(`... and ${items.length - 200} more`);
};

console.log(`SEO validation: ${pages.length} HTML files scanned (${indexable.length} indexable, ${nonIndexable.length} non-indexable).`);
print(errors, 'ERRORS');
print(warnings, 'WARNINGS');

if (errors.length === 0) {
  console.log('\nSEO validation passed with no critical errors.');
} else {
  console.log(`\nSEO validation failed with ${errors.length} error(s).`);
  process.exit(1);
}
