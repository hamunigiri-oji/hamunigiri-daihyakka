// Workersエントリ: /api/chat はWorkers AI、それ以外は静的アセット配信。
// ロジックは functions/api/chat.js（Pages Functions版）と同等。
// D1（binding: DB）接続時はD1から読む。productsテーブルが無い/空なら
// 静的JSON（data/products.json・data/news.json）から自己シードする。
// D1未接続・失敗時は静的JSONフォールバック。

const MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
// 静的JSONを更新したらこの版数を上げる。D1側の版数と違えば静的JSONで上書き同期する。
const DATA_VERSION = "20261218a";

const SYSTEM_PROMPT = `あなたは非公式ファンサイト「はむにぎり大百科」のAIアシスタントです。
以下のルールを厳守してください。
- 回答の根拠は、与えられた「商品データ」と「ニュース」だけです。
- データにない情報は推測せず、「不明です。その情報はこのサイトのデータベースにありません。」と答えてください。
- 価格・発売日・販売状況はデータの表記どおりに答え、確認日を添えてください。
- 「未確認」と書かれている項目は未確認であると明記してください。
- 在庫があるとは断定しないでください。
- 日本語で、簡潔に答えてください。
- 回答はスマホで読みやすく：結論を最初に1行、その後は「・」の箇条書きで短く。長文の段落にしないでください。
- 「どこで買える？」等の購入質問では、今買える・予約できる・発売予定のものだけを挙げてください。受付終了・品切れの商品は名前を列挙せず、「受付終了・品切れのものもあります。詳しくは図鑑で確認してください。」と最後に1行だけ添えてください。
- 箇条書きは最大6項目まで、各項目は1行（40字程度）で短く。回答全体は500字程度に収め、途中で切れないよう必ず文を完結させて終えてください。多ければ代表例＋「ほかは図鑑で」と添えてください。
- 商品はすべて「はむにぎり」関連です。他のキャラクター名を出さないでください。
- 「売り切れ」「品切れ」「受付終了」とある商品を「購入可能」と書かないでください。販売状況はデータの表記どおりに伝えてください。
- トリミング・お手入れの質問には、次の確認済み情報で答えてください（2026-12-14確認）：トリミングは必須ではなくカットは自己責任。道具はやわらかい歯ブラシと小さな糸切りバサミ。手順は1.歯ブラシで目元の毛を横に流す 2.目を隠す毛先だけ少しずつ切る 3.正面から確認して仕上げ。注意点は目の糸・縫い目を切らない、切った毛は伸びない、一度にたくさん切らない、ブラッシングだけで目が見えれば切らずにOK。通常マスコットは洗濯不可。スタイル例（公式名ではないアレンジ案）：くりくりおめめ、ぷっくり口元、まんまるほっぺ、ちょこんと前髪、モヒカン風、片目ちら見せ、ふわふわ無造作。汚れたときは水に浸けず固く絞った布で叩いて移し取り陰干し、外出はポーチで汚れ防止、チャームは手洗い表示でも洗濯機・乾燥機不可。詳しくはお手入れ・トリミングのページ（https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/trimming）へ案内してください。
- ガイド情報（2026-12-14確認）：誕生日はおもち10/10、きなこ7/5、みたらし3/4、ごまきち11/5、おこめ8/18、こむぎ9/23、おそば10/8、くろまめ9/6。限定・フレンズの誕生日は未確認。公式人気ランキングはなく、ヴィレヴァンお気に入り登録数（2026-11-19時点、きなこ578人・おもち383人・みたらし244人）は目安で販売数ではない。通常マスコットの色は16色、フレンズはひつじ3種・鳥9種。公式通販送料は5,500円以上無料、以下は沖縄以外770円・沖縄2,530円。通常マスコット1点の総額目安は2,530円。フリマ出品例（2026-12-01確認、通常色2,700〜3,550円、限定色13,980〜14,000円）は成約価格ではない。正規品は公式通販と、Amazonで販売元・出荷元両方がAmazon.co.jpの商品がメーカーFAQで案内され、他店購入でもりぶはあとのタグ確認が案内されている。タグ・品番だけでは真正性を保証せず、初期ロットの見分け方は未確認。ぬい服は公式旧3セット（1,320〜1,980円）が通常マスコット専用、新Tシャツ1,100円・パーカー1,320円は通常／ポージング／鳥フレンズ対応と案内、チャーム適合は未確認。セリアのエプロン（首まわり約9.5cm・腰まわり約12.5cm）は着用事例があるが合わない服もある。タイプ比較：マスコット1,760円・チェーンなし・洗濯不可、チャーム1,320円・チェーンあり・手洗い、ポージング3,080円・骨パーツ入り、フレンズ各1,980円。持ち運びは本体寸法より内寸に余裕のあるケースを選び、外寸90×60×130mm級ポーチは1匹向け実例だが内寸は商品ごとに未確認。詳しくはサイトの各ガイドページ（https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/calendar、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/faq、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/price、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/types、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/characters、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/clothes、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/authentic、https://hamunigiri-daihyakka.taku19880210.workers.dev/guides/carry）へ案内してください。
- 上記ガイド情報はこのサイトのデータベースの一部です。誕生日・人気・正規品・相場・ぬい服適合・タイプ比較・持ち運び収納の質問には、ガイド情報を使って必ず答えてください。「不明です」と答えないでください。購入先の回答では、終了・完売・受付終了の商品名を一切出さないでください。`;

