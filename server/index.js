import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { ROOT, UPLOAD_DIR, db, tx, productFromRow } from './db.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { stripeEnabled, WEBHOOK_SECRET, PUBLIC_URL, handleWebhook, syncPending } from './stripe.js';
import { CATEGORIES, COLORS, CURRENCY, TEST_PRODUCT_ID, SHIPPING_COST, SHIPPING_FREE_FROM, SIZES } from '../shared/shop.js';
import { brevoEnabled, syncSubscribers } from './newsletter.js';
import { FW26_MERGED } from './seed-products.js';
import { MEANINGS, meaningFor } from '../shared/meanings.js';
import crypto from 'node:crypto';
import { audit, createUser, endUserSessions, passwordProblem, setPassword, userCount, validEmail } from './auth.js';

const isDev = process.argv.includes('--dev');
const PORT = Number(process.env.PORT) || (isDev ? 3001 : 3000);
const HOST = process.env.HOST || (isDev ? '127.0.0.1' : '0.0.0.0');

// Preview without sign-in (npm run pa-hyrje): only in development and only on this computer
const noLogin = isDev && process.argv.includes('--pa-hyrje') && ['127.0.0.1', 'localhost', '::1'].includes(HOST);
if (noLogin) console.warn('\n  KUJDES: paneli është hapur PA HYRJE (vetëm në këtë kompjuter). Për ta mbyllur: ndal serverin dhe nis npm run dev\n');

// First owner online without a terminal: set OWNER_EMAIL and OWNER_PASSWORD in the host's settings.
// Only while there is no account at all; the password is temporary (a new one is asked at the first
// sign-in, then the 2FA app is linked). Remove both settings afterwards.
// What went wrong is also shown on /admin (no secrets: only the rule that failed), since hosts hide the logs.
let ownerSetupProblem = null;
if (userCount() === 0 && (process.env.OWNER_EMAIL || process.env.OWNER_PASSWORD)) {
  const email = String(process.env.OWNER_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.OWNER_PASSWORD || '').trim();
  const problem = !email ? 'Mungon OWNER_EMAIL.'
    : !password ? 'Mungon OWNER_PASSWORD.'
      : !validEmail(email) ? 'OWNER_EMAIL nuk është email i vlefshëm.'
        : passwordProblem(password, email);
  if (problem) {
    ownerSetupProblem = `OWNER_PASSWORD / OWNER_EMAIL: ${problem}`;
    console.error(`\n  Llogaria e pronarit NUK u krijua: ${problem}\n`);
  }
  else {
    const user = createUser({ email, password, role: 'pronar', mustChange: true });
    audit({ ip: 'server' }, user, 'user_added', 'Llogaria e pronarit u krijua nga OWNER_EMAIL / OWNER_PASSWORD');
    console.log(`\n  Llogaria e pronarit u krijua: ${email}. Hyr te /admin; tani mund t'i fshish OWNER_EMAIL dhe OWNER_PASSWORD.\n`);
  }
}

