import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_PRODUCTS, SEED_SEASONS, seasonsForMaterial, FW26_PRODUCTS, FW26_DETAILS, FW26_MERGED } from './seed-products.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Everything the shop writes (database + uploaded photos) lives here. Back this folder up.
export const DATA_DIR = path.resolve(process.env.MDON_DATA_DIR || path.join(ROOT, 'data'));
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'mdon.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id          TEXT PRIMARY KEY,
    name_sq     TEXT NOT NULL,
    name_en     TEXT NOT NULL DEFAULT '',
    categories  TEXT NOT NULL DEFAULT '[]',
    region      TEXT NOT NULL,
    material_sq TEXT NOT NULL DEFAULT '',
    material_en TEXT NOT NULL DEFAULT '',
    label       TEXT,
    price       INTEGER NOT NULL,
    badge       TEXT,
    image       TEXT,
    featured    INTEGER NOT NULL DEFAULT 0,
    active      INTEGER NOT NULL DEFAULT 1,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    code       TEXT UNIQUE,
    name       TEXT NOT NULL,
    phone      TEXT NOT NULL,
    email      TEXT NOT NULL DEFAULT '',
    city       TEXT NOT NULL,
    address    TEXT NOT NULL,
    note       TEXT NOT NULL DEFAULT '',
    payment    TEXT NOT NULL,
    lang       TEXT NOT NULL DEFAULT 'sq',
    status     TEXT NOT NULL DEFAULT 'e_re',
    subtotal   INTEGER NOT NULL,
    shipping   INTEGER NOT NULL,
    total      INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    name_sq    TEXT NOT NULL,
    price      INTEGER NOT NULL,
    qty        INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    lang       TEXT NOT NULL DEFAULT 'sq',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
  CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`);

// ---------- Dashboard accounts & security (schema version 1) ----------
// Up to 2 people, each with a password + authenticator app (2FA), one-time recovery codes,
// device sessions and an audit log. The old single "owner" table is migrated in.
if (db.prepare('PRAGMA user_version').get().user_version < 1) {
  const hadOwner = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'owner'").get();
  db.exec('BEGIN');
  try {
    db.exec(`
      CREATE TABLE users (
        id                   INTEGER PRIMARY KEY AUTOINCREMENT,
        email                TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash        TEXT NOT NULL,
        role                 TEXT NOT NULL DEFAULT 'admin',   -- 'pronar' (owner) or 'admin'
        totp_secret          TEXT,                            -- base32; NULL until the app is linked
        totp_last_step       INTEGER NOT NULL DEFAULT 0,      -- blocks reusing a code
        must_change_password INTEGER NOT NULL DEFAULT 0,
        failed_logins        INTEGER NOT NULL DEFAULT 0,
        locked_until         INTEGER NOT NULL DEFAULT 0,
        created_at           TEXT NOT NULL DEFAULT (datetime('now')),
        last_login_at        TEXT
      );

      CREATE TABLE recovery_codes (
        user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        code_hash TEXT NOT NULL,
        used_at   TEXT
      );

      DROP TABLE IF EXISTS sessions;
      CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        last_seen  INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        ip         TEXT NOT NULL DEFAULT '',
        user_agent TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE audit_log (
        id      INTEGER PRIMARY KEY AUTOINCREMENT,
        at      TEXT NOT NULL DEFAULT (datetime('now')),
        user_id INTEGER,
        email   TEXT NOT NULL DEFAULT '',
        action  TEXT NOT NULL,
        detail  TEXT NOT NULL DEFAULT '',
        ip      TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX idx_audit_at ON audit_log(at);
    `);
    if (hadOwner) {
      db.exec(`INSERT INTO users (email, password_hash, role) SELECT email, password_hash, 'pronar' FROM owner; DROP TABLE owner;`);
    }
    db.exec('PRAGMA user_version = 1');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Online payments (schema version 2) ----------
if (db.prepare('PRAGMA user_version').get().user_version < 2) {
  db.exec('BEGIN');
  try {
    db.exec(`
      ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'ne_pritje';
      ALTER TABLE orders ADD COLUMN stripe_session_id TEXT;
      ALTER TABLE orders ADD COLUMN stripe_payment_intent TEXT;
      ALTER TABLE orders ADD COLUMN paid_at TEXT;
      CREATE UNIQUE INDEX idx_orders_stripe_session ON orders(stripe_session_id) WHERE stripe_session_id IS NOT NULL;
      CREATE INDEX idx_orders_status ON orders(status, created_at);
      PRAGMA user_version = 2;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Collections by season (schema version 3) ----------
if (db.prepare('PRAGMA user_version').get().user_version < 3) {
  db.exec('BEGIN');
  try {
    db.exec("ALTER TABLE products ADD COLUMN seasons TEXT NOT NULL DEFAULT '[]'");
    const setSeasons = db.prepare('UPDATE products SET seasons = ? WHERE id = ?');
    for (const r of db.prepare('SELECT id, material_sq FROM products').all()) {
      setSeasons.run(JSON.stringify(SEED_SEASONS[r.id] || seasonsForMaterial(r.material_sq)), r.id);
    }
    db.exec('PRAGMA user_version = 3');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- The shop moves to Toronto: Canadian dollars and Canadian addresses (schema version 4) ----------
// Prices were whole Lekë; they become whole Canadian dollars (about 63 Lekë per dollar, products rounded to $5).
// The owner sets the final prices in the dashboard.
if (db.prepare('PRAGMA user_version').get().user_version < 4) {
  const LEK_PER_CAD = 63;
  db.exec('BEGIN');
  try {
    db.function('lek_to_cad', (lek) => Math.round(lek / LEK_PER_CAD));
    db.function('lek_to_cad_price', (lek) => Math.max(5, Math.round(lek / LEK_PER_CAD / 5) * 5));
    db.exec(`
      UPDATE products SET price = lek_to_cad_price(price);
      UPDATE order_items SET price = lek_to_cad(price);
      UPDATE orders SET subtotal = lek_to_cad(subtotal), shipping = lek_to_cad(shipping), total = lek_to_cad(total);
      ALTER TABLE orders ADD COLUMN province TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN postal_code TEXT NOT NULL DEFAULT '';
      PRAGMA user_version = 4;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Newsletter sent on to Brevo (schema version 5) ----------
// subscribers.newsletter: NULL = not sent yet, 'ok' = sent (confirmation email on its way), 'refuzuar' = Brevo refused the address
if (db.prepare('PRAGMA user_version').get().user_version < 5) {
  db.exec('BEGIN');
  try {
    db.exec(`
      ALTER TABLE subscribers ADD COLUMN newsletter TEXT;
      PRAGMA user_version = 5;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Site visitors (schema version 6) ----------
// No cookies and no IP addresses stored: a visitor is a one-way hash of IP + browser + the day,
// so the same person counts once a day and cannot be followed from one day to the next.
// visits: one row per visitor per day; page_views: views of each page per day; settings: the hash secret
if (db.prepare('PRAGMA user_version').get().user_version < 6) {
  db.exec('BEGIN');
  try {
    db.exec(`
      CREATE TABLE visits (
        day TEXT NOT NULL,
        visitor TEXT NOT NULL,
        views INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (day, visitor)
      ) WITHOUT ROWID;
      CREATE TABLE page_views (
        day TEXT NOT NULL,
        path TEXT NOT NULL,
        views INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (day, path)
      ) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      PRAGMA user_version = 6;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- "Forgot password" links for the owner panel (schema version 7) ----------
// Only a hash of the token is kept; each link expires after 30 minutes and works once.
if (db.prepare('PRAGMA user_version').get().user_version < 7) {
  db.exec('BEGIN');
  try {
    db.exec(`
      CREATE TABLE password_resets (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        used_at INTEGER
      );
      PRAGMA user_version = 7;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- The Fall/Winter '26 collection (schema version 8) ----------
// Adds the first real M'DON pieces and hides the old sample catalogue (hidden, not deleted: it can be shown again from the dashboard).
if (db.prepare('PRAGMA user_version').get().user_version < 8) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO products (id, name_sq, name_en, categories, seasons, region, material_sq, material_en, label, price, badge, image, featured, sort_order)
    VALUES (:id, :name_sq, :name_en, :categories, :seasons, '', :material_sq, :material_en, :label, :price, :badge, :image, :featured, :sort_order)
  `);
  const hide = db.prepare('UPDATE products SET active = 0, featured = 0 WHERE id = ?');
  db.exec('BEGIN');
  try {
    SEED_PRODUCTS.forEach((p) => hide.run(p.id));
    FW26_PRODUCTS.forEach((p, i) => insert.run({
      label: null,
      featured: 0,
      ...p,
      categories: JSON.stringify(p.categories),
      seasons: JSON.stringify(['dimer']),
      sort_order: i - 100,   // before anything already in the shop
    }));
    db.exec('PRAGMA user_version = 8');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Product page: back photo, description; size on each order line (schema version 9) ----------
if (db.prepare('PRAGMA user_version').get().user_version < 9) {
  db.exec('BEGIN');
  try {
    db.exec(`
      ALTER TABLE products ADD COLUMN image_back TEXT;
      ALTER TABLE products ADD COLUMN desc_sq TEXT NOT NULL DEFAULT '';
      ALTER TABLE products ADD COLUMN desc_en TEXT NOT NULL DEFAULT '';
      ALTER TABLE order_items ADD COLUMN size TEXT NOT NULL DEFAULT '';
    `);
    const set = db.prepare('UPDATE products SET image_back = :image_back, desc_sq = :desc_sq, desc_en = :desc_en WHERE id = :id');
    FW26_DETAILS.forEach((d) => set.run(d));
    db.exec('PRAGMA user_version = 9');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- Colours: one product per design, black or white (schema version 10) ----------
// The separate black and white pieces are hidden (not deleted) and replaced by one product with a colour choice.
if (db.prepare('PRAGMA user_version').get().user_version < 10) {
  db.exec('BEGIN');
  try {
    db.exec(`
      ALTER TABLE products ADD COLUMN colors TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE order_items ADD COLUMN color TEXT NOT NULL DEFAULT '';
    `);
    const get = db.prepare('SELECT * FROM products WHERE id = ?');
    const insert = db.prepare(`
      INSERT OR IGNORE INTO products (id, name_sq, name_en, categories, seasons, region, material_sq, material_en, label, price, badge, image, image_back, desc_sq, desc_en, colors, featured, active, sort_order)
      VALUES (:id, :name_sq, :name_en, :categories, :seasons, :region, :material_sq, :material_en, :label, :price, :badge, :image, :image_back, :desc_sq, :desc_en, :colors, :featured, :active, :sort_order)
    `);
    const hide = db.prepare('UPDATE products SET active = 0, featured = 0 WHERE id = ?');
    for (const m of FW26_MERGED) {
      const base = get.get(m.from[0]);
      if (!base) continue;
      const cols = ['categories', 'seasons', 'region', 'material_sq', 'material_en', 'label', 'price', 'badge', 'desc_sq', 'desc_en', 'featured', 'active', 'sort_order'];
      insert.run({
        ...Object.fromEntries(cols.map((c) => [c, base[c]])),
        id: m.id,
        name_sq: m.name_sq,
        name_en: m.name_en,
        image: m.colors[0].image,
        image_back: m.colors[0].image_back,
        colors: JSON.stringify(m.colors),
      });
      m.from.forEach((id) => hide.run(id));
    }
    db.exec('PRAGMA user_version = 10');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- A $1 piece for testing real card payments (schema version 11) ----------
// Unlisted: only its own link opens it (/produkti/test-1-dollar). Hide it from the dashboard after the test.
if (db.prepare('PRAGMA user_version').get().user_version < 11) {
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR IGNORE INTO products (id, name_sq, name_en, categories, seasons, region, material_sq, material_en, label, price, image, image_back, desc_sq, desc_en, featured, active, sort_order)
      VALUES ('test-1-dollar', 'Produkt test', 'Test product', '[]', '[]', '', 'Provë', 'Test', 'unisex', 1,
        '/img/koleksioni/tshirt-te-dua.jpg', '/img/koleksioni/tshirt-te-dua-mbrapa.jpg',
        'Vetëm për të provuar pagesën me kartë. Nuk dërgohet asgjë.', 'Only for testing card payment. Nothing is shipped.', 0, 1, 999)
    `).run();
    db.exec('PRAGMA user_version = 11');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- The $1 test is done: the piece is removed (schema version 12) ----------
// Old orders keep their own copy of the name and price, so nothing else changes.
if (db.prepare('PRAGMA user_version').get().user_version < 12) {
  db.exec("DELETE FROM products WHERE id = 'test-1-dollar'; PRAGMA user_version = 12;");
}

export function tx(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export const productFromRow = (r) => ({
  id: r.id,
  name_sq: r.name_sq,
  name_en: r.name_en,
  categories: JSON.parse(r.categories),
  seasons: JSON.parse(r.seasons || '[]'),
  region: r.region,
  material_sq: r.material_sq,
  material_en: r.material_en,
  label: r.label,
  price: r.price,
  badge: r.badge,
  image: r.image,
  image_back: r.image_back || null,
  colors: JSON.parse(r.colors || '[]'),
  desc_sq: r.desc_sq || '',
  desc_en: r.desc_en || '',
  featured: Boolean(r.featured),
  active: Boolean(r.active),
  sort_order: r.sort_order,
});

// First run: fill the catalogue with the starting collection
if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  const insert = db.prepare(`
    INSERT INTO products (id, name_sq, name_en, categories, seasons, region, material_sq, material_en, label, price, badge, featured, sort_order)
    VALUES (:id, :name_sq, :name_en, :categories, :seasons, :region, :material_sq, :material_en, :label, :price, :badge, :featured, :sort_order)
  `);
  tx(() => SEED_PRODUCTS.forEach((p, i) => insert.run({
    label: null,
    badge: null,
    featured: 0,
    ...p,
    categories: JSON.stringify(p.categories),
    seasons: JSON.stringify(SEED_SEASONS[p.id] || seasonsForMaterial(p.material_sq)),
    sort_order: i,
  })));
}
