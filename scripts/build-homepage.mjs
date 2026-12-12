import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const configFile = path.join(root, 'homepage/vite.config.mjs');
// IndexNow ownership key (Bing, Naver and others). It is public by design: the
// file at /<key>.txt proves that URL submissions for 60base.ai come from this site.
export const indexNowKey = '6007bcce79beb601f481173e9fb51f41';

// Render the page and its crawler files with the same source the browser runs.
async function prerenderer() {
  const outDir = path.join(root, 'node_modules/.homepage-prerender');
  await build({
    configFile, logLevel: 'warn',
    build: { ssr: path.join(root, 'homepage/src/prerender.jsx'), outDir, emptyOutDir: true, copyPublicDir: false },
  });
  try { return await import(pathToFileURL(path.join(outDir, 'prerender.js')).href); }
  finally { await rm(outDir, { recursive: true, force: true }); }
}

function localizeShell(html, language, { head, body }) {
  const shell = html
    .replace(/(<html\b[^>]*\blang=)["'][^"']+["']/i, `$1"${language}"`)
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\b[^>]*(?:name=["'](?:description|robots|twitter:[^"']+)["']|property=["']og:[^"']+["'])[^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*rel=["'](?:canonical|alternate)["'][^>]*>\s*/gi, '')
    .replace(/<\/head>/i, () => `${head}\n  </head>`);
  if (shell.split('<div id="root"></div>').length !== 2) throw new Error('The homepage root element is missing.');
  return shell.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

export async function buildHomepage(output) {
  await build({ configFile });
  const template = await readFile(path.join(output, 'homepage/index.html'), 'utf8');
  const { renderPage, siteFiles } = await prerenderer();
  for (const language of ['en', 'ko']) {
    const page = renderPage(language);
    if (!/<h1\b/.test(page.body) || !/rel="canonical"/.test(page.head)) throw new Error(`The ${language} homepage did not render.`);
    const html = localizeShell(template, language, page);
    await writeFile(path.join(output, `index.${language}.html`), html);
    if (language === 'en') {
      await writeFile(path.join(output, 'index.html'), html);
      await writeFile(path.join(output, 'homepage/index.html'), html);
    } else {
      // Korean has its own indexable address, /ko/; /?lang=ko keeps working and points here.
      await mkdir(path.join(output, 'ko'), { recursive: true });
      await writeFile(path.join(output, 'ko/index.html'), html);
    }
  }
  const files = { ...siteFiles(new Date().toISOString().slice(0, 10)), [`${indexNowKey}.txt`]: indexNowKey };
  for (const [name, content] of Object.entries(files)) await writeFile(path.join(output, name), content);
  console.log(`Built renewed homepage in /homepage/ with prerendered EN (/) and KO (/ko/) pages, ${Object.keys(files).join(', ')}; existing routes remain intact.`);
}
