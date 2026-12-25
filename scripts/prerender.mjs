import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://valorevitae.vercel.app';
const OG_IMAGE_URL = `${SITE_URL}/og-preview.jpg`;
const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

// Product SEO catalog synced with src/data/seed.ts
const PRODUCTS = [
  {
    id: 'vv-signature-check-linen-shirt',
    slug: 'signature-check-linen-shirt',
    name: 'Signature Check Linen Shirt',
    category: 'Menswear',
    subcategory: 'Casual Shirts',
    price: 1500,
    inStock: true,
    image: `${SITE_URL}/assets/hd/IMG-20261216-WA0030_b019f252.webp`,
    description:
      'Our signature tailored casual shirt woven in breathable cotton-linen checks in Terracotta, Forest Emerald, Slate Indigo, and Earth Olive.',
    fabric: 'Breathable Cotton-Linen Blend (Pre-Washed Editorial Finish)',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'vv-crimson-heritage-plaid-shirt',
    slug: 'crimson-heritage-plaid-shirt',
    name: 'Crimson Heritage Plaid Shirt',
    category: 'Menswear',
    subcategory: 'Casual Shirts',
    price: 1500,
    inStock: true,
    image: `${SITE_URL}/assets/hd/IMG-20261216-WA0037_e2f09d47.webp`,
    description:
      'Royal burgundy and warm parchment ivory plaid shirt crafted in a brushed heritage cotton flannel-linen blend.',
    fabric: 'Brushed Heritage Cotton Flannel-Linen Blend',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'vv-imperial-tusker-signature-shirt',
    slug: 'imperial-tusker-signature-shirt',
    name: 'Imperial Tusker Signature Shirt',
    category: 'Menswear',
    subcategory: 'Signature Collection',
    price: 2000,
    inStock: true,
    image: `${SITE_URL}/assets/hd/IMG-20261216-WA0015_8ed1afc8.webp`,
    description:
      'Limited-batch obsidian tailored shirt showcasing metallic-gold geometric tusker artwork in mercerized cotton-sateen.',
    fabric: 'Luxury Mercerized Cotton-Sateen Blend',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'vv-phoenix-embroidered-signature-jeans',
    slug: 'imperial-phoenix-signature-denim',
    name: 'Imperial Phoenix Signature Denim',
    category: 'Womenswear',
    subcategory: 'Signature Collection',
    price: 4100,
    inStock: true,
    image: `${SITE_URL}/assets/hd/phoenix_top_espresso_main_1797643505215.webp`,
    description:
      'Limited-edition women’s straight-leg denim featuring hand-detailed embroidered rising phoenix artwork and antique-brass chain detailing.',
    fabric: 'Heavyweight 14 oz Washed Cotton Denim',
    sizes: ['26', '28', '30', '32', '34', '36'],
  },
];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function injectRootFallback(html, fallbackHtml) {
  return html.replace('<div id="root"></div>', `<div id="root">${fallbackHtml}</div>`);
}

