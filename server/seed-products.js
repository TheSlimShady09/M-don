// The starting collection, loaded into an empty database on first run.
// After that, products are managed from the owner dashboard.
export const SEED_PRODUCTS = [
  // Burra
  { id: 'xhamadan-i-qendisur', name_sq: 'Xhamadan i qëndisur', name_en: 'Embroidered xhamadan', categories: ['burra'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 395, badge: 'risi', featured: 1 },
  { id: 'xhamadan-klasik', name_sq: 'Xhamadan klasik', name_en: 'Classic xhamadan', categories: ['burra'], region: 'tirana', material_sq: 'Lesh', material_en: 'Wool', price: 340 },
  { id: 'jelek-me-motiv-qilimi', name_sq: 'Jelek me motiv qilimi', name_en: 'Kilim-motif vest', categories: ['burra'], region: 'kukesi', material_sq: 'Lesh', material_en: 'Wool', price: 235, badge: 'risi' },
  { id: 'kemishe-liri', name_sq: 'Këmishë liri', name_en: 'Linen shirt', categories: ['burra'], region: 'korca', material_sq: 'Li', material_en: 'Linen', price: 155, featured: 1 },
  { id: 'pantallona-leshi', name_sq: 'Pantallona leshi', name_en: 'Wool trousers', categories: ['burra'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 260 },
  { id: 'kostum-i-zi', name_sq: 'Kostum i zi', name_en: 'Black suit', categories: ['burra'], region: 'korca', material_sq: 'Lesh merino', material_en: 'Merino wool', price: 665 },
  { id: 'pallto-leshi-gri', name_sq: 'Pallto leshi gri', name_en: 'Grey wool coat', categories: ['burra'], region: 'gjirokastra', material_sq: 'Lesh', material_en: 'Wool', price: 570 },
  { id: 'kopsa-argjendi', name_sq: 'Kopsa argjendi për mansheta', name_en: 'Silver cufflinks', categories: ['burra'], region: 'shkodra', material_sq: 'Argjend', material_en: 'Silver', price: 185, badge: 'seri', label: 'aksesore' },

  // Gra
  { id: 'fustan-me-theke', name_sq: 'Fustan me thekë', name_en: 'Fringed dress', categories: ['gra'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 515, badge: 'risi', featured: 1 },
  { id: 'pallto-me-motiv-qilimi', name_sq: 'Pallto me motiv qilimi', name_en: 'Kilim-motif coat', categories: ['gra'], region: 'kukesi', material_sq: 'Lesh', material_en: 'Wool', price: 605, badge: 'risi', featured: 1 },
  { id: 'fund-leshi-me-qendisje', name_sq: 'Fund leshi me qëndisje', name_en: 'Embroidered wool skirt', categories: ['gra'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 315 },
  { id: 'kemishe-e-qendisur', name_sq: 'Këmishë e qëndisur', name_en: 'Embroidered blouse', categories: ['gra'], region: 'shkodra', material_sq: 'Li', material_en: 'Linen', price: 195 },
  { id: 'vathe-filigrani', name_sq: 'Vathë filigrani', name_en: 'Filigree earrings', categories: ['gra'], region: 'shkodra', material_sq: 'Argjend', material_en: 'Silver', price: 225, badge: 'seri', label: 'aksesore', featured: 1 },
  { id: 'jelek-kadifeje', name_sq: 'Jelek kadifeje', name_en: 'Velvet vest', categories: ['gra'], region: 'tirana', material_sq: 'Kadife', material_en: 'Velvet', price: 285 },
  { id: 'fustan-mbremjeje', name_sq: 'Fustan mbrëmjeje', name_en: 'Evening dress', categories: ['gra'], region: 'korca', material_sq: 'Mëndafsh', material_en: 'Silk', price: 715 },
  { id: 'shall-me-theke', name_sq: 'Shall me thekë', name_en: 'Fringed shawl', categories: ['gra'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 140 },
  { id: 'varese-argjendi', name_sq: 'Varëse argjendi', name_en: 'Silver pendant', categories: ['gra'], region: 'shkodra', material_sq: 'Argjend', material_en: 'Silver', price: 265, label: 'aksesore' },
  { id: 'xhakete-leshi', name_sq: 'Xhaketë leshi', name_en: 'Wool jacket', categories: ['gra'], region: 'gjirokastra', material_sq: 'Lesh', material_en: 'Wool', price: 435 },

  // Fëmijë
  { id: 'jelek-i-qendisur', name_sq: 'Jelek i qëndisur', name_en: 'Embroidered vest', categories: ['femije'], region: 'kukesi', material_sq: 'Lesh', material_en: 'Wool', price: 135, featured: 1 },
  { id: 'fustan-i-vogel-me-theke', name_sq: 'Fustan i vogël me thekë', name_en: 'Little fringed dress', categories: ['femije'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 190, badge: 'risi' },
  { id: 'xhamadan-i-vogel', name_sq: 'Xhamadan i vogël', name_en: 'Little xhamadan', categories: ['femije'], region: 'malesia', material_sq: 'Lesh', material_en: 'Wool', price: 165 },
  { id: 'qeleshe-e-vogel', name_sq: 'Qeleshe e vogël', name_en: 'Little qeleshe', categories: ['femije'], region: 'tirana', material_sq: 'Lesh i shtypur', material_en: 'Felted wool', price: 65 },
  { id: 'kemishe-liri-femije', name_sq: 'Këmishë liri', name_en: 'Linen shirt', categories: ['femije'], region: 'korca', material_sq: 'Li', material_en: 'Linen', price: 95 },
  { id: 'pulover-me-motiv-qilimi', name_sq: 'Pulovër me motiv qilimi', name_en: 'Kilim-motif jumper', categories: ['femije'], region: 'kukesi', material_sq: 'Lesh', material_en: 'Wool', price: 125 },
  { id: 'pallto-e-vogel', name_sq: 'Pallto e vogël', name_en: 'Little coat', categories: ['femije'], region: 'gjirokastra', material_sq: 'Lesh', material_en: 'Wool', price: 230 },
  { id: 'shall-i-vogel', name_sq: 'Shall i vogël', name_en: 'Little scarf', categories: ['femije'], region: 'gjirokastra', material_sq: 'Lesh', material_en: 'Wool', price: 60 },

  // Unisex (Burra dhe Gra)
  { id: 'qeleshe-e-bardhe', name_sq: 'Qeleshe e bardhë', name_en: 'White qeleshe', categories: ['burra', 'gra'], region: 'tirana', material_sq: 'Lesh i shtypur', material_en: 'Felted wool', price: 110, label: 'unisex', featured: 1 },
  { id: 'shall-leshi', name_sq: 'Shall leshi', name_en: 'Wool scarf', categories: ['burra', 'gra'], region: 'gjirokastra', material_sq: 'Lesh', material_en: 'Wool', price: 120, label: 'unisex', featured: 1 },
];

// Prices are whole Canadian dollars.

// Seasons of the starting collection: linen and silk for spring/summer, wool for autumn/winter,
// light wool vests for the in-between seasons, silver all year.
const ALL_YEAR = ['pranvere', 'vere', 'vjeshte', 'dimer'];
const WARM = ['pranvere', 'vere'];
const COLD = ['vjeshte', 'dimer'];
const MILD = ['pranvere', 'vjeshte'];
export const SEED_SEASONS = {
  'xhamadan-i-qendisur': MILD,
  'xhamadan-klasik': MILD,
  'jelek-me-motiv-qilimi': MILD,
  'kemishe-liri': WARM,
  'pantallona-leshi': COLD,
  'kostum-i-zi': COLD,
  'pallto-leshi-gri': COLD,
  'kopsa-argjendi': ALL_YEAR,
  'fustan-me-theke': COLD,
  'pallto-me-motiv-qilimi': COLD,
  'fund-leshi-me-qendisje': COLD,
  'kemishe-e-qendisur': WARM,
  'vathe-filigrani': ALL_YEAR,
  'jelek-kadifeje': COLD,
  'fustan-mbremjeje': WARM,
  'shall-me-theke': COLD,
  'varese-argjendi': ALL_YEAR,
  'xhakete-leshi': COLD,
  'jelek-i-qendisur': MILD,
  'fustan-i-vogel-me-theke': COLD,
  'xhamadan-i-vogel': MILD,
  'qeleshe-e-vogel': COLD,
  'kemishe-liri-femije': WARM,
  'pulover-me-motiv-qilimi': COLD,
  'pallto-e-vogel': ['dimer'],
  'shall-i-vogel': ['dimer'],
  'qeleshe-e-bardhe': COLD,
  'shall-leshi': ['dimer'],
};

/** Best guess for a product without a season yet, from its material */
export function seasonsForMaterial(material = '') {
  const m = material.toLowerCase();
  if (/argjend|ar\b|filigran/.test(m)) return ALL_YEAR;
  if (/\bli\b|liri|pambuk|mëndafsh|mendafsh/.test(m)) return WARM;
  return COLD;
}

// Fall/Winter '26, the first M'DON collection: graphic tees and oversized hoodies, mostly unisex.
// Added by schema version 8 (db.js); prices are a starting point and can be changed in the dashboard.
const TEE = { material_sq: 'Pambuk', material_en: 'Cotton', price: 80 };
const HOODIE = { material_sq: 'Pambuk', material_en: 'Cotton', price: 120 };
const BOTH = { categories: ['burra', 'gra'], label: 'unisex' };
export const FW26_PRODUCTS = [
  { id: 'hoodie-te-dua-zeze', name_sq: 'Hoodie Te Dua · E zezë', name_en: 'Te Dua Hoodie · Black', ...HOODIE, ...BOTH, featured: 1 },
  { id: 'tshirt-tkam-zemer-zeze', name_sq: 'T-shirt T’kam Zemër · E zezë', name_en: 'T’kam Zemër T-shirt · Black', ...TEE, ...BOTH, featured: 1 },
  { id: 'hoodie-she-likes-me-zeze', name_sq: 'Hoodie She Likes Me · E zezë', name_en: 'She Likes Me Hoodie · Black', ...HOODIE, categories: ['burra'], featured: 1 },
  { id: 'tshirt-a-ke-ti-zemer', name_sq: 'T-shirt A Ke Ti Zemër?', name_en: 'A Ke Ti Zemër? T-shirt', ...TEE, ...BOTH, featured: 1 },
  { id: 'hoodie-varja', name_sq: 'Hoodie Varja', name_en: 'Varja Hoodie', ...HOODIE, ...BOTH, featured: 1 },
  { id: 'tshirt-luksin-e-kom-ves', name_sq: 'T-shirt Luksin e Kom Ves', name_en: 'Luksin e Kom Ves T-shirt', ...TEE, ...BOTH, featured: 1 },
  { id: 'hoodie-mos-ta-nin-rrush', name_sq: 'Hoodie Mos Ta Nin Rrush', name_en: 'Mos Ta Nin Rrush Hoodie', ...HOODIE, ...BOTH, featured: 1 },
  { id: 'tshirt-a-tmerr-malli', name_sq: 'T-shirt A T’merr Malli?', name_en: 'A T’merr Malli? T-shirt', ...TEE, ...BOTH, featured: 1 },
  { id: 'hoodie-got-a-feeling', name_sq: 'Hoodie Got a Feeling', name_en: 'Got a Feeling Hoodie', ...HOODIE, ...BOTH },
  { id: 'tshirt-got-a-feeling', name_sq: 'T-shirt Got a Feeling', name_en: 'Got a Feeling T-shirt', ...TEE, ...BOTH },
  { id: 'hoodie-te-dua-bardhe', name_sq: 'Hoodie Te Dua · E bardhë', name_en: 'Te Dua Hoodie · White', ...HOODIE, ...BOTH },
  { id: 'tshirt-te-dua', name_sq: 'T-shirt Te Dua', name_en: 'Te Dua T-shirt', ...TEE, ...BOTH },
  { id: 'hoodie-she-likes-me-bardhe', name_sq: 'Hoodie She Likes Me · E bardhë', name_en: 'She Likes Me Hoodie · White', ...HOODIE, categories: ['burra'] },
  { id: 'hoodie-luksin-e-kom-ves', name_sq: 'Hoodie Luksin e Kom Ves', name_en: 'Luksin e Kom Ves Hoodie', ...HOODIE, ...BOTH },
  { id: 'tshirt-tkam-zemer-bardhe', name_sq: 'T-shirt T’kam Zemër · E bardhë', name_en: 'T’kam Zemër T-shirt · White', ...TEE, ...BOTH },
  { id: 'tshirt-a-ke-ti-zemer-script', name_sq: 'T-shirt A Ke Ti Zemër? · Script', name_en: 'A Ke Ti Zemër? T-shirt · Script', ...TEE, ...BOTH },
  { id: 'tshirt-tkena-shnetin', name_sq: 'T-shirt T’kena Shnetin', name_en: 'T’kena Shnetin T-shirt', ...TEE, ...BOTH },
  { id: 'tshirt-a-ha-shqip', name_sq: 'T-shirt A Ha Shqip?', name_en: 'A Ha Shqip? T-shirt', ...TEE, ...BOTH },
  { id: 'tshirt-varja', name_sq: 'T-shirt Varja', name_en: 'Varja T-shirt', ...TEE, ...BOTH },
].map((p) => ({ image: `/img/koleksioni/${p.id}.jpg`, ...p }));