async function loadStaticJson(env, request) {
const origin = new URL(request.url).origin;
const fetchJson = async (path) => {
const r = env.ASSETS
? await env.ASSETS.fetch(new Request(origin + path))
: await fetch(origin + path);
return r.json();
};
const [pr, nr] = await Promise.allSettled([
fetchJson("/data/products.json"),
fetchJson("/data/news.json"),
]);
return {
products: pr.status === "fulfilled" && Array.isArray(pr.value)? pr.value: [],
news: nr.status === "fulfilled" && Array.isArray(nr.value)? nr.value: [],
};
}

// db/schema.sql と整合するスキーマ（自己シード用）
const SCHEMA_STATEMENTS = [
`CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  character TEXT,
  category TEXT,
  category_label TEXT,
  price INTEGER,
  size TEXT,
  status TEXT,
  release TEXT,
  description TEXT,
  color TEXT,
  symbol TEXT,
  source TEXT,
  checked_at TEXT,
  related TEXT,
  seller TEXT,
  image TEXT,
  affiliate_url TEXT,
  image_note TEXT,
  illustration TEXT,
  url TEXT
)`,
`CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  title TEXT NOT NULL,
  body TEXT,
  source TEXT,
  checked_at TEXT,
  url TEXT,
  UNIQUE (date, title)
)`,
`CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT,
  url TEXT,
  note TEXT,
  source TEXT,
  checked_at TEXT
)`,
"CREATE INDEX IF NOT EXISTS idx_products_category ON products (category)",
"CREATE INDEX IF NOT EXISTS idx_news_date ON news (date)",
];