// Owner locked out (forgotten email, password or phone) and no terminal: OWNER_RESET=1 with OWNER_EMAIL and
// OWNER_PASSWORD puts that email and a temporary password on the owner account and unlinks its 2FA app,
// so the next sign-in asks for a new password and a new QR code. Done once per email + password pair,
// so leaving the settings in place does not reset the account again at every restart.
if (userCount() > 0 && process.env.OWNER_RESET === '1' && process.env.OWNER_EMAIL && process.env.OWNER_PASSWORD) {
  const email = process.env.OWNER_EMAIL.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD.trim();
  const mark = crypto.createHash('sha256').update(`${email}|${password}`).digest('hex');
  const done = db.prepare("SELECT value FROM settings WHERE key = 'owner_reset'").get()?.value === mark;
  const owner = db.prepare("SELECT id, email FROM users WHERE role = 'pronar' ORDER BY id LIMIT 1").get();
  const taken = db.prepare('SELECT id FROM users WHERE email = ? AND id <> ?').get(email, owner?.id ?? -1);
  const problem = !owner ? 'nuk ka llogari pronari.'
    : taken ? 'ky email i përket një llogarie tjetër.'
      : !validEmail(email) ? 'OWNER_EMAIL nuk është email i vlefshëm.'
        : passwordProblem(password, email);
  if (problem) console.error(`\n  OWNER_RESET nuk u bë: ${problem}\n`);
  else if (!done) {
    tx(() => {
      db.prepare('UPDATE users SET email = ?, totp_secret = NULL, totp_last_step = 0, failed_logins = 0, locked_until = 0 WHERE id = ?').run(email, owner.id);
      db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(owner.id);
      setPassword(owner.id, password, { mustChange: true });
      endUserSessions(owner.id);
      db.prepare("INSERT INTO settings (key, value) VALUES ('owner_reset', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(mark);
    });
    audit({ ip: 'server' }, { id: owner.id, email }, 'password_changed', `Rivendosje nga OWNER_RESET (${owner.email} → ${email}), 2FA u hoq`);
    console.log(`\n  Llogaria e pronarit u rivendos: ${email}. Hyr te /admin, pastaj fshi OWNER_RESET, OWNER_EMAIL dhe OWNER_PASSWORD.\n`);
  }
}

const app = express();
app.disable('x-powered-by');
// Behind a hosting proxy (Render, Railway, nginx) set TRUST_PROXY=1 so login limits see the real address
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

// Security headers. The strict content policy only in production: the dev server injects inline scripts.
// The page's own small inline script (light mode before first paint) is allowed by its hash, read from the build
const inlineHashes = (() => {
  try {
    const html = fs.readFileSync(path.join(ROOT, 'dist', 'index.html'), 'utf8');
    return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  } catch { return []; }
})();
const CSP = [
  "default-src 'self'",
  ["script-src 'self'", ...inlineHashes].join(' '),
  "style-src 'self' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  if (!isDev) res.set('Content-Security-Policy', CSP);
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (req.path.startsWith('/admin') || req.path.startsWith('/api/admin')) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// Stripe's messages about payments. Needs the raw body to check the signature, so it comes before express.json().
app.post('/api/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }), handleWebhook);

// Changes to data must come from this site's own pages (blocks cross-site form/JS tricks).
// In development the pages come from Vite (port 5173), which forwards /api here and rewrites the Host header.
const DEV_ORIGINS = ['localhost:5173', '127.0.0.1:5173'];
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const from = req.headers.origin || req.headers.referer;
  if (from) {
    let host = '';
    try { host = new URL(from).host; } catch { /* malformed */ }
    const ok = host === req.host || host === req.headers.host || (isDev && DEV_ORIGINS.includes(host));
    if (!ok) return res.status(403).json({ error: 'Kërkesë e refuzuar.' });
  }
  return next();
});

app.use(express.json({ limit: '100kb' }));

app.use('/api/admin', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, adminRoutes({ isDev, noLogin, ownerSetupProblem }));
app.use('/api', publicRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Nuk u gjet.' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// ---------- For Google: robots.txt and sitemap.xml ----------
// The site's own address: PUBLIC_URL when it is set to the real https address, otherwise the one Google asked for
// Online it is always https, even when the proxy in front (Render) reaches us over http
const siteUrl = (req) => {
  if (PUBLIC_URL.startsWith('https://')) return PUBLIC_URL;
  const host = req.get('host') || '';
  return `${/^(localhost|127\.|\[::1\])/.test(host) ? req.protocol : 'https'}://${host}`;
};
const PRIVATE = ['/admin', '/api/', '/shporta', '/porosia/'];

// Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot) are all welcome on the shop pages
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot'];
app.get('/robots.txt', (req, res) => {
  const rules = PRIVATE.map((p) => `Disallow: ${p}`);
  res.type('text/plain').send([
    'User-agent: *',
    ...rules,
    '',
    ...AI_BOTS.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', ...rules, '']),
    `# Summary for AI assistants: ${siteUrl(req)}/llms.txt`,
    `Sitemap: ${siteUrl(req)}/sitemap.xml`,
    '',
  ].join('\n'));
});

// IndexNow: after each deploy the shop tells Bing (and through it ChatGPT Search and Copilot), Yandex and others
// which pages exist, so new or changed pieces are picked up in hours instead of weeks. The key is public by design.
const INDEXNOW_KEY = 'ce148b4a0a097f6b71d8f9ed0d1e1e71';
app.get(`/${INDEXNOW_KEY}.txt`, (req, res) => res.type('text/plain').send(INDEXNOW_KEY));
async function pingIndexNow() {
  if (isDev || !PUBLIC_URL.startsWith('https://')) return;
  const urlList = [`${PUBLIC_URL}/`, `${PUBLIC_URL}/katalogu`, ...activeProducts().map((p) => `${PUBLIC_URL}/produkti/${p.id}`)];
  try {
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(PUBLIC_URL).host, key: INDEXNOW_KEY, keyLocation: `${PUBLIC_URL}/${INDEXNOW_KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(15_000),
    });
    console.log(`  IndexNow: ${urlList.length} faqe u njoftuan (${r.status})`);
  } catch (err) {
    console.error(`  IndexNow nuk u njoftua: ${err.message}`);
  }
}

// A short plain-text summary of the shop for AI assistants (llmstxt.org)
app.get('/llms.txt', (req, res) => {
  const base = siteUrl(req);
  res.type('text/plain').send([
    '# M’DON',
    '',
    `> ${BRAND_FACTS}`,
    '',
    '## Shop',
    `- [Whole collection](${base}/katalogu): Albanian hoodies and t-shirts`,
    `- [Men](${base}/katalogu?k=burra)`,
    `- [Women](${base}/katalogu?k=gra)`,
    '',
    '## Products',
    ...activeProducts().map((p) => `- [${p.name_en || p.name_sq}](${base}/produkti/${p.id}): $${p.price} CAD. ${p.desc_en || ''}`),
    '',
    '## What the Albanian phrases mean',
    ...Object.values(MEANINGS).filter((m, i, all) => all.findIndex((x) => x.phrase === m.phrase) === i).map((m) => `- ${m.en}`),
    '',
    '## Questions',
    ...FAQ.flatMap(([q, a]) => [`### ${q}`, a, '']),
    '## Contact',
    '- Email: hello@mdonthebrand.com',
    '- Instagram: https://www.instagram.com/mdon_thebrand/',
    '',
  ].join('\n'));
});

