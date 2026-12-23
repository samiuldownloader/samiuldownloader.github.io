import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_PAGE_LIST, SITE_ORIGIN } from '../src/data/seoPages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const BASE_HTML_PATH = path.join(DIST, 'index.html');

if (!fs.existsSync(BASE_HTML_PATH)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildPageHtml(page) {
  const canonical = `${SITE_ORIGIN}${page.path}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.metaTitle)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtml(page.metaDescription)}" />`
  );
  html = html.replace(
    /<meta\s+name="keywords"[\s\S]*?\/>/,
    `<meta name="keywords" content="${escapeHtml(page.keywords)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${canonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${canonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escapeHtml(page.metaTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtml(page.metaDescription)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/,
    `<meta property="og:image:alt" content="${escapeHtml(page.ogImageAlt)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${escapeHtml(page.metaTitle)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapeHtml(page.metaDescription)}" />`
  );

  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: page.metaTitle.split('—')[0].trim(),
        url: canonical,
        image: page.ogImage,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'All',
        inLanguage: ['en', 'bn'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT' },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          ratingCount: '1240',
          bestRating: '5',
        },
        creator: {
          '@type': 'Person',
          name: 'Samiul Fahim',
          url: 'https://www.facebook.com/m.samiulfahim31',
        },
        description: page.metaDescription,
      },
      {
        '@type': 'ImageObject',
        contentUrl: page.ogImage,
        url: canonical,
        name: page.metaTitle,
        caption: page.ogImageAlt,
        creator: { '@type': 'Person', name: 'Samiul Fahim' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: (page.faqs || []).map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(schemaGraph)}</script>`
  );

  return html;
}

// Generate dedicated static SEO page directories for GitHub Pages
for (const page of SEO_PAGE_LIST) {
  if (!page.slug) continue;
  const pageDir = path.join(DIST, page.slug);
  fs.mkdirSync(pageDir, { recursive: true });
  fs.writeFileSync(path.join(pageDir, 'index.html'), buildPageHtml(page), 'utf8');
}

// GitHub Pages SPA fallback for unknown paths
fs.writeFileSync(path.join(DIST, '404.html'), baseHtml, 'utf8');

// Generate sitemap.xml covering Home + all 6 dedicated platform SEO pages
const today = new Date().toISOString().slice(0, 10);
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SEO_PAGE_LIST.map(
  (p) => `  <url>
    <loc>${SITE_ORIGIN}${p.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${p.slug ? '0.9' : '1.0'}</priority>
  </url>`
).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

// Generate image-sitemap.xml for Google Images indexing
const images = [
  {
    loc: `${SITE_ORIGIN}/assets/og-showcase.png`,
    title: 'Samiul Downloader — Velvet Carbon 4K Video Downloader UI',
    caption: 'Free ad-free 4K video downloader for YouTube, Facebook, TikTok No Watermark, Instagram and Pinterest by Samiul Fahim',
  },
  {
    loc: `${SITE_ORIGIN}/assets/og-showcase-light.png`,
    title: 'Samiul Downloader — Apple Daylight Minimal 4K Downloader Interface',
    caption: 'Clean minimal light-mode 4K video, MP3 audio and HD thumbnail downloader',
  },
  {
    loc: `${SITE_ORIGIN}/assets/og-obsidian-silk.jpg`,
    title: 'Samiul Downloader — Obsidian Silk 3D Studio Interface',
    caption: 'Obsidian silk motion 4K video downloader with 3D frosted glass social icons',
  },
  {
    loc: `${SITE_ORIGIN}/assets/logo-3d.png`,
    title: 'Samiul Downloader 3D Metallic Silver-Gold App Logo',
    caption: 'Official 3D obsidian and brushed silver-gold monogram logo of Samiul Downloader',
  },
];

const imageSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${SEO_PAGE_LIST.map(
  (p) => `  <url>
    <loc>${SITE_ORIGIN}${p.path}</loc>
${images
  .map(
    (img) => `    <image:image>
      <image:loc>${img.loc}</image:loc>
      <image:title>${escapeHtml(img.title)}</image:title>
      <image:caption>${escapeHtml(img.caption)}</image:caption>
    </image:image>`
  )
  .join('\n')}
  </url>`
).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'image-sitemap.xml'), imageSitemapXml, 'utf8');

console.log(`SEO_GEN_OK: Generated ${SEO_PAGE_LIST.length - 1} static platform pages + sitemap.xml + image-sitemap.xml + 404.html`);
