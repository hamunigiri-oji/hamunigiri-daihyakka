#!/usr/bin/env node
// data/products.json から商品個別ページ（products/<id>.html）と sitemap.xml を生成する。
// 使い方: node scripts/generate-product-pages.mjs
// 正規URLは Cloudflare 版・拡張子なし（ファイル名は <id>.html のまま）。ページ内の参照は相対パスなので GitHub Pages でも表示できる。
import { mkdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath} from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://hamunigiri-daihyakka.taku19880210.workers.dev";
const BLOG_URL = "https://meropoke-oji.hatenablog.com/entry/2026/12/14/091250";
const ILLUST_NOTE = "代替イラスト（実物写真ではありません）。色や形はイメージです。";
const RAKUTEN_THUMB_NOTE =
"[PR] このサムネイルは楽天アフィリエイト（もしも経由）の購入導線用であり、個別商品のメイン画像ではありません。";

const products = JSON.parse(await readFile(path.join(root, "data/products.json"), "utf8"));
if (!Array.isArray(products) || products.length === 0) throw new Error("products.json is empty");
const byId = new Map(products.map((p) => [p.id, p]));

const esc = (v) =>
String(v?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const yen = (n) => (n == null? "価格未確認": `${Number(n).toLocaleString("ja-JP")}円`);
const val = (v) => (v == null || v === ""? "未確認": v);
const canonical = (p) => `${SITE}/products/${p.id}`;


// 第3段階：購入導線。ブログ記事内の実在アンカーのみ使用（2026-12-14確認）
const BLOG_GUIDES = {
mascot: { anchor: "#種類とメーカー表示価格", label: "[PR] 種類とメーカー表示価格の比較はガイド記事へ" },
charm: { anchor: "#種類とメーカー表示価格", label: "[PR] 種類とメーカー表示価格の比較はガイド記事へ" },
posing: { anchor: "#種類とメーカー表示価格", label: "[PR] 種類とメーカー表示価格の比較はガイド記事へ" },
friends: { anchor: "#買える場所と発売予定", label: "[PR] 買える場所と発売予定はガイド記事へ" },
limited: { anchor: "#買える場所と発売予定", label: "[PR] 買える場所と発売予定はガイド記事へ" },
wear: { anchor: "#お手入れとトリミング", label: "[PR] お手入れとトリミングはガイド記事へ" },
goods: { anchor: "", label: "[PR] 購入先の探し方はガイド記事へ" },
};
function purchaseBox(p) {
const g = BLOG_GUIDES[p.category] || { anchor: "", label: "[PR] 購入先の探し方はガイド記事へ" };
return `<div class="purchase-box">
<p class="purchase-summary">価格：<b>${yen(p.price)}</b>${p.price != null ? "（メーカー表示価格・税込）" : ""}<br>販売状況：${esc(val(p.status))}（確認日：${esc(val(p.checkedAt))}）</p>
${p.affiliateUrl ? `<a class="buy-button" href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="rakuten">[PR] 楽天市場で価格・在庫を見る</a>
<p class="purchase-note">広告リンクです。実際の価格・在庫はリンク先で確認してください。</p>` : ""}
<a class="blog-button" href="${BLOG_URL}${encodeURI(g.anchor)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="blog">${esc(g.label)}</a>
${p.image ? `<p class="purchase-thumb">${RAKUTEN_THUMB_NOTE}<br><a href="${esc(p.affiliateUrl || p.image)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="rakuten-thumb"><img class="affiliate-thumb" src="${esc(p.image)}" alt="${esc(p.name)}の楽天販売ページ（購入導線用サムネイル）" loading="lazy" onerror="this.closest('p').remove()"></a> ${esc(p.imageNote || "画像は楽天市場の販売ページのものです。")}</p>` : ""}
</div>`;
}

function metaDescription(p) {
const text = `${p.name}の定価・サイズ・販売状況まとめ。価格は${yen(p.price)}、サイズは${val(p.size)}、販売状況は${val(p.status)}（${p.checkedAt}確認）。出典付きの非公式ファンサイト「はむにぎり大百科」。`;
return text.length > 160? `${text.slice(0, 157)}…`: text;
}

function jsonLd(p) {
const product = {
"@context": "https://schema.org",
"@type": "Product",
name: p.name,
description: p.description,
category: p.categoryLabel,
image: `${SITE}/${p.illustration}`,
url: canonical(p),
};
if (p.series &&!String(p.series).includes("未確認")) product.brand = { "@type": "Brand", name: p.series};
if (p.price!= null) {
product.offers = {
"@type": "Offer",
priceCurrency: "JPY",
price: p.price,
url: canonical(p),
};
}
const breadcrumb = {
"@context": "https://schema.org",
"@type": "BreadcrumbList",
itemListElement: [
{ "@type": "ListItem", position: 1, name: "はむにぎり大百科", item: `${SITE}/`},
{ "@type": "ListItem", position: 2, name: "図鑑", item: `${SITE}/#database`},
{ "@type": "ListItem", position: 3, name: p.name, item: canonical(p)},
],
};
// </script> が混入しないよう < をエスケープする
return [product, breadcrumb]
.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`)
.join("\n");
}

function rows(p) {
const info = p.imageInfo || {};
const items = [
["正式な商品名", val(p.officialName)],
["シリーズ", val(p.series)],
["カテゴリ", val(p.categoryLabel)],
["カラー・キャラクター", val(p.character)],
["価格", p.price == null? "価格未確認": `${yen(p.price)}（メーカー表示価格・税込）`],
["サイズ", val(p.size)],
["販売元", val(p.seller)],
["販売状況", val(p.status)],
["発売・出荷", val(p.release)],
["出典", val(p.source)],
["確認日", val(p.checkedAt)],
["メイン画像", val(info.kind || "代替イラスト（AI生成・実物写真ではありません）")],
["画像の権利者", val(info.rightsHolder)],
["公式画像の利用許可", `${val(info.permissionStatus)}（確認日：${val(info.checkedAt || p.checkedAt)}）`],
];
return items.map(([k, v]) => ` <tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("\n");
}