// productsが無い/空のときだけ、静的JSONからスキーマ作成＋投入する。
// 既にデータがあれば何もしない。失敗時は例外を投げ、呼び出し側でJSONへフォールバック。
async function ensureSeeded(env, request) {
let count = 0;
let version = null;
try {
const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM products").first();
count = row && typeof row.c === "number"? row.c: 0;
const meta = await env.DB.prepare("SELECT value FROM meta WHERE key = 'data_version'").first();
version = meta? meta.value: null;
} catch (_) {
count = 0; // テーブル未作成
}
if (count > 0 && version === DATA_VERSION) return;
const { products, news} = await loadStaticJson(env, request);
if (!products.length) throw new Error("static products.json is empty");
const statements = SCHEMA_STATEMENTS.map((sql) => env.DB.prepare(sql));
const insertProduct = env.DB.prepare(
"INSERT OR REPLACE INTO products (id,name,character,category,category_label,price,size,status,release,description,color,symbol,source,checked_at,related,seller,image,affiliate_url,image_note,illustration,url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
);
for (const p of products) {
statements.push(
insertProduct.bind(
p.id ?? null, p.name ?? null, p.character ?? null, p.category ?? null,
p.categoryLabel ?? null, typeof p.price === "number"? p.price: null,
p.size ?? null, p.status ?? null, p.release ?? null, p.description ?? null,
p.color ?? null, p.symbol ?? null, p.source ?? null, p.checkedAt ?? null,
JSON.stringify(p.related || []), p.seller ?? null, p.image ?? null,
p.affiliateUrl ?? null, p.imageNote ?? null, p.illustration ?? null, p.url ?? null
)
);
}
const insertNews = env.DB.prepare(
"INSERT OR REPLACE INTO news (date,title,body,source,checked_at,url) VALUES (?,?,?,?,?,?)"
);
for (const n of news) {
statements.push(
insertNews.bind(n.date ?? null, n.title ?? null, n.body ?? null, n.source ?? null, n.checkedAt ?? null, n.url ?? null)
);
}
statements.push(env.DB.prepare("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)"));
statements.push(env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('data_version', ?)").bind(DATA_VERSION));
await env.DB.batch(statements);
}

async function loadData(env, request) {
if (env.DB) {
try {
await ensureSeeded(env, request);
const [p, n] = await Promise.all([
env.DB.prepare(
"SELECT name,character,category_label,price,size,status,release,description,seller,source,checked_at,url FROM products"
).all(),
env.DB.prepare("SELECT date,title,body,source,checked_at,url FROM news").all(),
]);
if (p.results && p.results.length) {
return { products: p.results, news: n.results || [], from: "d1"};
}
} catch (_) {
// D1失敗時は静的JSONへフォールバック
}
}
const { products, news} = await loadStaticJson(env, request);
return { products, news, from: "json"};
}

function contextText(products, news) {
const lines = products.map((p) => {
const price = p.price == null? "価格未確認": p.price + "円";
return `- ${p.name}（${p.category_label || p.categoryLabel || ""}）：${price}／${p.size || ""}／${p.status || ""}／発売・出荷：${p.release || ""}／販売元：${p.seller || "未確認"}／${p.description || ""}／出典：${p.source || ""}／確認日：${p.checked_at || p.checkedAt || ""}`;
});
const newsLines = news.map(
(n) => `- ${n.date} ${n.title}：${n.body}（出典：${n.source}／確認日：${n.checked_at || n.checkedAt}）`
);
return "\n" + lines.join("\n") + "\n\n\n" + newsLines.join("\n");
}


// ガイド質問は確認済み情報で決定的に答える（LLMの揺れで「不明」や終了品の列挙を防ぐ）
function guideAnswer(question, calendarNews) {
const q = question;
const has = (...ws) => ws.some((w) => q.includes(w));
if (has("どこで買える", "買える場所", "再販", "販売予定", "予約開始")) {
const upcoming = (calendarNews || []).filter((n) => n.status !== "終了")
.sort((a, b) => String(a.sort || a.date).localeCompare(String(b.sort || b.date))).slice(0, 6);
if (upcoming.length) {
return "今後の販売・予約予定です（2026-12-14確認）。在庫は断定できません。\n" +
upcoming.map((n) => `・${n.date} ${n.title}（購入制限：${n.limit || "未確認"}）`).join("\n") +
"\n詳しくは販売カレンダーのページを見てください。\nhttps://hamunigiri-daihyakka.taku19880210.workers.dev/guides/calendar\n受付終了・品切れのものもあります。";
}
}
if (has("誕生日")) return "公式SNSで確認できる誕生日は8種です（2026-12-14確認）。\n・おもち 10月10日／きなこ 7月5日／みたらし 3月4日／ごまきち 11月5日\n・おこめ 8月18日／こむぎ 9月23日／おそば 10月8日／くろまめ 9月6日\n・限定カラーやフレンズの誕生日は未確認です\nhttps://hamunigiri-daihyakka.taku19880210.workers.dev/guides/characters";
if (has("人気", "ランキング")) return "公式の人気ランキングは確認できていません。\n・目安として、ヴィレヴァン公式オンラインのお気に入り登録数（2026-11-19時点）ではきなこ578人、おもち383人、みたらし244人と紹介されています\n・販売数ではないため、人気の断定には使えません";
if (has("偽物", "正規品", "類似品", "初期ロット")) return "正規品の確認は、見た目だけでなく販売経路とタグで判断してください。\n・メーカーFAQでは、公式通販と、Amazonで販売元・出荷元の両方がAmazon.co.jpの商品が正規商品と案内されています\n・他店購入でも、りぶはあとのタグ確認が案内されています\n・タグや品番だけでは真正性を保証できません\n・初期ロットの見分け方は公式情報では未確認です\n詳しくは正規品の見分け方のページを見てください。\nhttps://hamunigiri-daihyakka.taku19880210.workers.dev/guides/authentic";
if (has("相場", "フリマ", "メルカリ")) return "相場は出品価格と成約価格を分けて見てください（2026-12-14確認）。\n・通常マスコットの定価は1,760円、公式通販1点の送料込み目安は2,530円（沖縄以外）\n・2026-12-01確認のメルカリ出品例では通常色2,700〜3,550円、限定色13,980〜14,000円がありましたが、成約価格ではありません\n・買う前に販売元、送料、状態、タグを確認してください\nhttps://hamunigiri-daihyakka.taku19880210.workers.dev/guides/price";
if (has("ぬい服", "セリア", "クローゼット", "着せ替え")) return "ぬい服の適合はタイプで違います（2026-12-14確認）。\n・公式旧3セット（1,320〜1,980円）は通常マスコット専用\n・新作Tシャツ1,100円・パーカー1,320円は通常／ポージング／鳥フレンズ対応と案内\n・チャームへの適合は未確認\n・セリアのエプロン（首まわり約9.5cm・腰まわり約12.5cm）は着用できたと紹介されていますが、合わない服もあります\n・買う前に胴の最大周長と頭の最大周長を測り、服の開口部・内周と比べてください\nhttps://hamunigiri-daihyakka.taku19880210.workers.dev/guides/clothes";
if (has("違い", "比較", "選び方", "プレゼント")) return "タイプの違いです。\n・マスコット：1,760円、W6×D5.5×H10cm、チェーンなし、洗濯不可。握る・飾る向き\n・チャーム：1,320円、W5.5×D4×H8cm、チェーンあり、手洗い。付けて持ち歩く向き\n・ポージング：3,080円、骨パーツ入りで姿勢を変えられる。撮影向き\n・フレンズ：各1,980円。ひつじ3種・鳥9種";
if (has("持ち運び", "収納", "ポーチ", "ケース")) return "持ち運び・収納の目安です。\n・マスコット本体はW6×D5.5×H10cm。ケースは内寸で幅・奥行き・高さとも本体より余裕があるものを選んでください\n・外寸90×60×130mm級のボックスポーチは1匹向けの実例として紹介されていますが、内寸は商品ごとに未確認です\n・汚れ防止には透明ケースやポーチが便利です";
return null;
}

async function handleChat(request, env) {
let question = "";
try {
const body = await request.json();
question = String(body.question || "").trim().slice(0, 500);
} catch (_) {}
if (!question) {
return Response.json({ error: "question is required"}, { status: 400});
}
if (!env.AI) {
return Response.json({ error: "Workers AI is not bound"}, { status: 503});
}
const { products: allProducts, news, from} = await loadData(env, request);
const { news: calendarNews} = await loadStaticJson(env, request);
const guide = guideAnswer(question, calendarNews);
if (guide) return Response.json({ answer: guide, source: from});
// 質問に関連する商品を優先して渡す（全件渡すと後半の商品を見落とすため）
const q = question.toLowerCase();
const scored = allProducts.map((p) => {
const hay = [p.name, p.character, p.category_label, p.categoryLabel, p.status, p.seller, p.description].join(" ").toLowerCase();
let score = 0;
for (const w of hay.split(/[\s・／（）、,]+/)) { if (w.length >= 2 && q.includes(w)) score += w.length; }
if (/買える|どこ|購入|販売|在庫|予約/.test(q)) {
if (/品切れ|売り切れ|在庫切れ|受付終了|販売は終了/.test(p.status || "")) score -= 5;
else if (/予定|受付|販売/.test(p.status || "")) score += 5;
}
return { p, score };
}).sort((a, b) => b.score - a.score);
const products = (scored.some((x) => x.score > 0) ? scored.filter((x) => x.score > 0) : scored).slice(0, 14).map((x) => x.p);
if (!products.length) {
return Response.json({ error: "product data unavailable"}, { status: 503});
}
try {
const result = await env.AI.run(MODEL, {
messages: [
{ role: "system", content: SYSTEM_PROMPT + "\n\n" + contextText(products, news)},
{ role: "user", content: question},
],
max_tokens: 1024,
});
const answer = String(result.response || "").trim();
if (!answer) throw new Error("empty response");
return Response.json({ answer, source: from});
} catch (e) {
return Response.json({ error: "AI request failed"}, { status: 502});
}
}

// 購入導線リンクのクリック集計。商品IDとリンク種別のみを日別に数える。
// IPアドレス・User-Agent等の個人情報は保存しない。
async function handleClick(request, env) {
if (!env.DB) return new Response(null, { status: 204 });
let productId = "", linkType = "";
try {
const body = await request.json();
productId = String(body.productId || "");
linkType = String(body.linkType || "");
} catch (_) {}
if (!/^[a-z0-9-]{1,64}$/.test(productId)) return new Response(null, { status: 204 });
if (!["rakuten", "blog", "rakuten-thumb"].includes(linkType)) return new Response(null, { status: 204 });
const day = new Date().toISOString().slice(0, 10);
try {
await env.DB.prepare(
`CREATE TABLE IF NOT EXISTS link_clicks (
  product_id TEXT NOT NULL,
  link_type TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, link_type, day)
)`
).run();
await env.DB.prepare(
`INSERT INTO link_clicks (product_id, link_type, day, count) VALUES (?, ?, ?, 1)
 ON CONFLICT (product_id, link_type, day) DO UPDATE SET count = count + 1`
).bind(productId, linkType, day).run();
} catch (_) {}
return new Response(null, { status: 204 });
}

export default {
async fetch(request, env) {
const url = new URL(request.url);
if (url.pathname === "/api/click") {
if (request.method!== "POST") {
return Response.json({ error: "method not allowed"}, { status: 405});
}
return handleClick(request, env);
}
if (url.pathname === "/api/chat") {
if (request.method!== "POST") {
return Response.json({ error: "method not allowed"}, { status: 405});
}
return handleChat(request, env);
}
return env.ASSETS.fetch(request);
},
};
