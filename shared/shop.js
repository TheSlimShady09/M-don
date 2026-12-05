// Rules shared by the shop (browser) and the server, so prices and labels never disagree.

// The shop is in Toronto and ships within Canada. Prices are whole Canadian dollars.
export const CURRENCY = 'CAD';
export const SHIPPING_FREE_FROM = 250; // $ CAD
export const SHIPPING_COST = 15; // $ CAD

// Canadian provinces and territories (shipping address)
export const PROVINCES = {
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island',
  QC: 'Québec', SK: 'Saskatchewan', YT: 'Yukon',
};

/** Canadian postal code, e.g. M5V 2T6. Returns it tidied up, or null when it isn't one. */
export function postalCode(value) {
  const s = String(value || '').toUpperCase().replace(/[\s-]+/g, '');
  return /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(s) ? `${s.slice(0, 3)} ${s.slice(3)}` : null;
}

export const shippingFor = (subtotal, onlyTest = false) => (onlyTest || subtotal === 0 || subtotal >= SHIPPING_FREE_FROM ? 0 : SHIPPING_COST);

// A $1 piece for trying real card payments: it opens only from its own link (never listed, never indexed)
// and ships free, so the charge is exactly $1. Hide it from the dashboard when the test is done.
export const TEST_PRODUCT_ID = 'test-1-dollar';
// true: the $1 test product shows in the catalog (Google still never sees it). Set false to hide it again.
export const SHOW_TEST_PRODUCT = false;
export const isListed = (p) => SHOW_TEST_PRODUCT || p.id !== TEST_PRODUCT_ID;

export const CATEGORIES = {
  burra: { sq: 'Burra', en: 'Men' },
  gra: { sq: 'Gra', en: 'Women' },
  femije: { sq: 'Fëmijë', en: 'Kids' },
};

// The collections are organised by season. `title` is the definite form used as a page heading.
export const SEASONS = {
  pranvere: { sq: 'Pranverë', en: 'Spring', title: 'Pranvera' },
  vere: { sq: 'Verë', en: 'Summer', title: 'Vera' },
  vjeshte: { sq: 'Vjeshtë', en: 'Autumn', title: 'Vjeshta' },
  dimer: { sq: 'Dimër', en: 'Winter', title: 'Dimri' },
};

/** Season for a date, a month ahead like the shops: November–January winter, February–April spring, May–July summer, August–October autumn */
export const seasonOf = (date = new Date()) => ['dimer', 'pranvere', 'vere', 'vjeshte'][Math.floor(((date.getMonth() + 2) % 12) / 3)];

// Where a product was made, north to south (shown on the product, not used for collections)
export const REGIONS = {
  malesia: 'Malësia',
  kukesi: 'Kukësi',
  shkodra: 'Shkodra',
  tirana: 'Tirana',
  korca: 'Korça',
  gjirokastra: 'Gjirokastra',
};

export const LABELS = {
  unisex: { sq: 'Unisex', en: 'Unisex' },
  aksesore: { sq: 'Aksesorë', en: 'Accessories' },
};

export const BADGES = {
  risi: { sq: 'Risi', en: 'New' },
  seri: { sq: 'Seri e kufizuar', en: 'Limited edition' },
};

export const PAYMENT_METHODS = {
  karte: { sq: 'Kartë', en: 'Card' },   // Stripe Checkout (cards, Apple Pay, Google Pay); shown only when Stripe keys are set
  dorezim: { sq: 'Pagesë në dorëzim', en: 'Cash on delivery' },
  banke: { sq: 'Transfertë bankare', en: 'Bank transfer' },
};
// What customers can choose at checkout. The others stay above only so older orders keep their name.
export const CHECKOUT_PAYMENTS = ['karte'];

// Card orders wait in "pret_pagesen" until Stripe confirms the payment; they never count as sales before that.
export const ORDER_STATUSES = {
  pret_pagesen: 'Pret pagesën',
  e_re: 'E re',
  ne_pergatitje: 'Në përgatitje',
  derguar: 'Dërguar',
  dorezuar: 'Dorëzuar',
  anuluar: 'Anuluar',
};

export const PAYMENT_STATUSES = {
  ne_pritje: 'Në pritje',      // cash on delivery / bank transfer not yet received, or card not yet paid
  paguar: 'Paguar',
  deshtoi: 'Dështoi',
  rimbursuar: 'Rimbursuar',
};

// Statuses that are not (yet) a sale
export const NOT_SOLD = ['anuluar', 'pret_pagesen'];

export const MAX_QTY = 20;

// Colours a design can come in; `swatch` paints the little circle on the product page
export const COLORS = {
  zeze: { sq: 'E zezë', en: 'Black', swatch: '#141012' },
  bardhe: { sq: 'E bardhë', en: 'White', swatch: '#ffffff' },
};

// Clothing sizes, smallest first (standard sizing)
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
