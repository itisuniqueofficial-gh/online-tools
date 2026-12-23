import fs from 'fs';

export const buildSitemapXml = (pages, today) => {
  const urls = pages.map((page) => `  <url><loc>${page.url}</loc><lastmod>${today}</lastmod></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

export const writeSitemap = (file, pages, today) => {
  fs.writeFileSync(file, buildSitemapXml(pages, today));
};
