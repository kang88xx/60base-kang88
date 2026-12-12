// Search and AI-answer discoverability for the homepage: one source for the
// head metadata, structured data, robots.txt, sitemap.xml and llms.txt.
// The build (scripts/build-homepage.mjs) and the running app both read it, so
// the language switch and the static HTML never disagree.

export const ORIGIN = 'https://60base.ai';
export const LANGUAGES = ['en', 'ko'];
// English is the default at the root; Korean has its own indexable address.
export const PATHS = { en: '/', ko: '/ko/' };
export const pageUrl = language => ORIGIN + PATHS[language];

const SOCIAL_IMAGE = `${ORIGIN}/homepage/assets/brand/social-homepage.png`;
const LOGO = `${ORIGIN}/homepage/favicon-512.png`;
const HF_ORG = 'https://huggingface.co/60base';
const HF_SAMPLES = 'https://huggingface.co/datasets/60base/korea-household-egocentric-samples';
const APP_STORE = 'https://apps.apple.com/kr/app/id6813374012';
const EMAIL = 'hello@60base.ai';

export const META = {
  en: {
    locale: 'en_US',
    title: '60BASE | Egocentric video data for physical AI & robotics',
    description: '60BASE collects, annotates and reviews egocentric (first-person) video of everyday human actions in Korea as training data for physical AI and robots.',
    imageAlt: '60BASE — HUMAN ACTIONS. DATA FOR PHYSICAL AI. Large cream lettering on a black background.',
  },
  ko: {
    locale: 'ko_KR',
    title: '60BASE | 피지컬 AI·로봇 학습용 1인칭(에고센트릭) 영상 데이터',
    description: '60BASE는 한국의 생활 공간에서 사람의 일상 동작을 1인칭(에고센트릭) 영상으로 수집·가공·검수해 피지컬 AI와 로봇 학습용 데이터로 제공합니다.',
    imageAlt: '60BASE — 검은 배경 위 크림색 큰 영문 문구 HUMAN ACTIONS. DATA FOR PHYSICAL AI.',
  },
};

const TOPICS = {
  en: ['egocentric video', 'first-person video data', 'physical AI training data', 'robot learning data', 'embodied AI', 'human action data', 'hand tracking annotation', 'custom data collection'],
  ko: ['에고센트릭 영상', '1인칭 영상 데이터', '피지컬 AI 학습 데이터', '로봇 학습 데이터', '행동 데이터', '손동작 추적', '맞춤 데이터 수집'],
};

const DATASET = {
  en: {
    name: '60BASE Korea Household Egocentric Samples',
    description: 'Public 20-second egocentric (first-person) RGB video excerpts of everyday household tasks recorded in homes in Korea, including dishwashing, folding clothes and towels, preparing vegetables and fruit, vacuuming, and cleaning or organizing a stove, refrigerator and desk. Full recordings and custom collection are available from 60BASE by inquiry.',
  },
  ko: {
    name: '60BASE 한국 가정 1인칭(에고센트릭) 영상 샘플',
    description: '한국의 가정에서 촬영한 일상 가사 동작의 20초 1인칭(에고센트릭) RGB 영상 발췌본입니다. 설거지, 빨래·수건 개기, 채소·과일 손질, 바닥 청소, 가스레인지·냉장고·책상 정리 등이 들어 있습니다. 전체 영상과 맞춤 수집은 60BASE에 문의해 주세요.',
  },
};

const escapeText = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = value => escapeText(value).replace(/"/g, '&quot;');
const oneLine = value => String(value).replace(/\s*\n\s*/g, ' ');

export function structuredData(language, copy) {
  const t = copy[language];
  const meta = META[language];
  const url = pageUrl(language);
  const organization = { '@id': `${ORIGIN}/#organization` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', ...organization, name: '60BASE', alternateName: '60base', url: `${ORIGIN}/`,
        logo: { '@type': 'ImageObject', url: LOGO, width: 512, height: 512 }, image: SOCIAL_IMAGE,
        description: meta.description, slogan: 'Human actions. Data for physical AI.', email: EMAIL,
        address: { '@type': 'PostalAddress', addressCountry: 'KR' }, knowsAbout: TOPICS[language], sameAs: [HF_ORG],
        contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: EMAIL, availableLanguage: ['en', 'ko'] },
      },
      { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: '60BASE', inLanguage: LANGUAGES, publisher: organization },
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, url, name: meta.title, description: meta.description, inLanguage: language,
        isPartOf: { '@id': `${ORIGIN}/#website` }, about: organization,
        primaryImageOfPage: { '@type': 'ImageObject', url: SOCIAL_IMAGE, width: 1200, height: 630 },
      },
      ...t.services.map((service, index) => ({
        '@type': 'Service', '@id': `${url}#service-${index + 1}`, name: service.title, description: service.body,
        serviceType: service.title, provider: organization, url: `${url}#services`,
      })),
      {
        '@type': 'Dataset', '@id': `${url}#sample-dataset`, name: DATASET[language].name, description: DATASET[language].description,
        url: HF_SAMPLES, sameAs: HF_SAMPLES, creator: organization, publisher: organization, inLanguage: LANGUAGES,
        keywords: TOPICS[language], isAccessibleForFree: true, license: `${HF_SAMPLES}/blob/main/LICENSE`,
        distribution: [{ '@type': 'DataDownload', encodingFormat: 'video/mp4', contentUrl: `${HF_SAMPLES}/tree/main/videos` }],
      },
      {
        '@type': 'MobileApplication', '@id': `${ORIGIN}/#ego-app`, name: 'EGO', alternateName: '에고 EGO', operatingSystem: 'iOS',
        url: APP_STORE, publisher: organization,
        description: t.studioCopy, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      },
      {
        '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: language, isPartOf: { '@id': `${url}#webpage` },
        mainEntity: t.faq.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
      },
    ],
  };
}