function replaceMeta(html, pattern, replacement) {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function main() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    console.error('prerender: dist/index.html not found — run vite build first.');
    process.exit(1);
  }

  const baseTemplate = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

  // 1. Pre-render crawler-readable static summary on dist/index.html
  const homeFallback = `
    <main style="max-width:960px;margin:0 auto;padding:48px 24px;font-family:'Plus Jakarta Sans',sans-serif;color:#111111;background:#F6F2EA;">
      <p style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#6E5221;">Elevate Your Presence. Define Your Value.</p>
      <h1 style="font-family:'Cormorant Garamond',serif;font-size:42px;margin:12px 0;">VALOREVITAE — Luxury Menswear &amp; Womenswear</h1>
      <p style="font-size:16px;line-height:1.6;max-width:640px;">VALOREVITAE offers luxury outfits designed to make every customer feel truly elevated. Explore our curated menswear and womenswear collections below.</p>
      <section style="margin-top:32px;">
        <h2 style="font-family:'Cormorant Garamond',serif;font-size:28px;">Featured Collection</h2>
        <ul style="list-style:none;padding:0;display:grid;gap:16px;">
          ${PRODUCTS.map(
            (p) => `
          <li style="border:1px solid #d9d1c3;padding:16px;background:#fff;">
            <a href="/products/${escapeHtml(p.slug)}" style="color:#111111;text-decoration:none;font-weight:600;font-size:18px;">${escapeHtml(p.name)}</a>
            <p style="margin:6px 0;font-size:14px;color:#333;">${escapeHtml(p.category)} · ${escapeHtml(p.subcategory)} · ${escapeHtml(formatInr(p.price))}</p>
            <p style="margin:0;font-size:13px;color:#555;">${escapeHtml(p.description)}</p>
          </li>`
          ).join('\n')}
        </ul>
      </section>
    </main>`;

  fs.writeFileSync(INDEX_HTML_PATH, injectRootFallback(baseTemplate, homeFallback), 'utf8');

  // 2. Pre-render individual static product HTML pages at dist/products/<slug>/index.html
  for (const product of PRODUCTS) {
    const canonicalUrl = `${SITE_URL}/products/${product.slug}`;
    const pageTitle = `${product.name} — ${product.category} | VALOREVITAE`;
    const metaDesc = `${product.name} (${formatInr(product.price)}). ${product.description}`;
    const productJsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: [product.image],
      sku: product.id,
      brand: {
        '@type': 'Brand',
        name: 'VALOREVITAE',
      },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'INR',
        price: product.price,
        availability: product.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      },
    });

    let pageHtml = baseTemplate;
    pageHtml = replaceMeta(pageHtml, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(metaDesc)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      '<meta property="og:type" content="product" />'
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(metaDesc)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtml(OG_IMAGE_URL)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:secure_url" content="${escapeHtml(OG_IMAGE_URL)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
      '<meta property="og:image:type" content="image/jpeg" />'
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i,
      '<meta property="og:image:width" content="1200" />'
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i,
      '<meta property="og:image:height" content="630" />'
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${escapeHtml(product.name)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(metaDesc)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(OG_IMAGE_URL)}" />`
    );
    pageHtml = replaceMeta(
      pageHtml,
      /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image:alt" content="${escapeHtml(product.name)}" />`
    );
    pageHtml = pageHtml.replace(
      '</head>',
      `    <script id="vv-product-ld" type="application/ld+json">${productJsonLd}</script>\n  </head>`
    );

    const productFallback = `
      <main style="max-width:860px;margin:0 auto;padding:48px 24px;font-family:'Plus Jakarta Sans',sans-serif;color:#111111;background:#F6F2EA;">
        <p style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#6E5221;">VALOREVITAE · ${escapeHtml(product.category)} · ${escapeHtml(product.subcategory)}</p>
        <h1 style="font-family:'Cormorant Garamond',serif;font-size:40px;margin:10px 0;">${escapeHtml(product.name)}</h1>
        <p style="font-size:20px;font-weight:600;margin:8px 0;">${escapeHtml(formatInr(product.price))}</p>
        <p style="font-size:15px;line-height:1.6;">${escapeHtml(product.description)}</p>
        <p style="font-size:14px;color:#333;"><strong>Fabric:</strong> ${escapeHtml(product.fabric)}</p>
        <p style="font-size:14px;color:#333;"><strong>Sizes:</strong> ${escapeHtml(product.sizes.join(', '))}</p>
        <p style="font-size:14px;color:#333;"><strong>Availability:</strong> ${product.inStock ? 'In Stock' : 'Out of Stock'}</p>
        <p style="margin-top:24px;"><a href="/" style="color:#111111;text-decoration:underline;">← Back to VALOREVITAE Storefront</a></p>
      </main>`;

    const outDir = path.join(DIST_DIR, 'products', product.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), injectRootFallback(pageHtml, productFallback), 'utf8');
  }

  console.log(`prerender: generated static HTML for home + ${PRODUCTS.length} product pages.`);
}

main();
