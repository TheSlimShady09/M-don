import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLang, useTitle } from '../lib/i18n.jsx';
import { useCart } from '../lib/cart.jsx';
import { useProducts } from '../lib/products.js';
import { CATEGORIES, COLORS, LABELS, SHIPPING_COST, SHIPPING_FREE_FROM, SIZES } from '../../shared/shop.js';
import { Media, Wrap } from '../components/ui.jsx';
import ProductCard from '../components/ProductCard.jsx';
import CardMarks from '../components/CardMarks.jsx';
import NotFound from './NotFound.jsx';
import { meaningFor } from '../../shared/meanings.js';

// One piece: front and back photos, size, add to bag or buy now, what it says, fit, shipping and returns.
export default function Product() {
  const { id } = useParams();
  const { t, lang, pick, pname, pmaterial, price } = useLang();
  const { products, all, loading, error } = useProducts();
  const { add } = useCart();
  const navigate = useNavigate();
  const [size, setSize] = useState('');
  const [sizeError, setSizeError] = useState(false);
  const [view, setView] = useState(0);
  const [color, setColor] = useState('');
  const p = all.find((x) => x.id === id);
  useTitle(p ? pname(p) : null);

  // A new product starts fresh: no size chosen, front photo first
  useEffect(() => { setSize(''); setSizeError(false); setView(0); setColor(''); }, [id]);

  if (loading) return <section className="min-h-[70svh] bg-white" aria-busy="true" />;
  if (error) return <section className="bg-white py-32 text-center text-stone"><p>{t('Produktet nuk u ngarkuan. Rifresko faqen pas pak.')}</p></section>;
  if (!p) return <NotFound />;

  const name = pname(p);
  const kind = p.label ? pick(LABELS[p.label]) : pick(CATEGORIES[p.categories[0]]);
  const desc = (lang === 'en' && p.desc_en) || p.desc_sq;
  const meaning = meaningFor(p.id);
  // Designs in more than one colour: the first is shown until the customer picks another, and the photos follow
  const shade = p.colors?.find((c) => c.key === color) || p.colors?.[0] || null;
  const front = shade?.image || p.image;
  const back = shade ? shade.image_back : p.image_back;
  const photos = [[front, t('Para')], ...(back ? [[back, t('Mbrapa')]] : [])];
  const isTee = /^tshirt-/.test(p.id);
  const related = products
    .filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c)) && !x.categories.every((c) => c === 'femije'))
    .sort((a, b) => (/^tshirt-/.test(b.id) === isTee) - (/^tshirt-/.test(a.id) === isTee))
    .slice(0, 4);

  const buy = (thenCart) => {
    if (!size) {
      setSizeError(true);
      document.getElementById('size-picker')?.focus();
      return;
    }
    add(p.id, size, shade?.key || '');
    if (thenCart) navigate('/shporta');
  };

  return (
    <>
      <section className="bg-white pb-[clamp(72px,9vw,128px)] pt-6 text-ink lg:pt-10">
        <Wrap>
          <nav aria-label={t('Ku ndodhesh')}>
            <ol className="flex flex-wrap gap-2.5 caps-xs tracking-[.28em] text-stone [&>li+li]:before:mr-2.5 [&>li+li]:before:text-crimson [&>li+li]:before:content-['/']">
              <li><Link to="/" className="hover:text-ink">{t('Kryefaqja')}</Link></li>
              <li><Link to="/katalogu" className="hover:text-ink">{t('Katalogu')}</Link></li>
              <li aria-current="page" className="text-ink">{name}</li>
            </ol>
          </nav>

          <div className="mt-6 grid items-start gap-x-[clamp(32px,5vw,88px)] gap-y-10 lg:mt-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            {/* Photos: one at a time, front first; the arrows (or the thumbnails) show the back */}
            <div>
              <div className="relative bg-[#f6f4f3]">
                <Media key={photos[view][0]} src={photos[view][0]} alt={`${name}: ${photos[view][1].toLowerCase()}`} ratio="3 / 4" tone="light" eager />
                <p className="absolute bottom-4 left-4 z-[2] caps-xs text-stone" aria-live="polite">{photos[view][1]}</p>
                {photos.length > 1 && (
                  <>
                    <button type="button" onClick={() => setView((view + photos.length - 1) % photos.length)} aria-label={t('Foto e mëparshme')} className="absolute left-3 top-1/2 z-[2] grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white">
                      <Chevron dir="left" />
                    </button>
                    <button type="button" onClick={() => setView((view + 1) % photos.length)} aria-label={t('Foto tjetër')} className="absolute right-3 top-1/2 z-[2] grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:bg-ink hover:text-white">
                      <Chevron dir="right" />
                    </button>
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="mt-3 flex gap-3" role="group" aria-label={t('Fotot')}>
                  {photos.map(([src, label], i) => (
                    <button
                      key={src}
                      type="button"
                      aria-pressed={view === i}
                      aria-label={label}
                      onClick={() => setView(i)}
                      className="w-[76px] border border-transparent bg-[#f6f4f3] opacity-60 transition hover:opacity-100 aria-pressed:border-ink aria-pressed:opacity-100"
                    >
                      <Media src={src} ratio="3 / 4" tone="light" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Buying */}
            <div className="lg:sticky lg:top-28">
              <p className="caps-xs text-stone">{kind} · {pmaterial(p)}</p>
              <h1 className="mt-3 font-serif text-[length:clamp(36px,3.6vw,54px)] font-light leading-[1.05]">{name}</h1>
              <p className="mt-4 text-xl tabular-nums">{price(p.price)}</p>
              {desc && <p className="mt-6 max-w-[52ch] leading-relaxed text-ink/80">{desc}</p>}

              {p.colors?.length > 1 && (
                <fieldset className="mt-9">
                  <div className="flex items-baseline gap-3">
                    <legend className="caps text-ink">{t('Ngjyra')}</legend>
                    <span className="text-[13px] text-stone">{pick(COLORS[shade.key])}</span>
                  </div>
                  <div role="radiogroup" aria-label={t('Ngjyra')} className="mt-4 flex gap-3">
                    {p.colors.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        role="radio"
                        aria-checked={shade.key === c.key}
                        aria-label={pick(COLORS[c.key])}
                        title={pick(COLORS[c.key])}
                        onClick={() => { setColor(c.key); setView(0); }}
                        className="grid size-11 place-items-center rounded-full border border-transparent transition-colors hover:border-stone aria-checked:border-ink"
                      >
                        <span className="size-8 rounded-full border border-rule" style={{ background: COLORS[c.key].swatch }} />
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              <fieldset className="mt-9">
                <div className="flex items-baseline justify-between">
                  <legend className="caps text-ink">{t('Masa')}</legend>
                  <span className="text-[13px] text-stone">{t('Masa standarde')}</span>
                </div>
                <div
                  id="size-picker"
                  tabIndex={-1}
                  role="radiogroup"
                  aria-label={t('Masa')}
                  aria-describedby={sizeError ? 'size-error' : undefined}
                  className="mt-4 grid grid-cols-5 gap-2 outline-none"
                >
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={size === s}
                      onClick={() => { setSize(s); setSizeError(false); }}
                      className="h-12 border border-rule text-sm font-medium transition-colors hover:border-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <p id="size-error" role="alert" className="mt-3 min-h-[1.4em] text-[13px] text-crimson">{sizeError ? t('Zgjidh masën para se ta shtosh në shportë.') : ''}</p>
              </fieldset>

              <div className="mt-2 grid gap-3">
                <button type="button" onClick={() => buy(false)} className="btn btn-red h-14 w-full">{t('Shto në shportë')}</button>
                <button type="button" onClick={() => buy(true)} className="btn btn-ink h-14 w-full">{t('Bli menjëherë')}</button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-rule py-4">
                <span className="text-[13px] text-stone">{t('Pagesë e sigurt me kartë')}</span>
                <CardMarks />
              </div>

              <div className="mt-2 divide-y divide-rule border-b border-rule">
                {meaning && (
                  <Details title={t('Çfarë do të thotë?')} open>
                    <p>{lang === 'en' ? meaning.en : meaning.sq}</p>
                  </Details>
                )}
                <Details title={t('Detajet')} open={!meaning}>
                  <ul className="space-y-1.5">
                    <li>{t('Prerje oversized, me supe të rëna.')}</li>
                    <li>{pmaterial(p)}.</li>
                    <li>{p.image_back ? t('Print para dhe mbrapa, si në foto.') : t('Print si në foto.')}</li>
                    <li>{t('Prerë dhe qepur në Toronto.')}</li>
                  </ul>
                </Details>
                <Details title={t('Masa dhe prerja')}>
                  <p>{t('Masat janë standarde: zgjidh masën që vesh zakonisht. Prerja është e gjerë, si në foto.')}</p>
                </Details>
                <Details title={t('Dërgesa dhe kthimi')}>
                  <p>
                    {t('Dërgesë falas për porosi mbi')} {price(SHIPPING_FREE_FROM)}; {t('përndryshe')} {price(SHIPPING_COST)}. {t('Dërgojmë kudo në Kanada.')}
                  </p>
                  <p className="mt-2">{t('Kthim falas brenda 30 ditëve.')}</p>
                </Details>
              </div>
            </div>
          </div>
        </Wrap>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-rule bg-white pb-[clamp(88px,10vw,140px)] pt-[clamp(64px,7vw,104px)] text-ink">
          <Wrap>
            <h2 id="related-title" className="font-serif text-[length:clamp(32px,3.4vw,48px)] font-light">{t('Mund të të pëlqejë')}</h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-[clamp(16px,1.8vw,28px)] lg:grid-cols-4">
              {related.map((x) => <ProductCard key={x.id} p={x} />)}
            </ul>
          </Wrap>
        </section>
      )}
    </>
  );
}

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d={dir === 'left' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} />
    </svg>
  );
}

function Details({ title, open = false, children }) {
  return (
    <details open={open} className="group/d py-1">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 caps text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="text-lg font-light transition-transform group-open/d:rotate-45">+</span>
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed text-ink/80">{children}</div>
    </details>
  );
}
