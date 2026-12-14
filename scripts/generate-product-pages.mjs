// 商品個別ページ（products/<id>.html）と sitemap.xml を data/products.json から生成する。
// 使い方: node scripts/generate-product-pages.mjs
// データを更新したら再実行して、生成物ごとコミットする。
import { readFileSync, writeFileSync, mkdirSync} from "node:fs";
import { dirname, join} from "node:path";
import { fileURLToPath} from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://hamunigiri-daihyakka.taku19880210.workers.dev";
const BLOG_URL = "https://meropoke-oji.hatenablog.com/entry/2026/12/14/091250";
const VERSION = "20261214j";
const ILLUST_NOTE = "代替イラスト（実物写真ではありません）。色や形はイメージです。";
const RAKUTEN_THUMB_NOTE = "[PR] このサムネイルは楽天アフィリエイト（もしも経由）の購入導線用であり、個別商品のメイン画像ではありません。";

const products = JSON.parse(readFileSync(join(root, "data/products.json"), "utf8"));
const byId = new Map(products.map((p) => [p.id, p]));

const esc = (v) => String(v?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const yen = (n) => (n == null? "価格未確認": n.toLocaleString("ja-JP") + "円");

function buyBlock(p) {
const parts = [];
if (p.affiliateUrl) {
parts.push(`<p class="buy-row"><a class="buy-btn" href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener sponsored">[PR] 楽天市場で価格・在庫を見る</a></p>
<p class="meta">広告リンクです。価格・在庫はリンク先で確認してください。</p>`);
}
parts.push(`<p>[PR] 購入先の探し方は<a href="${BLOG_URL}" target="_blank" rel="noopener sponsored">ガイド記事</a>にまとめています。</p>`);
return parts.join("\n ");
}

function page(p) {
const url = `${SITE}/products/${p.id}.html`;
const priceText = p.price == null? "価格未確認": `定価${yen(p.price)}`;
const title = `${p.name}｜${priceText}・販売状況・買える場所｜はむにぎり大百科`;
const desc = `${p.name}（${p.categoryLabel}）の${priceText}、サイズ、販売状況、発売・出荷予定、出典と確認日をまとめた非公式ファンサイトの商品ページ。${p.description}`;
const ogImage = p.illustration? `${SITE}/${p.illustration}`: `${SITE}/images/og-image.png`;
const related = (p.related || []).map((r) => byId.get(r)).filter(Boolean);
const jsonLd = {
"@context": "https://schema.org",
"@type": "Product",
name: p.name,
description: p.description,
category: p.categoryLabel,
image: ogImage,
url,
...(p.price!= null
? { offers: { "@type": "Offer", priceCurrency: "JPY", price: p.price, url: p.affiliateUrl || url}}
: {}),
};
return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f4ecdf">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(p.name)}｜はむにぎり大百科">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="../images/favicon-192.png">
<link rel="apple-touch-icon" href="../images/apple-touch-icon.png">
<script type="application/ld+json">
${JSON.stringify(jsonLd)}
</script>
<link rel="stylesheet" href="../styles.css?v=${VERSION}">
</head>
<body>
<header class="site-header">
<a class="brand" href="../" aria-label="はむにぎり大百科 トップ">
<span class="brand-mark" aria-hidden="true">🍙</span>
<span><b>はむにぎり大百科</b><small>THE HAMUNIGIRI GUIDE</small></span>
</a>
<nav aria-label="メインメニュー">
<a href="../#database">図鑑</a><a href="../#news">発売・ニュース</a><a href="../#fashion">ぬい服</a><a href="../#shop">ショップ</a><a href="../#ai">AIに聞く</a><a href="../#about">このサイトについて</a>
</nav>
</header>

<main class="product-page">
<p class="breadcrumb"><a href="../">トップ</a> ＞ <a href="../#database">図鑑</a> ＞ ${esc(p.name)}</p>
<span class="tag">${esc(p.categoryLabel)}</span>
<h1>${esc(p.name)}</h1>
<div class="detail-art" style="background:linear-gradient(135deg,${esc(p.color || "#f3eadc")},#e2e8dc)"><span class="art-fallback" aria-hidden="true">${esc(p.symbol || "♡")}</span>${p.illustration? `<img class="detail-img" src="../${esc(p.illustration)}" alt="${esc(p.name)}の代替イラスト" onerror="this.nextElementSibling.remove();this.remove()"><span class="illust-badge">代替イラスト・実物写真ではありません</span>`: ""}</div>
${p.illustration? `<p class="meta">メイン画像：${ILLUST_NOTE}</p>`: ""}
<p>${esc(p.description)}</p>
<p class="price-status"><span class="price">${yen(p.price)}</span>${p.price!= null? "（メーカー表示価格・税込）": ""}<br>販売状況：${esc(p.status)}</p>
${buyBlock(p)}
${p.image? `<p class="meta">${RAKUTEN_THUMB_NOTE}<br><a href="${esc(p.affiliateUrl || p.image)}" target="_blank" rel="noopener sponsored"><img class="affiliate-thumb" src="${esc(p.image)}" alt="${esc(p.name)}の楽天販売ページ（購入導線用サムネイル）" loading="lazy" onerror="this.closest('p').remove()"></a> ${esc(p.imageNote || "画像は楽天市場の販売ページのものです。")}</p>`: ""}
<table class="detail-table">
<tr><th>正式な商品名</th><td>${esc(p.officialName || "未確認")}</td></tr>
<tr><th>シリーズ</th><td>${esc(p.series || "未確認")}</td></tr>
<tr><th>価格</th><td>${yen(p.price)}${p.price!= null? "（メーカー表示価格・税込）": ""}</td></tr>
<tr><th>販売元</th><td>${esc(p.seller || "未確認")}</td></tr>
<tr><th>サイズ</th><td>${esc(p.size)}</td></tr>
<tr><th>販売状況</th><td>${esc(p.status)}</td></tr>
<tr><th>発売・出荷</th><td>${esc(p.release)}</td></tr>
<tr><th>出典</th><td>${esc(p.source)}</td></tr>
<tr><th>確認日</th><td>${esc(p.checkedAt)}</td></tr>
<tr><th>カラー</th><td>${esc(p.character || "未確認")}</td></tr>
<tr><th>メイン画像</th><td>${esc(p.imageInfo?.kind || "代替イラスト（AI生成・実物写真ではありません）")}</td></tr>
<tr><th>公式画像の出典</th><td>${p.imageInfo?.officialSourceUrl? `<a href="${esc(p.imageInfo.officialSourceUrl)}" target="_blank" rel="noopener">公式ページで見る →</a>`: "公式画像は未発見"}</td></tr>
<tr><th>画像の権利者</th><td>${esc(p.imageInfo?.rightsHolder || "未確認")}</td></tr>
<tr><th>公式画像の利用許可</th><td>${esc(p.imageInfo?.permissionStatus || "未確認")}（確認日：${esc(p.imageInfo?.checkedAt || p.checkedAt)}）</td></tr>
</table>
${p.url? `<p><a href="${esc(p.url)}" target="_blank" rel="noopener">公式商品ページを見る →</a></p>`: ""}
${related.length? `<h2>関連商品</h2><div class="related">${related.map((r) => `<a href="${esc(r.id)}.html">${esc(r.name)}</a>`).join("")}</div>`: ""}
<div class="share-row">
<span>共有：</span>
<a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(p.name + "｜はむにぎり大百科")}&amp;url=${encodeURIComponent(url)}" target="_blank" rel="noopener">Xで共有</a>
<a href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LINEで共有</a>
</div>
<p class="meta">はむにぎり大百科は非公式のファンサイトです。メーカー・販売元とは関係ありません。価格・在庫・販売状況は変更される場合があるため、購入前に販売元・販売店の最新表示を確認してください。</p>
</main>

<footer><b>はむにぎり大百科</b><span>Unofficial fan site · 情報確認日 ${esc(p.checkedAt)}</span></footer>
</body>
</html>
`;
}

mkdirSync(join(root, "products"), { recursive: true});
for (const p of products) {
writeFileSync(join(root, "products", `${p.id}.html`), page(p));
}

const lastmod = products.reduce((m, p) => (p.checkedAt > m? p.checkedAt: m), "2026-12-14");
const urls = [
`${SITE}/`,
...products.map((p) => `${SITE}/products/${p.id}.html`),
`${SITE}/privacy.html`,
`${SITE}/terms.html`,
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => ` <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}
</urlset>
`;
writeFileSync(join(root, "sitemap.xml"), sitemap);
console.log(`generated ${products.length} product pages + sitemap (${urls.length} urls)`);
