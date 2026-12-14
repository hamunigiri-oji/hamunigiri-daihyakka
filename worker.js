// Workersエントリ: /api/chat はWorkers AI、それ以外は静的アセット配信。
// ロジックは functions/api/chat.js（Pages Functions版）と同等。
// D1（binding: DB）未接続時は静的JSONをアセットから読む。

const MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

const SYSTEM_PROMPT = `あなたは非公式ファンサイト「はむにぎり大百科」のAIアシスタントです。
以下のルールを厳守してください。
- 回答の根拠は、与えられた「商品データ」と「ニュース」だけです。
- データにない情報は推測せず、「不明です。その情報はこのサイトのデータベースにありません。」と答えてください。
- 価格・発売日・販売状況はデータの表記どおりに答え、確認日を添えてください。
- 「未確認」と書かれている項目は未確認であると明記してください。
- 在庫があるとは断定しないでください。
- 日本語で、簡潔に答えてください。`;

async function loadData(env, request) {
if (env.DB) {
try {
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
// D1未作成・未投入なら静的JSONへ
}
}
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
from: "json",
};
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
const { products, news, from} = await loadData(env, request);
if (!products.length) {
return Response.json({ error: "product data unavailable"}, { status: 503});
}
try {
const result = await env.AI.run(MODEL, {
messages: [
{ role: "system", content: SYSTEM_PROMPT + "\n\n" + contextText(products, news)},
{ role: "user", content: question},
],
max_tokens: 512,
});
const answer = String(result.response || "").trim();
if (!answer) throw new Error("empty response");
return Response.json({ answer, source: from});
} catch (e) {
return Response.json({ error: "AI request failed"}, { status: 502});
}
}

export default {
async fetch(request, env) {
const url = new URL(request.url);
if (url.pathname === "/api/chat") {
if (request.method!== "POST") {
return Response.json({ error: "method not allowed"}, { status: 405});
}
return handleChat(request, env);
}
return env.ASSETS.fetch(request);
},
};
