# 60BASE renewed homepage

The editable React source lives in `src/`; its own media, fonts and vendor scripts live in `public/`. Production assets are isolated under `/homepage/`, so existing Studio, administrator and participant-app assets are not replaced.

From the repository root:

```
npm ci
npm run build
npm run check
npm run check:homepage
npm run dev:homepage
npm run preview:production -- 4411
```

The existing Vercel configuration keeps the API functions, redirects and all other public routes. The build generates `dist/index.html`, `dist/index.en.html`, `dist/index.ko.html` and `dist/ko/index.html`. English is the default at `/`; Korean has its own address, `/ko/`, and `/?lang=ko` still selects Korean.

## Search and AI discoverability

`src/seo.js` is the single source for the page title and description, canonical and `hreflang` links, Open Graph/Twitter tags, schema.org structured data (Organization, WebSite, WebPage, Service, Dataset, FAQPage), `robots.txt`, `sitemap.xml` and `llms.txt`. `scripts/build-homepage.mjs` renders `src/App.jsx` to static HTML for each language (`src/prerender.jsx`) and places it inside `#root`, so crawlers that do not run scripts read the same headings, services, samples and answers that visitors see. In a browser the static copy is not rendered (`js-boot` on `<html>`, removed by `Boot` in `src/main.jsx`) until the app replaces it, so the page appears exactly as before; its hero video is written without autoplay or preloading so it downloads nothing before the app runs. The inline script in `index.html` and `Boot` belong together: one without the other leaves the page blank. The structured data and `llms.txt` are generated from the `copy` object in `src/App.jsx`: edit the copy there and they follow. Do not state anything in `src/seo.js` that the page or the public Hugging Face dataset card does not say. The build also publishes the IndexNow key file named in `scripts/build-homepage.mjs`; after a production release, changed addresses can be submitted to `https://api.indexnow.org/indexnow` with that key. `npm run homepage:sync` replaces `src/` with the design prototype and would remove these files; the build then stops at the missing `src/prerender.jsx`, so carry `seo.js`, `prerender.jsx` and the marked edits in `App.jsx`, `SelectedData.jsx`, `main.jsx` and `index.html` over before releasing a synced copy.

The Selected Data catalog in `src/App.jsx` contains 19 public samples (HOME 7, KITCHEN 12). Both hover previews and film dialogs load the sample MP4 directly from `https://huggingface.co/datasets/60base/korea-household-egocentric-samples/resolve/main/videos/`; each card also links to its Hugging Face file page. Poster JPGs remain in `public/assets/media/`. To add a reviewed public sample, add its catalog entry and poster; do not copy its MP4 into the site. The separate hand-tracking and review service examples retain their local video sources. Source-flagged review examples are excluded from the catalog.

`index.html` at the repository root retains the previous homepage as rollback source. It is not the new homepage entry and no longer supplies metadata. Future homepage edits should use `homepage/src/`.

To explicitly refresh the source from the separate design prototype before a release, run `npm run homepage:sync -- /absolute/path/to/60base-loco-20261009`. This copies only source and public assets; proposal options, screenshots, Figma handoff, evidence and dependencies are excluded. This sync is never run automatically by production builds.

Baseline rollback commit: `00d64ac0d7025046167f48fe934effca02fc9da4`. Because production also had eight later public account-deletion/admin updates, preserve the captured files listed in `docs/operations/PRODUCTION-PRESERVATION-20261009.json` when preparing a rollback. Neither this sync nor the homepage build modifies API handlers or runtime records.
