-- はむにぎり大百科 D1スキーマ
-- 適用: npx wrangler d1 execute hamunigiri-db --remote --file=db/schema.sql
-- データ投入: node scripts/seed-d1.mjs > db/seed.sql
--             npx wrangler d1 execute hamunigiri-db --remote --file=db/seed.sql

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  character TEXT,
  category TEXT,
  category_label TEXT,
  price INTEGER,              -- NULL = 価格未確認
  size TEXT,
  status TEXT,
  release TEXT,
  description TEXT,
  color TEXT,
  symbol TEXT,
  source TEXT,                -- 出典
  checked_at TEXT,            -- 確認日
  related TEXT,               -- JSON配列文字列
  seller TEXT,                -- 販売元
  image TEXT,                 -- [PR] 販売ページ画像URL
  affiliate_url TEXT,         -- [PR] アフィリエイトリンク
  image_note TEXT,
  illustration TEXT,          -- 代替イラストのパス（将来R2へ移行）
  url TEXT                    -- 公式商品ページ
);

CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  title TEXT NOT NULL,
  body TEXT,
  source TEXT,
  checked_at TEXT,
  url TEXT,
  UNIQUE (date, title)
);

CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT,                  -- 公式 / イベント / 小売 など
  url TEXT,
  note TEXT,
  source TEXT,
  checked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_news_date ON news (date);
