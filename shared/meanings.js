// What the Albanian phrase on each design means. Shown on the product page ("Çfarë do të thotë?"),
// and given to Google and AI assistants as a question and answer, so "what does t'kam zemër mean" finds the shop.
// Keyed by the design, the same for the t-shirt and the hoodie (the id without "tshirt-" or "hoodie-").
// A design missing here simply shows no meaning.
export const MEANINGS = {
  'te-dua': {
    phrase: 'Te dua',
    sq: '“Të dua”: dy fjalët më të thjeshta dhe më të forta të dashurisë në shqip. Në anglisht: “I love you”.',
    en: '“Te dua” means “I love you” in Albanian: the simplest words of love in the language.',
  },
  'tkam-zemer': {
    phrase: 'T’kam zemër',
    sq: '“T’kam zemër” është mënyra jonë për t’i thënë dikujt “zemra ime”: je ti ai që dua.',
    en: '“T’kam zemër” is an Albanian term of endearment, roughly “you are my heart” or “my darling”.',
  },
  'a-ke-ti-zemer': {
    phrase: 'A ke ti zemër?',
    sq: '“A ke ti zemër? T’më duash gjithë jetën” do të thotë: “A ke zemër të më duash gjithë jetën?”',
    en: '“A ke ti zemër? T’më duash gjithë jetën” means “Do you have the heart to love me all your life?” in Albanian.',
  },
  'a-ke-ti-zemer-script': {
    phrase: 'A ke ti zemër?',
    sq: '“A ke ti zemër?” do të thotë “A ke zemër?”: pyetja e atij që do të dashurohet përgjithmonë.',
    en: '“A ke ti zemër?” means “Do you have a heart?” in Albanian, the question of someone asking to be loved for life.',
  },
  'luksin-e-kom-ves': {
    phrase: 'Luksin e kom ves',
    sq: '“Luksin e kom ves” do të thotë “Luksin e kam veshur”: luksi nuk blihet, vishet.',
    en: '“Luksin e kom ves” is Albanian (Gheg dialect) for “I’m wearing the luxury”.',
  },
  'a-tmerr-malli': {
    phrase: 'A t’merr malli?',
    sq: '“A t’merr malli?” do të thotë “A të merr malli?”: për çdo shqiptar larg shtëpisë. Mbrapa: “N’kujtime mun me m’gjet”, pra “Në kujtime mund të më gjesh”.',
    en: '“A t’merr malli?” means “Do you miss it?” or “Do you feel homesick?” in Albanian. On the back, “N’kujtime mun me m’gjet” means “You can find me in memories”.',
  },
  'tkena-shnetin': {
    phrase: 'T’kena shnetin',
    sq: '“T’kena shnetin” është një urim i ngrohtë shqiptar, si “të kemi shëndetin”: thuhet si falënderim dhe bekim.',
    en: '“T’kena shnetin” is a warm Albanian blessing, roughly “may we have your health”, said as a thank-you and a good wish.',
  },
  'a-ha-shqip': {
    phrase: 'A ha shqip?',
    sq: '“A ha shqip?” është loja jonë me pyetjen “A flet shqip?”, që çdo shqiptar jashtë e ka dëgjuar të paktën një herë.',
    en: '“A ha shqip?” is a playful twist on “A flet shqip?” (“Do you speak Albanian?”), the question every Albanian abroad has heard.',
  },
};

export const meaningFor = (id) => MEANINGS[String(id).replace(/^(tshirt|hoodie)-/, '')] || null;
