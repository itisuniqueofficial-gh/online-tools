import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('validate.js does not build a RegExp from site hostname (CodeQL js/incomplete-hostname-regexp)', () => {
  const src = read('src/seo/validate.js');
  assert.doesNotMatch(src, /new RegExp\(`Sitemap/);
  assert.doesNotMatch(src, /BASE\.replace\(/);
  // should compare the sitemap directive literally
  assert.match(src, /expectedSitemapLine/);
  assert.match(src, /hasSitemapDirective/);
});

test('config siteUrl is the canonical https URL (used as literal config, not regex)', () => {
  const src = read('src/seo/config.js');
  assert.match(src, /siteUrl:\s*'https:\/\/ot\.itisuniqueofficial\.com'/);
});

test('stripHtmlTags removes complete/malformed tags including script fragments (CodeQL js/incomplete-multi-character-sanitization)', async () => {
  const mod = await import('../src/seo/metadata.js');
  assert.equal(typeof mod.stripHtmlTags, 'function');
  assert.equal(mod.stripHtmlTags('<b>Hello</b>'), 'Hello');
  assert.equal(mod.stripHtmlTags('<img src=x onerror=alert(1)>Hi'), 'Hi');
  // incomplete/multi-character sanitization cases: no tags/angle brackets survive
  for (const payload of [
    '<<script>alert(1)</script>',
    '<scr<script>ipt>alert(1)</script>',
    '<scr<script>ipt>alert(1)</scr</script>ipt>',
    'a <b> c </b',
    '<img src=x onerror=alert(1)>',
  ]) {
    const out = mod.stripHtmlTags(payload);
    assert.ok(!/[<>]/.test(out), `angle brackets remained for: ${payload} -> ${out}`);
    assert.ok(!/<\s*\/?\s*script/i.test(out), `script tag remained for: ${payload} -> ${out}`);
  }
});

test('extractH1 strips tags safely', async () => {
  const { extractH1 } = await import('../src/seo/metadata.js');
  assert.equal(extractH1('<header><h1>Hello <span>World</span></h1></header>'), 'Hello World');
  assert.equal(extractH1('<h1>Hi</h1>'), 'Hi');
  const tricky = extractH1('<h1><scr<script>ipt>alert(1)</script> Name</h1>');
  assert.ok(!tricky.toLowerCase().includes('<script'));
  assert.match(tricky, /Name/);
});

test('seo-rebrand.mjs has no identity replacement (CodeQL js/identity-replacement)', () => {
  const src = read('seo-rebrand.mjs');
  assert.doesNotMatch(src, /replace\(\/<h2>Online Tools<\\\/h2>\/g,\s*'<h2>Online Tools<\/h2>'\)/);
});

test('syntax-highlight.js does not inject option HTML via .html() string concat (CodeQL js/xss-through-dom)', () => {
  const src = read('js/syntax-highlight.js');
  assert.doesNotMatch(src, /els\.groupRecent\.html\(html\)/);
  assert.doesNotMatch(src, /html \+= optionHtml/);
  // uses DOM APIs
  assert.match(src, /\$\("<option>"\)\.val\(language\)\.text\(displayName\(language\)\)/);
  assert.match(src, /els\.groupRecent\.empty\(\)/);
  assert.match(src, /els\.groupRecent\.append\(optionHtml\(language\)\)/);
});

test('monaco ts worker validates customWorkerPath before importScripts (CodeQL js/client-side-unvalidated-url-redirection)', () => {
  const p = 'assets/vendor/monaco-editor/0.55.1/vs/assets/ts.worker-CMbG-7ft.js';
  const src = read(p);
  // no direct importScripts of unvalidated path
  assert.doesNotMatch(src, /self\.importScripts\(y\.customWorkerPath\)/);
  // validates same-origin
  assert.match(src, /new URL\(__cp,self\.location\.origin\)/);
  assert.match(src, /__u\.origin!==self\.location\.origin/);
  assert.match(src, /self\.importScripts\(__u\.href\)/);
});

test('SEO generation is idempotent for rewritten outputs', () => {
  // Run generation twice; tracked generated outputs should not change.
  execSync('node seo-rebrand.mjs', { cwd: ROOT, stdio: 'ignore' });
  execSync('node seo-rebrand.mjs', { cwd: ROOT, stdio: 'ignore' });
  const diff = execSync('git diff --name-only -- "*.html" sitemap.xml robots.txt', { cwd: ROOT, encoding: 'utf8' }).trim();
  // The only modified file in working tree should be the vendored worker we intentionally patched (not html/sitemap/robots).
  assert.equal(diff, '');
});
