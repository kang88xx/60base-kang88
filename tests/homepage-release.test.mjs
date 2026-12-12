import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const publicExtensions = new Set(['.html', '.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.mp4', '.webmanifest', '.woff2', '.txt']);
const hash = data => createHash('sha256').update(data).digest('hex');
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.filter(entry => !entry.name.startsWith('.')).map(entry => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? files(filename) : [filename];
  }));
  return nested.flat();
}

const canonical = { en: 'https://60base.ai/', ko: 'https://60base.ai/ko/' };

test('default EN and explicit KO keep production SEO and resolve compiled assets', async () => {
  for (const language of ['en', 'ko']) {
    const html = await readFile(path.join(output, `index.${language}.html`), 'utf8');
    assert.match(html, new RegExp(`<html\\b[^>]*lang="${language}"`));
    assert.ok(html.includes(`<link rel="canonical" href="${canonical[language]}">`), `${language} canonical`);
    assert.match(html, /property="og:image" content="https:\/\/60base\.ai\/homepage\/assets\/brand\/social-homepage\.png"/);
    assert.match(html, /name="twitter:image" content="https:\/\/60base\.ai\/homepage\/assets\/brand\/social-homepage\.png"/);
    assert.match(html, /property="og:image:width" content="1200"/);
    assert.match(html, /property="og:image:height" content="630"/);
    assert.match(html, /property="og:image:alt" content="[^"]*HUMAN ACTIONS\. DATA FOR PHYSICAL AI\./);
    assert.match(html, /name="twitter:card"/);
    assert.doesNotMatch(html, /noindex|Homepage design preview|homepage design preview|\/src\/main\.jsx/i);
    const assets = [...html.matchAll(/(?:src|href)=["'](\/homepage\/[^"']+)["']/g)].map(match => match[1]);
    assert.ok(assets.some(asset => asset.endsWith('.js')), 'Compiled JavaScript is missing.');
    assert.ok(assets.some(asset => asset.endsWith('.css')), 'Compiled CSS is missing.');
    for (const asset of assets) assert.ok((await stat(path.join(output, asset))).isFile(), `Missing ${asset}`);
  }
  const socialImage = await readFile(path.join(output, 'homepage/assets/brand/social-homepage.png'));
  assert.equal(socialImage.toString('hex', 0, 8), '89504e470d0a1a0a', 'The shared thumbnail must be a PNG.');
  assert.equal(socialImage.readUInt32BE(16), 1200);
  assert.equal(socialImage.readUInt32BE(20), 630);
  assert.deepEqual(await readFile(path.join(output, 'index.html')), await readFile(path.join(output, 'index.en.html')));
  assert.deepEqual(await readFile(path.join(output, 'ko/index.html')), await readFile(path.join(output, 'index.ko.html')));
});