// Head tags for one language. Only the build writes these into the HTML.
export function headTags(language, copy) {
  const meta = META[language];
  const url = pageUrl(language);
  const json = JSON.stringify(structuredData(language, copy)).replace(/</g, '\\u003c');
  return [
    `<title>${escapeText(meta.title)}</title>`,
    `<meta name="description" content="${escapeAttribute(meta.description)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">',
    `<link rel="canonical" href="${url}">`,
    ...LANGUAGES.map(code => `<link rel="alternate" hreflang="${code}" href="${pageUrl(code)}">`),
    `<link rel="alternate" hreflang="x-default" href="${pageUrl('en')}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="60BASE">',
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="${meta.locale}">`,
    ...LANGUAGES.filter(code => code !== language).map(code => `<meta property="og:locale:alternate" content="${META[code].locale}">`),
    `<meta property="og:title" content="${escapeAttribute(meta.title)}">`,
    `<meta property="og:description" content="${escapeAttribute(meta.description)}">`,
    `<meta property="og:image" content="${SOCIAL_IMAGE}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:type" content="image/png">',
    `<meta property="og:image:alt" content="${escapeAttribute(meta.imageAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeAttribute(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeAttribute(meta.description)}">`,
    `<meta name="twitter:image" content="${SOCIAL_IMAGE}">`,
    `<meta name="twitter:image:alt" content="${escapeAttribute(meta.imageAlt)}">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n');
}

// The app keeps these tags current when a visitor switches language in place.
export function clientMeta(language) {
  const meta = META[language];
  return {
    title: meta.title, canonical: pageUrl(language),
    tags: [
      ['name', 'description', meta.description],
      ['property', 'og:title', meta.title],
      ['property', 'og:description', meta.description],
      ['property', 'og:locale', meta.locale],
      ['property', 'og:url', pageUrl(language)],
      ['property', 'og:image:alt', meta.imageAlt],
      ['name', 'twitter:title', meta.title],
      ['name', 'twitter:description', meta.description],
      ['name', 'twitter:image:alt', meta.imageAlt],
    ],
  };
}

// Crawl rules. The administrator page answers with its own noindex header, so
// it stays crawlable for that header to be read; only the API and the design
// comparison pages are closed.
const AI_AGENTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Amazonbot', 'CCBot', 'meta-externalagent', 'Bingbot', 'Yeti'];
export function robotsTxt() {
  const rules = ['Allow: /', 'Disallow: /api/', 'Disallow: /previews/'];
  return [
    '# 60BASE welcomes search engines and AI assistants. Summary for language models: /llms.txt',
    'User-agent: *', ...rules, '',
    '# Named explicitly so the same access is unambiguous for AI search and answer engines.',
    ...AI_AGENTS.map(agent => `User-agent: ${agent}`), ...rules, '',
    `Sitemap: ${ORIGIN}/sitemap.xml`, '',
  ].join('\n');
}

export function sitemapXml(lastModified) {
  const alternates = [...LANGUAGES.map(code => [code, pageUrl(code)]), ['x-default', pageUrl('en')]]
    .map(([code, href]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`).join('\n');
  const entries = LANGUAGES.map(code => `  <url>\n    <loc>${pageUrl(code)}</loc>\n    <lastmod>${lastModified}</lastmod>\n${alternates}\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>\n`;
}

// Plain-language summary for language models (https://llmstxt.org), written
// from the same English copy the page shows.
export function llmsTxt(copy, samples) {
  const t = copy.en;
  const tasks = [...new Set(samples.map(sample => sample.title[0].replace(/\s+\d+$/, '')))];
  return [
    '# 60BASE',
    '',
    '> 60BASE is a data company based in Korea. It collects, annotates and reviews egocentric (first-person) video of everyday human actions as training data for physical AI, robot learning and embodied AI. Teams can source existing footage or commission custom collection.',
    '',
    oneLine(t.aboutCopy),
    '',
    '## Services',
    '',
    ...t.services.map(service => `- ${service.title}: ${service.body}`),
    '',
    '## How a project works',
    '',
    ...t.steps.map(([title, body], index) => `${index + 1}. ${title}: ${body}`),
    '',
    '## Quality and rights',
    '',
    ...t.quality.map(([title, body]) => `- ${title}: ${body}`),
    '',
    '## Sample data',
    '',
    `- [Korea Household Egocentric Samples on Hugging Face](${HF_SAMPLES}): public 20-second egocentric RGB video excerpts of household tasks recorded in homes in Korea. ${t.sampleNote}`,
    `- Tasks shown on the homepage: ${tasks.join(', ')}.`,
    `- [60BASE on Hugging Face](${HF_ORG})`,
    '',
    '## Questions and answers',
    '',
    ...t.faq.flatMap(([question, answer]) => [`### ${question}`, '', answer, '']),
    '## Pages',
    '',
    `- [60BASE homepage (English)](${pageUrl('en')}): services, public samples, process, quality and rights, and the inquiry form.`,
    `- [60BASE 홈페이지 (한국어)](${pageUrl('ko')}): the same page in Korean.`,
    '',
    '## Contact',
    '',
    `- Data sourcing, custom collection, annotation and review: ${EMAIL} or the inquiry form at ${pageUrl('en')}#contact`,
    '',
    '## Optional',
    '',
    `- [EGO, the contributor app by 60BASE (App Store)](${APP_STORE}): ${t.studioCopy}`,
    `- [Privacy policy](${ORIGIN}/studio/privacy.html) and [terms](${ORIGIN}/studio/terms.html) for the EGO app.`,
    '',
  ].join('\n');
}