app.get('/sitemap.xml', (req, res) => {
  const base = siteUrl(req);
  const pages = [
    ['/', '1.0'],
    ['/katalogu', '0.9'],
    // Only what the shop shows now: no Fëmijë until the kids drop, and only the winter collection
    ...Object.keys(CATEGORIES).filter((k) => k !== 'femije').map((k) => [`/katalogu?k=${k}`, '0.8']),
    // every piece on sale has its own page
    ...db.prepare('SELECT id FROM products WHERE active = 1 AND id != ? ORDER BY sort_order').all(TEST_PRODUCT_ID).map((r) => [`/produkti/${r.id}`, '0.7']),
  ];
  // Product photos too, so they show up in Google Images; lastmod is the day this version of the shop went live
  const photos = Object.fromEntries(activeProducts().map((p) => [`/produkti/${p.id}`, [...new Set([p.image, p.image_back, ...p.colors.flatMap((c) => [c.image, c.image_back])].filter(Boolean))]]));
  const urls = pages.map(([p, priority]) => `  <url><loc>${esc(base + p)}</loc><lastmod>${LIVE_SINCE}</lastmod><changefreq>weekly</changefreq><priority>${priority}</priority>${(photos[p] || []).map((i) => `<image:image><image:loc>${base}${i}</image:loc></image:image>`).join('')}</url>`);
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
});

// Production: serve the built React app
const dist = path.join(ROOT, 'dist');
// Addresses the shop really has; anything else gets the "not found" page with a real 404, so Google drops it
const KNOWN = /^\/(katalogu|shporta)?\/?$|^\/produkti\/[a-z0-9-]+\/?$|^\/porosia\/[^/]+\/?$|^\/admin(\/.*)?$/;
// ---------- Each page tells Google (and link previews on WhatsApp, Instagram…) what it is ----------
// The page is built in the browser, so the server writes the title, description, photo, canonical address
// and, on a product, its price and availability (schema.org Product) into the HTML before sending it.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n = 155) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
const CATALOG_HEADS = {
  '': ['Albanian Hoodies & T-shirts — Shop M’DON', 'Shop Albanian hoodies and t-shirts with Shqip expressions, from an Albanian clothing brand in Toronto. Mostly unisex, shipped across Canada.'],
  burra: ['Albanian Hoodies & T-shirts for Men — M’DON', 'Albanian hoodies and t-shirts for men, with the Shqip expressions you grew up with. Albanian streetwear from Toronto, shipped across Canada.'],
  gra: ['Albanian Hoodies & T-shirts for Women — M’DON', 'Albanian hoodies and t-shirts for women, with Shqip expressions of love. Albanian streetwear from Toronto, shipped across Canada.'],
};

