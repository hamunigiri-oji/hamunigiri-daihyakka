// Pages Functions: POST /api/chat
// Workers AIで、商品データベースにある情報だけを根拠に回答する。
// D1（binding: DB）から商品・ニュースを引く。D1未接続時は静的JSONにフォールバック。
// Workers AI未接続時は 503 を返し、フロントがルールベース回答にフォールバックする。

const MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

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
- トリミング・お手入れの質問には、次の確認済み情報で答えてください（2026-12-14確認）：トリミングは必須ではなくカットは自己責任。道具はやわらかい歯ブラシと小さな糸切りバサミ。手順は1.歯ブラシで目元の毛を横に流す 2.目を隠す毛先だけ少しずつ切る 3.正面から確認して仕上げ。注意点は目の糸・縫い目を切らない、切った毛は伸びない、一度にたくさん切らない、ブラッシングだけで目が見えれば切らずにOK。通常マスコットは洗濯不可。スタイル例（公式名ではないアレンジ案）：くりくりおめめ、ぷっくり口元、まんまるほっぺ、ちょこんと前髪、モヒカン風、片目ちら見せ、ふわふわ無造作。汚れたときは水に浸けず固く絞った布で叩いて移し取り陰干し、外出はポーチで汚れ防止、チャームは手洗い表示でも洗濯機・乾燥機不可。詳しくはサイトの「お手入れ・トリミング」項目へ案内してください。
- ガイド情報（2026-12-14確認）：誕生日はおもち10/10、きなこ7/5、みたらし3/4、ごまきち11/5、おこめ8/18、こむぎ9/23、おそば10/8、くろまめ9/6。限定・フレンズの誕生日は未確認。公式人気ランキングはなく、ヴィレヴァンお気に入り登録数（2026-11-19時点、きなこ578人・おもち383人・みたらし244人）は目安で販売数ではない。通常マスコットの色は16色、フレンズはひつじ3種・鳥9種。公式通販送料は5,500円以上無料、以下は沖縄以外770円・沖縄2,530円。通常マスコット1点の総額目安は2,530円。フリマ出品例（2026-12-01確認、通常色2,700〜3,550円、限定色13,980〜14,000円）は成約価格ではない。正規品は公式通販と、Amazonで販売元・出荷元両方がAmazon.co.jpの商品がメーカーFAQで案内され、他店購入でもりぶはあとのタグ確認が案内されている。タグ・品番だけでは真正性を保証せず、初期ロットの見分け方は未確認。ぬい服は公式旧3セット（1,320〜1,980円）が通常マスコット専用、新Tシャツ1,100円・パーカー1,320円は通常／ポージング／鳥フレンズ対応と案内、チャーム適合は未確認。セリアのエプロン（首まわり約9.5cm・腰まわり約12.5cm）は着用事例があるが合わない服もある。タイプ比較：マスコット1,760円・チェーンなし・洗濯不可、チャーム1,320円・チェーンあり・手洗い、ポージング3,080円・骨パーツ入り、フレンズ各1,980円。持ち運びは本体寸法より内寸に余裕のあるケースを選び、外寸90×60×130mm級ポーチは1匹向け実例だが内寸は商品ごとに未確認。詳しくはサイトの各ガイド項目へ案内してください。
- 上記ガイド情報はこのサイトのデータベースの一部です。誕生日・人気・正規品・相場・ぬい服適合・タイプ比較・持ち運び収納の質問には、ガイド情報を使って必ず答えてください。「不明です」と答えないでください。購入先の回答では、終了・完売・受付終了の商品名を一切出さないでください。`;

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
const [pr, nr] = await Promise.allSettled([
fetch(origin + "/data/products.json").then((r) => r.json()),
fetch(origin + "/data/news.json").then((r) => r.json()),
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

export async function onRequestPost({ request, env}) {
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
max_tokens: 1024,
});
const answer = String(result.response || "").trim();
if (!answer) throw new Error("empty response");
return Response.json({ answer, source: from});
} catch (e) {
return Response.json({ error: "AI request failed"}, { status: 502});
}
}
