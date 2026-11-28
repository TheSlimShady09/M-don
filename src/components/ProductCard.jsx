import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n.jsx';
import { BADGES, CATEGORIES, COLORS, LABELS } from '../../shared/shop.js';
import { Media } from './ui.jsx';

// One piece in a grid: only the front photo, name and price (the back is on the product page). The whole card opens the product page,
// where the size is chosen before anything goes into the bag.
export default function ProductCard({ p, className = '', style, ref, id, found = false }) {
  const { t, pick, pname, pmaterial, price } = useLang();
  const name = pname(p);
  const kind = p.label ? pick(LABELS[p.label]) : pick(CATEGORIES[p.categories[0]]);

  return (
    <li ref={ref} id={id} className={`group ${className}`} style={style}>
      <Link to={`/produkti/${p.id}`} className="block">
        <div className="relative overflow-hidden">
          {found && <span aria-hidden="true" className="found-ring" />}
          <Media
            src={p.image}
            alt={name}
            ph={`${t('Foto')}: ${name.toLowerCase()}`}
            ratio="3 / 4"
            tone="light"
            className="media-sm-quiet"
            imgClassName="group-hover:scale-[1.03]"
          />
          {p.badge && (
            <span className="absolute left-3.5 top-3.5 z-[3] bg-white px-2.5 pb-[5px] pt-1.5 text-[10px] font-medium uppercase tracking-[.26em] text-crimson">
              {pick(BADGES[p.badge])}
            </span>
          )}
          <span aria-hidden="true" className="product-add flex items-center justify-center">
            <span className="txt">{t('Zgjidh masën')}</span>
            <span className="plus">+</span>
          </span>
        </div>
        <div className="mt-[18px] grid grid-cols-1 items-baseline gap-x-4 gap-y-0.5 sm:grid-cols-[1fr_auto]">
          <h3 className="font-serif text-xl font-normal leading-tight text-ink transition-colors group-hover:text-crimson sm:text-[23px]">{name}</h3>
          <p className="whitespace-nowrap text-sm font-normal text-ink">{price(p.price)}</p>
          <p className="col-span-full flex items-center gap-2 text-[13px] text-stone">
            {kind} · {pmaterial(p)}
            {p.colors?.length > 1 && (
              <span className="ml-1 flex gap-1" aria-label={`${p.colors.length} ${t('ngjyra')}`}>
                {p.colors.map((c) => <span key={c.key} aria-hidden="true" className="size-2.5 rounded-full border border-stone/50" style={{ background: COLORS[c.key].swatch }} />)}
              </span>
            )}
          </p>
        </div>
      </Link>
    </li>
  );
}