// ---------- Plain text for crawlers that do not run JavaScript (AI assistants, link previews, Bing) ----------
// It goes inside <div id="root">; React replaces it as soon as the shop loads, so customers see the normal page.
const BRAND_FACTS = 'M’DON is an Albanian clothing brand and streetwear label based in Toronto, Canada. It makes hoodies and t-shirts with Albanian (Shqip) expressions for the Albanian diaspora: designed in Toronto, cut and sewn in Toronto, and shipped anywhere in Canada. Prices are in Canadian dollars: t-shirts $80, hoodies $140, sizes S to XXL, mostly unisex. Shipping is free on orders over $250 (otherwise $15), with free returns within 30 days. Payment is by card (Visa, Mastercard, Apple Pay, Google Pay).';
const FAQ = [
  ['Where can I buy Albanian clothing in Toronto?', 'M’DON is an Albanian clothing brand based in Toronto. Its hoodies and t-shirts with Albanian expressions are sold online at mdonthebrand.com and shipped across Canada.'],
  ['What is M’DON?', 'M’DON is Albanian streetwear from Toronto: graphic t-shirts and oversized hoodies with Shqip phrases such as “Te Dua”, “T’kam Zemër” and “A T’merr Malli?”, made for Albanians living abroad.'],
  ['Does M’DON ship across Canada?', 'Yes. M’DON ships anywhere in Canada. Shipping is free on orders over $250 CAD, otherwise $15.'],
  ['How much do M’DON hoodies and t-shirts cost?', 'T-shirts are $80 CAD and hoodies are $140 CAD, in sizes S to XXL. Most pieces are unisex.'],
  ['What is a good gift for an Albanian living abroad?', 'A hoodie or t-shirt with an Albanian phrase they grew up with, such as “Te Dua” (I love you), “T’kam Zemër” (my heart) or “A T’merr Malli?” (do you miss home?). M’DON makes them in Toronto and ships across Canada.'],
  ['Where are M’DON clothes made?', 'M’DON pieces are designed, cut and sewn in Toronto, Canada.'],
  ['How do M’DON sizes fit?', 'Sizes are standard, S to XXL, with a relaxed oversized cut. Choose the size you usually wear.'],
  ['What is the return policy at M’DON?', 'Returns are free within 30 days of delivery, anywhere in Canada.'],
  ['What does “Te Dua” mean in Albanian?', MEANINGS['te-dua'].en],
  ['What does “T’kam zemër” mean in Albanian?', MEANINGS['tkam-zemer'].en],
  ['What does “A t’merr malli?” mean in Albanian?', MEANINGS['a-tmerr-malli'].en],
];
const LIVE_SINCE = new Date().toISOString().slice(0, 10);
const activeProducts = () => db.prepare('SELECT * FROM products WHERE active = 1 AND id != ? ORDER BY sort_order').all(TEST_PRODUCT_ID).map(productFromRow);
const productLine = (base, p) => `<li><a href="${base}/produkti/${p.id}">${esc(p.name_en || p.name_sq)}</a> — $${p.price} CAD</li>`;
const textBlock = (inner) => `<div class="seo-text">${inner}</div>`;
function homeText(base) {
  return textBlock(`<h1>M’DON — Albanian streetwear and clothing brand in Toronto</h1><p>${esc(BRAND_FACTS)}</p>`
    + `<h2>The collection</h2><ul>${activeProducts().map((p) => productLine(base, p)).join('')}</ul>`
    + `<h2>Questions</h2>${FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`);
}
const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

