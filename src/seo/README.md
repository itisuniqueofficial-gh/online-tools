# SEO system

Centralized SEO generation/validation for this static site.

## Source of truth

- `config.js` — global SEO config (site name/URL, defaults, author, publisher, OG/Twitter defaults, robots default, analytics IDs) and explicit per-page overrides (`pageOverrides`).
- `canonical.js` — slug/URL normalization, canonical URL builder, legacy-path/link-map helpers.
- `metadata.js` — page discovery metadata resolution (title/description/keywords/robots/page type), head tag rendering.
- `structured-data.js` — JSON-LD builders (WebSite+Person for home, WebApplication+BreadcrumbList for tool pages; no schema for 404).
- `sitemap.js` — sitemap XML generation.
- `validate.js` — SEO validation (errors fail, warnings reported).

`../../seo-rebrand.mjs` is the build entry point; it discovers eligible HTML pages from `git ls-files`, applies shared metadata/schema/canonical rules, writes canonical clean-URL copies (`/<slug>/index.html`), regenerates `sitemap.xml`/`robots.txt`/`_redirects`, and keeps generation idempotent.

## Page overrides

Add an entry in `pageOverrides` in `config.js` keyed by repo-relative HTML path (e.g. `index.html`, `404.html`) to override inferred values:

```js
'path/to/page.html': {
  name, title, description, canonical, robots, keywords, pageType, includeInSitemap
}
```

Use overrides only when inference is unsafe or page-specific.

## Commands

- `npm run seo:generate` — regenerate SEO output.
- `npm run seo:validate` — validate SEO output.
- `npm run seo:check` — generate then validate.
- `npm run build` — generate + validate (production-safe).
- `npm run validate` — JS syntax checks + SEO validation.
