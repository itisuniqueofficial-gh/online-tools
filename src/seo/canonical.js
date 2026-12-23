import { seoConfig } from './config.js';

export const toPosix = (file) => file.replace(/\\/g, '/');

export const cleanPath = (value) => value.replace(/^\/+/, '').replace(/\/+$/, '');

export const slugify = (value) => value
  .toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/\+/g, ' plus ')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

export const normalizeUrl = (url) => {
  const u = new URL(url, seoConfig.siteUrl);
  if (u.origin !== new URL(seoConfig.siteUrl).origin) return u.toString();
  let p = u.pathname;
  if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  u.pathname = p.replace(/\/{2,}/g, '/');
  return u.toString();
};

export const canonicalForSlug = (slug, isHome = false) => normalizeUrl(isHome ? `${seoConfig.siteUrl}/` : `${seoConfig.siteUrl}/${slug}/`);

export const legacyPaths = (rel, slug) => {
  if (!slug) return [];
  const withoutHtml = rel.replace(/\/index\.html$/i, '').replace(/\.html$/i, '');
  const normalized = cleanPath(withoutHtml);
  const hyphenAlias = cleanPath(normalized.replace(/_/g, '-'));
  const candidates = new Set([normalized, hyphenAlias]);
  if (!normalized.includes('/')) candidates.add(slugify(normalized));

  const paths = new Set();
  for (const candidate of candidates) {
    if (!candidate || candidate === slug) continue;
    paths.add(`/${candidate}`);
    paths.add(`/${candidate}/`);
    paths.add(`/${candidate}.html`);
    paths.add(`/${candidate}/index.html`);
  }

  if (/\.html$/i.test(rel)) paths.add(`/${rel}`);
  if (/\/index\.html$/i.test(rel)) paths.add(`/${rel}`);
  return [...paths].filter((legacyPath) => legacyPath !== `/${slug}/` && legacyPath !== `/${slug}/index.html`);
};

export const buildLinkMap = (pages) => {
  const map = new Map();
  for (const page of pages.filter((page) => page.slug)) {
    const canonical = `/${page.slug}/`;
    for (const legacyPath of legacyPaths(page.rel, page.slug)) {
      map.set(legacyPath, canonical);
      map.set(legacyPath.slice(1), canonical);
    }
  }
  return map;
};

export const rewriteInternalToolLinks = (html, linkMap) => html.replace(/href=(['"])([^'"]+)\1/g, (match, quote, href) => {
  if (/^(?:[a-z][a-z0-9+.-]*:|#|\?|mailto:|tel:)/i.test(href)) return match;
  const [pathPart, suffix = ''] = href.split(/(?=[?#])/, 2);
  const canonical = linkMap.get(pathPart) || linkMap.get(pathPart.replace(/^\.\//, ''));
  return canonical ? `href=${quote}${canonical}${suffix}${quote}` : match;
});