function page(p) {
const url = canonical(p);
const title = `${p.name}｜定価・サイズ・販売状況`;
const desc = metaDescription(p);
const related = (p.related || []).map((id) => byId.get(id)).filter(Boolean);
const shareText = `${p.name}｜はむにぎり大百科`;
const officialSource = p.imageInfo?.officialSourceUrl;
return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f4ecdf">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(`${SITE}/${p.illustration}`)}">
<meta property="og:image:alt" content="${esc(`${p.name}の代替イラスト（実物写真ではありません）`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="../images/favicon-192.png">
<link rel="apple-touch-icon" href="../images/apple-touch-icon.png">
${jsonLd(p)}
<link rel="stylesheet" href="../styles.css?v=20261214s">
</head>
<body>
<header class="site-header">
<a class="brand" href="../" aria-label="はむにぎり大百科 トップ">
<span class="brand-mark" aria-hidden="true">🍙</span>
<span><b>はむにぎり大百科</b><small>THE HAMUNIGIRI GUIDE</small></span>
</a>
<nav aria-label="メインメニュー">
<a href="../#ai">AIに聞く</a><a href="../#database">図鑑</a><a href="../guides/calendar">販売カレンダー</a><a href="../guides/faq">FAQ</a><a href="../guides/price">定価・相場</a><a href="../guides/characters">キャラクター</a><a href="../guides/clothes">ぬい服</a><a href="../guides/trimming">トリミング</a><a href="../guides/authentic">正規品</a><a href="../guides/shop">ショップ</a><a href="../#about">このサイトについて</a>
</nav>
</header>

<main>
<section class="section product-page">
<p class="breadcrumb"><a href="../">トップ</a> ／ <a href="../#database">図鑑</a> ／ ${esc(p.name)}</p>
<div class="detail-art" style="background:linear-gradient(135deg,${esc(p.color || "#f3eadc")},#e2e8dc)"><span class="art-fallback" aria-hidden="true">${esc(p.symbol || "♡")}</span><img class="detail-img" src="../${esc(p.illustration)}" alt="${esc(p.name)}の代替イラスト" onerror="this.nextElementSibling.remove();this.remove()"><span class="illust-badge">代替イラスト・実物写真ではありません</span></div>
<p class="meta">メイン画像：${ILLUST_NOTE}</p>
<span class="tag">${esc(p.categoryLabel)}</span>
<h1>${esc(p.name)}</h1>
<p>${esc(p.description)}</p>
${purchaseBox(p)}
<table class="detail-table">
${rows(p)}
</table>
${p.url? ` <p><a href="${esc(p.url)}" target="_blank" rel="noopener">公式商品ページを見る →</a></p>\n`: ""}${officialSource && officialSource!== p.url? ` <p><a href="${esc(officialSource)}" target="_blank" rel="noopener">公式画像の出典ページを見る →</a>（公式画像は利用許可の確認が取れるまで掲載していません）</p>\n`: ""}<div class="share-row">
<span>共有：</span>
<a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&amp;url=${encodeURIComponent(url)}" target="_blank" rel="noopener">Xで共有</a>
<a href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LINEで共有</a>
</div>
${related.length? ` <h2>関連商品</h2>
<div class="related">${related.map((r) => `<a href="${esc(r.id)}">${esc(r.name)}</a>`).join("")}</div>\n`: ""} <p><a href="../#database">← 図鑑に戻る</a></p>
</section>
</main>

<footer><b>はむにぎり大百科</b><span>Unofficial fan site · 情報確認日 ${esc(p.checkedAt)}</span></footer>
<nav class="bottom-nav" aria-label="スマホ用メニュー">
<a href="../#ai"><span aria-hidden="true">♡</span>AIに聞く</a>
<a href="../#database"><span aria-hidden="true">▤</span>図鑑</a>
<a href="../guides/calendar"><span aria-hidden="true">✿</span>販売予定</a>
<a href="../guides/trimming"><span aria-hidden="true">✂</span>トリミング</a>
</nav>
<script defer src="../clicks.js?v=20261214a"></script>
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "abbe1e7281034abcb618cbbd8b880d85"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`;
}

await mkdir(path.join(root, "products"), { recursive: true});
for (const p of products) {
await writeFile(path.join(root, "products", `${p.id}.html`), page(p), "utf8");
}

const lastmod = products.map((p) => p.checkedAt).sort().at(-1);
const urls = [
{ loc: `${SITE}/`, lastmod},
{ loc: `${SITE}/privacy`, lastmod},
{ loc: `${SITE}/terms`, lastmod},
...["calendar","faq","price","types","characters","clothes","trimming","authentic","carry","shop"].map((slug) => ({ loc: `${SITE}/guides/${slug}`, lastmod})),
...products.map((p) => ({ loc: canonical(p), lastmod: p.checkedAt})),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => ` <url><loc>${esc(u.loc)}</loc><lastmod>${esc(u.lastmod)}</lastmod></url>`).join("\n")}
</urlset>
`;
await writeFile(path.join(root, "sitemap.xml"), sitemap, "utf8");
console.log(`generated ${products.length} product pages and sitemap.xml (${urls.length} urls)`);
