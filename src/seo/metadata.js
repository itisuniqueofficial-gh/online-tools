import { seoConfig, pageOverrides } from './config.js';
import { canonicalForSlug } from './canonical.js';
import { buildStructuredData, renderStructuredData } from './structured-data.js';

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

export const normalizeSeoName = (name) => name
  .replace(/\bFile File Hash Generator Online\b/gi, 'File Hash Generator Online')
  .replace(/\bConverter Converter Online\b/gi, 'Converter Online')
  .replace(/\bSignature Generator Message Online\b/gi, 'Signature Generator Online')
  .replace(/\s+/g, ' ')
  .trim();

export const seoName = (raw, rel) => {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (rel === 'index.html') return seoConfig.fullSiteName;
  if (/\bOnline$/i.test(clean)) return normalizeSeoName(clean);
  if (/key generator/i.test(clean)) return normalizeSeoName(clean.replace(/key generator/i, 'Key Generator Online'));
  if (/file|checksum/i.test(clean)) {
    const base = clean.replace(/\s*(File|Checksum)$/i, '').replace(/\s+File\s+Hash$/i, '').trim();
    if (/encode/i.test(clean)) return normalizeSeoName(`${base.replace(/\s*Encode\s*/i, ' ')} File Encoder Online`);
    if (/decode/i.test(clean)) return normalizeSeoName(`${base.replace(/\s*Decode\s*/i, ' ')} File Decoder Online`);
    return normalizeSeoName(`${base} File Hash Generator Online`);
  }
  if (/encode/i.test(clean)) return normalizeSeoName(clean.replace(/\bEncode\b/i, 'Encoder') + ' Online');
  if (/decode/i.test(clean)) return normalizeSeoName(clean.replace(/\bDecode\b/i, 'Decoder') + ' Online');
  if (/encrypt/i.test(clean)) return normalizeSeoName(clean.replace(/\bEncrypt\b/i, 'Encryption Tool') + ' Online');
  if (/decrypt/i.test(clean)) return normalizeSeoName(clean.replace(/\bDecrypt\b/i, 'Decryption Tool') + ' Online');
  if (/sign/i.test(clean)) return normalizeSeoName(clean.replace(/\bSign\b/i, 'Signature Generator') + ' Online');
  if (/verify/i.test(clean)) return normalizeSeoName(clean.replace(/\bVerify\b/i, 'Signature Verification Tool') + ' Online');
  if (/formatter/i.test(clean)) return normalizeSeoName(clean.replace(/\bFormatter\b/i, 'Formatter Online'));
  if (/minifier/i.test(clean)) return normalizeSeoName(clean.replace(/\bMinifier\b/i, 'Minifier Online'));
  if (/viewer/i.test(clean)) return normalizeSeoName(clean.replace(/\bViewer\b/i, 'Viewer Online'));
  if (/validator/i.test(clean)) return normalizeSeoName(clean.replace(/\bValidator\b/i, 'Validator Online'));
  if (/syntax highlight/i.test(clean)) return normalizeSeoName('Syntax Highlighter Online');
  if (/qr code/i.test(clean)) return normalizeSeoName(clean.includes('Embed') ? 'QR Code Embed Tool Online' : 'QR Code Generator Online');
  if (/case/i.test(clean)) return normalizeSeoName(`${clean.replace(/^Convert\s+/i, '')} Converter Online`);
  if (/CRC/i.test(clean)) return normalizeSeoName('CRC Checksum Calculator Online');
  return normalizeSeoName(`${clean} Hash Generator Online`);
};

const actionFor = (name) => {
  if (/File Hash/i.test(name)) return 'calculate a checksum from a local file';
  if (/Hash/i.test(name)) return 'generate a hash from text or encoded input';
  if (/Encoder/i.test(name)) return 'encode text or files into the selected format';
  if (/Decoder/i.test(name)) return 'decode text or files back into readable data';
  if (/Encryption/i.test(name)) return 'encrypt text or files directly in the browser';
  if (/Decryption/i.test(name)) return 'decrypt text or files with matching options';
  if (/Formatter/i.test(name)) return 'format structured data for easier reading';
  if (/Minifier/i.test(name)) return 'compress structured data by removing unnecessary characters';
  if (/Validator/i.test(name)) return 'validate structured data and find syntax issues';
  if (/Viewer/i.test(name)) return 'inspect structured data in a readable view';
  if (/Case Converter/i.test(name) || /Converter Online/i.test(name)) return 'convert text casing for code, URLs, and content';
  if (/QR Code/i.test(name)) return 'create QR codes from text, links, or custom data';
  if (/Signature/i.test(name)) return 'create or verify digital signatures';
  if (/Key Generator/i.test(name)) return 'generate cryptographic key pairs in the browser';
  return 'process data quickly in your browser';
};

