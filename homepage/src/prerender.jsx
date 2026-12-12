// Build-time entry: renders the homepage to static HTML for one language so
// search engines and AI crawlers that do not run scripts can read the page.
import { renderToString } from 'react-dom/server';
import { App, copy, samples } from './App.jsx';
import { headTags, llmsTxt, robotsTxt, sitemapXml } from './seo.js';

export const renderPage = language => ({
  head: headTags(language, copy),
  body: renderToString(<App initialLanguage={language} prerender />),
});
export const siteFiles = lastModified => ({
  'robots.txt': robotsTxt(),
  'sitemap.xml': sitemapXml(lastModified),
  'llms.txt': llmsTxt(copy, samples),
});