test('each language is readable without scripts and describes itself to search and AI crawlers', async () => {
  const text = html => html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<svg\b[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const expected = {
    en: ['HUMAN ACTIONS.', 'Real-world data collection', 'Can you record specific actions?', 'Washing dishes 7', 'hello@60base.ai'],
    ko: ['사람의 모든 행동,', '실사 데이터 수집', '원하는 동작을 따로 수집할 수 있나요?', '식기 세척 7', 'hello@60base.ai'],
  };
  for (const language of ['en', 'ko']) {
    const html = await readFile(path.join(output, `index.${language}.html`), 'utf8');
    const body = html.slice(html.indexOf('<div id="root">'));
    assert.equal((body.match(/<h1\b/g) || []).length, 1, `${language} needs exactly one h1`);
    for (const phrase of expected[language]) assert.ok(text(body).includes(phrase), `${language} static HTML lacks: ${phrase}`);
    assert.equal((body.match(/class="works-item catalog-card"/g) || []).length, 19, `${language} lists every public sample`);
    // The static copy is hidden only while scripts run; the app shows the page again when it mounts.
    assert.match(html, /<script>document\.documentElement\.classList\.add\('js-boot'\)<\/script>/);
    assert.match(html, /<style>\.js-boot #root\{display:none\}<\/style>/);
    assert.match(html, /<noscript><style>html \[data-reveal\]\{opacity:1;transform:none\}[^<]*<\/style><\/noscript>/);
    // Nothing in the static copy may download footage before the app runs.
    const heroVideo = body.match(/<video\b[^>]*>/)[0];
    assert.match(heroVideo, /preload="none"/);
    assert.doesNotMatch(heroVideo, /autoplay|poster/i);
    assert.doesNotMatch(body.slice(body.indexOf('id="sample-catalog"')), /<img\b(?![^>]*loading="lazy")[^>]*\/assets\/media\//, 'catalog images in the static copy must be lazy');
    for (const [code, href] of [['en', canonical.en], ['ko', canonical.ko], ['x-default', canonical.en]]) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${code}" href="${href}">`), `${language} hreflang ${code}`);
    }
    assert.ok(html.includes(`<meta property="og:url" content="${canonical[language]}">`));
    assert.match(html, /<meta name="robots" content="index, follow/);
    assert.match(html.slice(0, html.indexOf('</head>')), /<meta name="naver-site-verification" content="[0-9a-f]{40}">/);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const types = graph.map(node => node['@type']);
    for (const type of ['Organization', 'WebSite', 'WebPage', 'Service', 'Dataset', 'FAQPage']) assert.ok(types.includes(type), `${language} structured data lacks ${type}`);
    assert.equal(graph.find(node => node['@type'] === 'Dataset')['@id'], 'https://60base.ai/#sample-dataset');
    const faq = graph.find(node => node['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 6);
    for (const { name, acceptedAnswer } of faq.mainEntity) assert.ok(text(body).includes(name) && text(body).includes(acceptedAnswer.text), `${language} FAQ data must match the page`);
    assert.equal(graph.find(node => node['@type'] === 'WebPage').url, canonical[language]);
  }
});

test('the script that hides the static copy ships together with the code that shows the app', async () => {
  const shell = await readFile(path.join(root, 'homepage/index.html'), 'utf8');
  const entry = await readFile(path.join(root, 'homepage/src/main.jsx'), 'utf8');
  assert.equal(/classList\.add\('js-boot'\)/.test(shell), /classList\.remove\("js-boot"\)/.test(entry), 'index.html hides #root with js-boot only if main.jsx removes it');
});

test('crawler files point at both languages and keep private paths out', async () => {
  const robots = await readFile(path.join(output, 'robots.txt'), 'utf8');
  assert.match(robots, /^User-agent: \*\nAllow: \/\nDisallow: \/api\/\nDisallow: \/previews\/$/m);
  for (const agent of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Bingbot', 'Yeti']) assert.match(robots, new RegExp(`^User-agent: ${agent}$`, 'm'));
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/60base\.ai\/sitemap\.xml$/m);
  const sitemap = await readFile(path.join(output, 'sitemap.xml'), 'utf8');
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]), [canonical.en, canonical.ko]);
  assert.doesNotMatch(sitemap, /<lastmod>/);
  const llms = await readFile(path.join(output, 'llms.txt'), 'utf8');
  assert.match(llms, /^# 60BASE\n\n> /);
  for (const phrase of ['egocentric (first-person) video', 'hello@60base.ai', canonical.en, canonical.ko, 'huggingface.co/datasets/60base/korea-household-egocentric-samples']) assert.ok(llms.includes(phrase), phrase);
  const { indexNowKey } = await import('../scripts/build-homepage.mjs');
  assert.match(indexNowKey, /^[0-9a-f]{32}$/);
  assert.equal(await readFile(path.join(output, `${indexNowKey}.txt`), 'utf8'), indexNowKey);
});

test('homepage public assets are complete and stay in their own namespace', async () => {
  for (const file of await files(path.join(root, 'homepage/public'))) {
    const relative = path.relative(path.join(root, 'homepage/public'), file);
    assert.deepEqual(await readFile(path.join(output, 'homepage', relative)), await readFile(file), relative);
  }
  await assert.rejects(stat(path.join(output, 'homepage/design-options')), { code: 'ENOENT' });
});

// Web participation is retired on the website (default build); only the native app build (--app) keeps these files.
const retiredEntries = new Set(['app/index.html', 'studio/index.html', 'app/manifest.webmanifest']);
async function assertRetiredWorker(relative) {
  const worker = await readFile(path.join(output, relative), 'utf8');
  assert.match(worker, /caches\.delete\(key\)/, `${relative} must clear old caches`);
  assert.match(worker, /registration\.unregister\(\)/, `${relative} must unregister itself`);
}

test('web build retires participation entry points and keeps legal, administrator and shared files unchanged', async () => {
  for (const directory of ['studio', 'admin', 'app', 'shared', 'fonts', 'assets']) {
    for (const file of await files(path.join(root, directory))) {
      const relative = path.relative(root, file).replaceAll('\\', '/');
      if (!publicExtensions.has(path.extname(file))) continue;
      if (relative === 'studio/firebase-config.js') continue; // Vercel injects public project identifiers.
      if (retiredEntries.has(relative)) {
        await assert.rejects(stat(path.join(output, relative)), { code: 'ENOENT' }, relative);
        continue;
      }
      if (relative === 'app/sw.js') { await assertRetiredWorker(relative); continue; }
      assert.deepEqual(await readFile(path.join(output, relative)), await readFile(file), relative);
    }
  }
  await assertRetiredWorker('sw.js');
});

test('website routes retired participation and support paths to the homepage', async () => {
  const { routes, buildCommand } = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
  assert.equal(buildCommand, 'npm run build');
  const redirect = pathname => {
    for (const route of routes) {
      if (route.handle) return null;
      if (route.has || !new RegExp(route.src).test(pathname)) continue;
      if (route.status >= 300 && route.status < 400) return route.headers.Location;
      if (route.dest) return null;
    }
    return null;
  };
  for (const pathname of ['/app', '/app/', '/app/index.html', '/studio', '/studio/', '/studio/index.html']) assert.equal(redirect(pathname), '/', pathname);
  for (const pathname of ['/support', '/support/']) assert.equal(redirect(pathname), '/#contact', pathname);
  for (const pathname of ['/studio/privacy.html', '/studio/terms.html', '/studio/delete-account.html', '/admin/', '/app/icons/symbol.svg']) assert.equal(redirect(pathname), null, pathname);
});

test('production behavior stays byte exact apart from reviewed EGO substitutions and receipt restoration', async () => {
  const record = JSON.parse(await readFile(path.join(root, 'docs/operations/PRODUCTION-PRESERVATION-20261009.json'), 'utf8'));
  const branding = JSON.parse(await readFile(path.join(root, 'docs/operations/EGO-BRAND-PRESERVATION-20261011.json'), 'utf8'));
  const experience = JSON.parse(await readFile(path.join(root, 'docs/operations/EGO-EXPERIENCE-PRESERVATION-20261011.json'), 'utf8'));
  const reverseReview = (source, file, record) => {
    for (const { before, after } of [...(record.files.find(change => change.file === file)?.replacements || [])].reverse()) {
      assert.equal(source.split(after).length - 1, 1, `Expected exact reviewed change in ${file}`);
      source = source.replace(after, before);
    }
    return source;
  };
  for (const file of record.files) {
    let source = await readFile(path.join(root, file.file), 'utf8');
    // Undo this release first, then the earlier branding; original hashes remain immutable.
    source = reverseReview(source.replaceAll('\r\n', '\n'), file.file, experience);
    const changes = branding.files.find(change => change.file === file.file)?.replacements || [];
    for (const { before, after } of [...changes].reverse()) {
      assert.equal(source.split(after).length - 1, 1, `Expected exact reviewed branding in ${file.file}`);
      source = source.replace(after, before);
    }
    assert.equal(hash(source), file.productionSha256, file.file);
  }
  for (const file of record.protectedSourceFiles) {
    const source = await readFile(path.join(root, file.file));
    const portable = file.normalization === 'LF' ? reverseReview(source.toString('utf8').replaceAll('\r\n', '\n'), file.file, experience) : source;
    assert.equal(hash(portable), file.sha256, file.file);
  }
});