export const shortDescription = (name) => {
  const text = `${name} helps you ${actionFor(name)}. Free browser-based web utility with clean output and no setup.`;
  return text.length <= 158 ? text : `${name} is a free browser tool to ${actionFor(name)} with clean output and no setup.`.slice(0, 158);
};

export const longDescription = (name) => `${name} helps you ${actionFor(name)} without installing software. Use it for development, data cleanup, SEO tasks, testing, content workflows, and quick checks. The tool keeps input and output simple while supporting practical technical formats used in everyday web work.`;

export const keywordList = (name, originalKeywords) => {
  const seen = new Set();
  return [name, ...String(originalKeywords || '').split(',')]
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .filter((keyword) => {
      const key = keyword.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
};

export const rawTitle = (html, rel) => {
  if (rel === 'index.html') return seoConfig.fullSiteName;
  const title = html.match(/<title>(.*?)<\/title>/i)?.[1] || rel;
  return title.replace(/\s+-\s+Online Tools$/i, '').trim();
};

export const stripHtmlTags = (value) => {
  const input = String(value ?? '');
  let out = '';
  let inTag = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inTag) {
      if (ch === '>') inTag = false;
      continue;
    }
    if (ch === '<') {
      inTag = true;
      continue;
    }
    out += ch;
  }

  // Defensive cleanup for any malformed leftover delimiters; normalize whitespace.
  return out.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
};

export const extractH1 = (html) => {
  const m = html.match(/<header><h1>([\s\S]*?)<\/h1>/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return m ? stripHtmlTags(m[1]) : null;
};

export const getPageOverride = (rel) => pageOverrides[rel] || null;

export const resolvePageMeta = ({ rel, html, slug, isHome }) => {
  const override = getPageOverride(rel) || {};
  const h1 = extractH1(html);
  const raw = rawTitle(html, rel);
  const name = override.name || (isHome ? seoConfig.fullSiteName : seoName(h1 || raw, rel));
  const title = override.title || (isHome ? seoConfig.defaultTitle : `${name} - ${seoConfig.siteName}`);
  const description = override.description || (isHome ? seoConfig.defaultDescription : shortDescription(name));
  const url = override.canonical || canonicalForSlug(slug, isHome);
  const robots = override.robots || seoConfig.defaultRobots;
  const pageType = override.pageType || (isHome ? 'home' : 'tool');
  const includeInSitemap = override.includeInSitemap ?? (robots.startsWith('index') && pageType !== 'notfound');
  const originalKeywords = html.match(/<meta name="keywords" content="([^"]*)">/i)?.[1] || `${name}, online tools, web utilities`;
  const keywords = override.keywords || (pageType === 'notfound' ? '404, page not found, online tools' : keywordList(name, originalKeywords));
  return { name, title, description, url, robots, pageType, includeInSitemap, keywords, h1, raw };
};

const googleTagManagerHead = () => `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${seoConfig.analytics.gtmContainerId}');</script>`;

export const renderHeadMeta = ({ meta, indexable }) => {
  const robots = (!indexable || meta.pageType === 'notfound') ? 'noindex, follow' : meta.robots;
  const authorMeta = meta.pageType === 'notfound' ? '' : `<meta name="author" content="${escapeHtml(seoConfig.author.name)}"><link rel="author" href="${escapeHtml(seoConfig.author.url)}">`;
  const schema = renderStructuredData(buildStructuredData({ name: meta.pageType === 'home' ? seoConfig.siteName : meta.name, url: meta.url, description: meta.description, pageType: meta.pageType }));
  return `<title>${escapeHtml(meta.title)}</title>${googleTagManagerHead()}<base href="/"><meta name="keywords" content="${escapeHtml(meta.keywords)}">${authorMeta}<meta name="description" content="${escapeHtml(meta.description)}"><meta name="theme-color" content="${escapeHtml(seoConfig.themeColor)}"><link rel="canonical" href="${escapeHtml(meta.url)}"><meta name="robots" content="${robots}"><meta property="og:title" content="${escapeHtml(meta.title)}"><meta property="og:description" content="${escapeHtml(meta.description)}"><meta property="og:url" content="${escapeHtml(meta.url)}"><meta property="og:type" content="website"><meta property="og:site_name" content="${escapeHtml(seoConfig.siteName)}"><meta property="og:locale" content="${escapeHtml(seoConfig.locale)}"><meta property="og:image" content="${escapeHtml(seoConfig.defaultOgImage)}"><meta name="twitter:card" content="${escapeHtml(seoConfig.twitterCard)}"><meta name="twitter:title" content="${escapeHtml(meta.title)}"><meta name="twitter:description" content="${escapeHtml(meta.description)}"><meta name="twitter:image" content="${escapeHtml(seoConfig.defaultOgImage)}"><meta name="twitter:creator" content="${escapeHtml(seoConfig.twitterCreator)}">${schema}`;
};

export { escapeHtml };