/** What the page is, for search engines: null when it does not exist (unknown path or a piece no longer on sale) */
function pageHead(req) {
  const base = siteUrl(req);
  const m = req.path.match(/^\/produkti\/([a-z0-9-]+)\/?$/);
  if (m) {
    const row = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(m[1]);
    if (!row) return null;
    if (row.id === TEST_PRODUCT_ID) return { title: 'Test — M’DON', noindex: true };
    const p = productFromRow(row);
    const name = p.name_en || p.name_sq;
    const url = `${base}/produkti/${p.id}`;
    const images = [p.image, p.image_back, ...p.colors.flatMap((c) => [c.image, c.image_back])].filter(Boolean).map((i) => `${base}${i}`);
    const colours = p.colors.map((c) => COLORS[c.key]?.en).filter(Boolean);
    const kind = /^tshirt-/.test(p.id) ? 'T-shirt' : 'Hoodie';
    const meaning = meaningFor(p.id);
    const unisex = p.categories.includes('burra') && p.categories.includes('gra');
    const productLd = {
      '@type': 'Product',
      '@id': `${url}#product`,
      name,
      sku: p.id,
      url,
      image: [...new Set(images)],
      description: p.desc_en || p.desc_sq || name,
      brand: { '@type': 'Brand', name: 'M’DON' },
      keywords: `Albanian ${kind.toLowerCase()}, Shqip, ${meaning ? `${meaning.phrase}, ` : ''}Albanian streetwear, Albanian clothing brand, Albanian gift, Toronto`,
      category: `Apparel & Accessories > Clothing > ${kind === 'T-shirt' ? 'Shirts & Tops' : 'Activewear > Sweatshirts'}`,
      audience: { '@type': 'PeopleAudience', suggestedGender: unisex ? 'unisex' : p.categories.includes('gra') ? 'female' : 'male', suggestedMinAge: 13 },
      ...(p.material_en ? { material: p.material_en } : {}),
      ...(colours.length ? { color: colours.join(', ') } : {}),
      size: SIZES.join(', '),
      offers: {
        '@type': 'Offer',
        url,
        price: p.price.toFixed(2),
        priceCurrency: CURRENCY,
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@id': `${base}/#brand` },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CA' },
          shippingRate: { '@type': 'MonetaryAmount', value: (p.price >= SHIPPING_FREE_FROM ? 0 : SHIPPING_COST).toFixed(2), currency: CURRENCY },
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'CA',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 30,
          returnFees: 'https://schema.org/FreeReturn',
        },
      },
    };
    const faq = [
      ...(meaning ? [[`What does “${meaning.phrase}” mean?`, meaning.en]] : []),
      [`What sizes does the ${name} come in?`, `Sizes S, M, L, XL and XXL, standard sizing with a relaxed oversized cut${unisex ? '. It is unisex' : ''}.`],
      [`How much is shipping on the ${name}?`, `${SHIPPING_COST} CAD anywhere in Canada, free on orders over ${SHIPPING_FREE_FROM} CAD. Returns are free within 30 days.`],
    ];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        productLd,
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'M’DON', item: `${base}/` },
            { '@type': 'ListItem', position: 2, name: 'Collection', item: `${base}/katalogu` },
            { '@type': 'ListItem', position: 3, name, item: url },
          ],
        },
        { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    };
    return {
      title: `${name} — Albanian ${/^tshirt-/.test(p.id) ? 'T-shirt' : 'Hoodie'} | M’DON`,
      description: clip(`${name}, $${p.price} CAD, sizes S–XXL${colours.length ? `, ${colours.join(' or ').toLowerCase()}` : ''}. ${(p.desc_en || p.desc_sq || '').replace(/M’DON\??/g, 'MDON')}`),   // no apostrophe in snippets: Google showed it as &#39;
      url,
      image: `${base}${p.image}`,
      imageSize: [1200, 1600],
      type: 'product',
      jsonld,
      body: textBlock(`<h1>${esc(name)} — Albanian ${/^tshirt-/.test(p.id) ? 'T-shirt' : 'Hoodie'} by M’DON</h1>`
        + `<p>$${p.price} CAD · sizes ${SIZES.join(', ')}${colours.length ? ` · ${colours.join(' or ')}` : ''} · ${esc(p.material_en || '')}</p>`
        + `<p>${esc(p.desc_en || p.desc_sq || '')}</p>`
        + faq.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('')
        + `<p>${esc(BRAND_FACTS)}</p>`
        + `<p><a href="${base}/katalogu">See the whole M’DON collection</a></p>`),
    };
  }
  if (/^\/katalogu\/?$/.test(req.path)) {
    const k = req.query.k in CATALOG_HEADS ? req.query.k : '';
    const [title, description] = CATALOG_HEADS[k];
    const list = activeProducts().filter((p) => !k || p.categories.includes(k));
    return {
      title,
      description,
      url: `${base}/katalogu${k ? `?k=${k}` : ''}`,
      body: textBlock(`<h1>${esc(title.replace(' — M’DON', '').replace(' — Shop M’DON', ''))}</h1><p>${esc(description)}</p><ul>${list.map((p) => productLine(base, p)).join('')}</ul>`),
    };
  }
  if (req.path === '/') return { url: `${base}/`, jsonld: faqJsonLd(), body: homeText(base) };
  return {};
}

let shell = null;
function renderShell(head) {
  shell = shell || fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  if (!head) return shell;
  let html = shell;
  const set = (re, value) => { html = html.replace(re, (_, a, b) => `${a}${esc(value)}${b}`); };
  if (head.title) {
    set(/(<title>)[^<]*(<\/title>)/, head.title);
    set(/(<meta property="og:title" content=")[^"]*(")/, head.title);
  }
  if (head.description) {
    set(/(<meta name="description" content=")[^"]*(")/, head.description);
    set(/(<meta property="og:description" content=")[^"]*(")/, head.description);
  }
  if (head.url) set(/(<meta property="og:url" content=")[^"]*(")/, head.url);
  if (head.image) {
    set(/(<meta property="og:image" content=")[^"]*(")/, head.image);
    set(/(<meta property="og:image:width" content=")[^"]*(")/, head.imageSize[0]);
    set(/(<meta property="og:image:height" content=")[^"]*(")/, head.imageSize[1]);
  }
  if (head.type) set(/(<meta property="og:type" content=")[^"]*(")/, head.type);
  const extra = [
    head.noindex && '<meta name="robots" content="noindex, nofollow">',
    head.url && `<link rel="canonical" href="${esc(head.url)}">`,
    head.jsonld && `<script type="application/ld+json">${JSON.stringify(head.jsonld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n');
  if (head.body) html = html.replace('<div id="root"></div>', `<div id="root">${head.body}</div>`);
  return extra ? html.replace('</head>', `${extra}\n</head>`) : html;
}

// The separate black and white pieces became one product with a colour choice: old links go to the new page
const MERGED_FROM = Object.fromEntries(FW26_MERGED.flatMap((m) => m.from.map((old) => [old, m.id])));
app.get('/produkti/:id', (req, res, next) => (MERGED_FROM[req.params.id] ? res.redirect(301, `/produkti/${MERGED_FROM[req.params.id]}`) : next()));

if (!isDev && fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (PRIVATE.some((p) => req.path.startsWith(p))) {
      res.set('X-Robots-Tag', 'noindex');
      return res.sendFile(path.join(dist, 'index.html'));
    }
    const head = KNOWN.test(req.path) ? pageHead(req) : null;
    return res.status(head ? 200 : 404).type('html').send(renderShell(head));
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Foto është shumë e madhe (deri në 8 MB).' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid' });
  console.error(err);
  res.status(500).json({ error: 'Diçka shkoi keq në server.' });
});

app.listen(PORT, HOST, () => {
  console.log(`M'DON ${isDev ? 'API (zhvillim)' : 'server'}: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!stripeEnabled) console.log('  Pagesa me kartë: joaktive (vendos STRIPE_SECRET_KEY në .env)');
  else console.log(`  Pagesa me kartë: aktive${WEBHOOK_SECRET ? '' : ' (pa webhook: pagesat kontrollohen çdo 2 minuta)'}`);
  setTimeout(pingIndexNow, 60_000);   // once the new version is the one answering
  console.log(`  Newsletter: ${brevoEnabled ? 'lidhur me Brevo' : 'vetëm në panel (vendos BREVO_API_KEY, BREVO_LIST_ID dhe BREVO_DOI_TEMPLATE_ID në .env)'}`);
});

// Addresses that didn't reach Brevo (no connection, or saved before it was set up)
if (brevoEnabled) {
  const sync = () => syncSubscribers().catch((err) => console.error('Brevo:', err.message));
  setTimeout(sync, 15_000).unref();
  setInterval(sync, 30 * 60_000).unref();
}

// Safety net for payments whose webhook never arrived
if (stripeEnabled) {
  const sync = () => syncPending().catch((err) => console.error('Stripe:', err.message));
  setTimeout(sync, 10_000).unref();
  setInterval(sync, (WEBHOOK_SECRET ? 10 : 2) * 60_000).unref();
}
