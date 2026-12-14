let products = [];
let news = [];
let currentFilter = "all";
const BLOG_URL = "https://meropoke-oji.hatenablog.com/entry/2026/12/14/091250";
const grid = document.getElementById("productGrid");
const empty = document.getElementById("emptyNote");
const count = document.getElementById("resultCount");
const searchInput = document.getElementById("searchInput");
const dbSearchInput = document.getElementById("dbSearchInput");
const clearSearchBtn = document.getElementById("clearSearch");
/* 検索ゆらぎ吸収：カタカナ→ひらがな・空白除去（例：オモチでも探せる） */
function fold(v){return String(v??"").toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s　]/g,"");}

function esc(v){return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function yen(n){return n == null ? "価格未確認" : n.toLocaleString("ja-JP") + "円";}

const DATA_VERSION="20261214r";
const ILLUST_NOTE="代替イラスト（実物写真ではありません）。色や形はイメージです。";
const RAKUTEN_THUMB_NOTE="[PR] このサムネイルは楽天アフィリエイト（もしも経由）の購入導線用であり、個別商品のメイン画像ではありません。";

/* 第3段階：購入導線。ブログ記事内の実在アンカーのみ使用（2026-12-14確認） */
const BLOG_GUIDES={
  mascot:{anchor:"#種類とメーカー表示価格",label:"[PR] 種類とメーカー表示価格の比較はガイド記事へ"},
  charm:{anchor:"#種類とメーカー表示価格",label:"[PR] 種類とメーカー表示価格の比較はガイド記事へ"},
  posing:{anchor:"#種類とメーカー表示価格",label:"[PR] 種類とメーカー表示価格の比較はガイド記事へ"},
  friends:{anchor:"#買える場所と発売予定",label:"[PR] 買える場所と発売予定はガイド記事へ"},
  limited:{anchor:"#買える場所と発売予定",label:"[PR] 買える場所と発売予定はガイド記事へ"},
  wear:{anchor:"#お手入れとトリミング",label:"[PR] お手入れとトリミングはガイド記事へ"},
  goods:{anchor:"",label:"[PR] 購入先の探し方はガイド記事へ"}
};
function blogGuide(p){return BLOG_GUIDES[p.category]||{anchor:"",label:"[PR] 購入先の探し方はガイド記事へ"};}
function purchaseBox(p){
  const g=blogGuide(p);
  return `<div class="purchase-box">
    <p class="purchase-summary">価格：<b>${yen(p.price)}</b>${p.price!=null?"（メーカー表示価格・税込）":""}<br>販売状況：${esc(p.status)}（確認日：${esc(p.checkedAt)}）</p>
    ${p.affiliateUrl?`<a class="buy-button" href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="rakuten">[PR] 楽天市場で価格・在庫を見る</a>
    <p class="purchase-note">広告リンクです。実際の価格・在庫はリンク先で確認してください。</p>`:""}
    <a class="blog-button" href="${BLOG_URL}${encodeURI(g.anchor)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="blog">${esc(g.label)}</a>
    ${p.image?`<p class="purchase-thumb">${RAKUTEN_THUMB_NOTE}<br><a href="${esc(p.affiliateUrl||p.image)}" target="_blank" rel="noopener sponsored" data-product-id="${esc(p.id)}" data-link-type="rakuten-thumb"><img class="affiliate-thumb" src="${esc(p.image)}" alt="${esc(p.name)}の楽天販売ページ（購入導線用サムネイル）" loading="lazy" onerror="this.closest('p').remove()"></a> ${esc(p.imageNote||"画像は楽天市場の販売ページのものです。")}</p>`:""}
  </div>`;
}
async function fetchJson(path){
  const res=await fetch(path+"?v="+DATA_VERSION,{cache:"no-cache"});
  if(!res.ok) throw new Error(path+" "+res.status);
  return res.json();
}
let chatReady=false;
async function load(){
  const err=document.getElementById("loadError");
  err.hidden=true;
  count.textContent="読み込み中…";
  // 商品とニュースは分離して読む（片方の失敗で図鑑を巻き込まない）
  const [pr,nr]=await Promise.allSettled([fetchJson("data/products.json"),fetchJson("data/news.json")]);
  const loadFailed=!(pr.status==="fulfilled"&&Array.isArray(pr.value));
  if(!loadFailed){products=pr.value;err.hidden=true;}
  else{products=[];err.hidden=false;}
  news=(nr.status==="fulfilled"&&Array.isArray(nr.value))?nr.value:[];
  render(loadFailed); renderNews(); renderFilterCounts();
  if(!chatReady){initChat();chatReady=true;}
  openFromHash();
}
document.getElementById("retryLoad").addEventListener("click",load);
function render(loadFailed=false){
  const q=fold(searchInput.value||"");
  const filtered=products.filter(p=>{
    const okCat=currentFilter==="all"||p.category===currentFilter;
    const hay=fold([p.name,p.officialName,p.series,p.character,p.description,p.categoryLabel,p.status].join(" "));
    return okCat && (!q || hay.includes(q));
  });
  if(clearSearchBtn) clearSearchBtn.hidden=!(q||currentFilter!=="all");
  count.textContent=loadFailed?"読み込み失敗":filtered.length+"件";
  grid.innerHTML=filtered.map(p=>`
    <article class="product-card">
    <button class="product-card-main" data-id="${esc(p.id)}" aria-label="${esc(p.name)}の詳細">
      <span class="product-art" style="background:linear-gradient(135deg,${esc(p.color||"#f3eadc")},#e2e8dc)"><span class="art-fallback" aria-hidden="true">${esc(p.symbol||"♡")}</span>${p.illustration?`<img class="product-img" src="${esc(p.illustration)}" alt="${esc(p.name)}の代替イラスト" loading="lazy" onerror="this.nextElementSibling.remove();this.remove()"><span class="illust-badge">代替イラスト・実物写真ではありません</span>`:""}<span class="color-chip" style="background:${esc(p.color||"#fff")}" title="カラー：${esc(p.character||"未確認")}" aria-hidden="true"></span></span>
      <span class="product-info" style="display:block">
        <span class="tag">${esc(p.categoryLabel)}</span> <span class="tag tag-color"><span class="tag-dot" style="background:${esc(p.color||"#fff")}"></span>${esc(p.character||"カラー未確認")}</span>
        <h3>${esc(p.name)}</h3>
        <p class="card-desc">${esc(p.description)}</p>
        <span class="card-foot"><span class="price">${yen(p.price)}</span><span class="meta">${esc(p.size)}</span></span>
        <span class="card-status">${esc(p.status)}</span>
      </span>
    </button>
    <a class="product-page-link" href="products/${esc(p.id)}">個別ページを見る →</a>
    </article>`).join("");
  empty.hidden=loadFailed||filtered.length>0;
  grid.querySelectorAll(".product-card-main").forEach(c=>c.addEventListener("click",()=>{location.hash="product/"+c.dataset.id;}));
}
function renderNews(){
  const order={"受付中":0,"予定":1,"終了":2};
  const sorted=[...news].sort((a,b)=>((order[a.status]??1)-(order[b.status]??1))||String(a.sort||a.date).localeCompare(String(b.sort||b.date)));
  document.getElementById("newsList").innerHTML=sorted.map(n=>`
    <article class="news-card calendar-card"><div class="calendar-head"><time>${esc(n.date)}</time><span class="status-badge status-${esc(n.status||"予定")}">${esc(n.status||"予定")}</span></div><h3>${esc(n.title)}</h3>
    <p>${esc(n.body)}</p>
    <p class="calendar-meta">${n.place?`販売先：${esc(n.place)}<br>`:""}購入制限：${esc(n.limit||"未確認")}</p>
    <p class="meta">出典：${esc(n.source)}／確認日：${esc(n.checkedAt)}</p>
    ${n.url?`<a href="${esc(n.url)}" target="_blank" rel="noopener">公式ページを見る →</a>`:""}</article>`).join("");
}
function setFilter(f){
  currentFilter=f;
  document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===f));
  render();
}
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>setFilter(b.dataset.filter)));
function renderFilterCounts(){
  document.querySelectorAll(".filter").forEach(b=>{
    const f=b.dataset.filter;
    const n=f==="all"?products.length:products.filter(p=>p.category===f).length;
    const label=b.dataset.label||b.textContent.trim(); b.dataset.label=label;
    b.innerHTML=esc(label)+'<span class="filter-count">'+n+"</span>";
  });
}
if(dbSearchInput){
  dbSearchInput.addEventListener("input",()=>{searchInput.value=dbSearchInput.value;render();});
  searchInput.addEventListener("input",()=>{dbSearchInput.value=searchInput.value;});
}
if(clearSearchBtn) clearSearchBtn.addEventListener("click",()=>{
  searchInput.value=""; if(dbSearchInput)dbSearchInput.value=""; setFilter("all");
});
document.getElementById("wearFilterBtn").addEventListener("click",()=>{setFilter("wear");document.getElementById("database").scrollIntoView({behavior:"smooth"});});
document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();render();document.getElementById("database").scrollIntoView({behavior:"smooth"});});
searchInput.addEventListener("input",render);

/* 詳細モーダル（ハッシュルーティング） */
const backdrop=document.getElementById("modalBackdrop");
function openDetail(id){
  const p=products.find(x=>x.id===id); if(!p) return;
  const related=(p.related||[]).map(r=>products.find(x=>x.id===r)).filter(Boolean);
  document.getElementById("modalBody").innerHTML=`
    <div class="detail-art" style="background:linear-gradient(135deg,${esc(p.color||"#f3eadc")},#e2e8dc)"><span class="art-fallback" aria-hidden="true">${esc(p.symbol||"♡")}</span>${p.illustration?`<img class="detail-img" src="${esc(p.illustration)}" alt="${esc(p.name)}の代替イラスト" onerror="this.nextElementSibling.remove();this.remove()"><span class="illust-badge">代替イラスト・実物写真ではありません</span>`:""}</div>
    ${p.illustration?`<p class="meta">メイン画像：${ILLUST_NOTE}</p>`:""}
    <span class="tag">${esc(p.categoryLabel)}</span>
    <h2 id="modalTitle">${esc(p.name)}</h2>
    <p>${esc(p.description)}</p>
    ${purchaseBox(p)}
    <table class="detail-table">
      <tr><th>正式な商品名</th><td>${esc(p.officialName||"未確認")}</td></tr>
      <tr><th>シリーズ</th><td>${esc(p.series||"未確認")}</td></tr>
      <tr><th>価格</th><td>${yen(p.price)}${p.price!=null?"（メーカー表示価格・税込）":""}</td></tr>
      <tr><th>販売元</th><td>${esc(p.seller||"未確認")}</td></tr>
      <tr><th>サイズ</th><td>${esc(p.size)}</td></tr>
      <tr><th>販売状況</th><td>${esc(p.status)}</td></tr>
      <tr><th>発売・出荷</th><td>${esc(p.release)}</td></tr>
      <tr><th>出典</th><td>${esc(p.source)}</td></tr>
      <tr><th>確認日</th><td>${esc(p.checkedAt)}</td></tr>
      <tr><th>カラー</th><td>${esc(p.character||"未確認")}</td></tr>
      <tr><th>メイン画像</th><td>${esc(p.imageInfo?.kind||"代替イラスト（AI生成・実物写真ではありません）")}</td></tr>
      <tr><th>公式画像の出典</th><td>${p.imageInfo?.officialSourceUrl?`<a href="${esc(p.imageInfo.officialSourceUrl)}" target="_blank" rel="noopener">公式ページで見る →</a>`:"公式画像は未発見"}</td></tr>
      <tr><th>画像の権利者</th><td>${esc(p.imageInfo?.rightsHolder||"未確認")}</td></tr>
      <tr><th>公式画像の利用許可</th><td>${esc(p.imageInfo?.permissionStatus||"未確認")}（確認日：${esc(p.imageInfo?.checkedAt||p.checkedAt)}）</td></tr>
    </table>
    ${p.url?`<p><a href="${esc(p.url)}" target="_blank" rel="noopener">公式商品ページを見る →</a></p>`:""}
    <p><a href="products/${esc(p.id)}">この商品の個別ページを見る →</a></p>
    ${related.length?`<h3>関連商品</h3><div class="related">${related.map(r=>`<button data-rel="${esc(r.id)}">${esc(r.name)}</button>`).join("")}</div>`:""}`;
  backdrop.hidden=false; document.body.style.overflow="hidden";
  document.querySelectorAll("[data-rel]").forEach(b=>b.addEventListener("click",()=>{location.hash="product/"+b.dataset.rel;}));
}
function closeDetail(){backdrop.hidden=true;document.body.style.overflow="";if(location.hash.startsWith("#product/"))history.pushState(null,"","#database");}
document.getElementById("modalClose").addEventListener("click",closeDetail);
backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeDetail();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!backdrop.hidden)closeDetail();});
function openFromHash(){
  const m=location.hash.match(/^#product\/(.+)$/);
  if(m) openDetail(decodeURIComponent(m[1])); else if(!backdrop.hidden) closeDetail();
}
window.addEventListener("hashchange",openFromHash);

/* 共有 */
const pageUrl="https://hamunigiri-daihyakka.taku19880210.workers.dev/";
document.getElementById("shareX").href="https://twitter.com/intent/tweet?text="+encodeURIComponent("はむにぎり大百科｜種類・定価・買える場所まとめ")+"&url="+encodeURIComponent(pageUrl);
document.getElementById("shareLine").href="https://social-plugins.line.me/lineit/share?url="+encodeURIComponent(pageUrl);
document.getElementById("copyLink").addEventListener("click",async e=>{
  try{await navigator.clipboard.writeText(pageUrl);e.target.textContent="コピーしました";}catch(_){e.target.textContent=pageUrl;}
});

/* はむにぎりAI：データベース内情報のみで回答 */
const chatLog=document.getElementById("chatLog");
function addMsg(text,who){
  const d=document.createElement("div");d.className="msg "+who;
  d.innerHTML=esc(text).replace(/(https?:\/\/[^\s]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>');
  chatLog.appendChild(d);chatLog.scrollTop=chatLog.scrollHeight;
}
function answer(qRaw){
  const q=qRaw.toLowerCase();
  const has=(...ws)=>ws.some(w=>q.includes(w));
  const byCat=c=>products.filter(p=>p.category===c);
  const line=p=>`・${p.name}：${yen(p.price)}／${p.size}／${p.status}`;
  if(has("定価","価格","いくら","値段")){
    return "確認済みのメーカー表示価格です（2026-12-14確認）。\n・マスコット全8色：各1,760円\n・マスコットチャーム：1,320円\n・ポージング全8色：各3,080円\n・ひつじ／鳥フレンズ：各1,980円\n・限定カラー：ヴィレヴァン／HAPiNS各1,760円、イオン限定ひじき1,628円\n・顔はめマスコット550円、ヘアクリップ880円、ふわふわ巾着400円";
  }
  if(has("hapins","限定","ミルク","キャラメル")){
    return "HAPiNS限定カラー「ミルク」「キャラメル」は各1,760円、2026-12-24 17:00予約開始予定、各1点まで予定、2027年2月中旬出荷予定です。\nhttps://www.hapins-online.com/products/21639110268";
  }
  if(has("種類","何色","カラー","一覧")){
    return "種類のまとめです。\n・マスコット全8色：おもち・きなこ・みたらし・ごまきち・おこめ・こむぎ・おそば・くろまめ\n・限定カラー：ヴィレヴァン5色、イオン限定ひじき、HAPiNS限定2色\n・ポージング全8色、チャーム\n・フレンズ：ひつじ3種、鳥フレンズ\n・グッズ：顔はめマスコット、ヘアクリップ、ふわふわ巾着\n図鑑で検索できます。";
  }
  if(has("ひつじ","フレンズ","メイ","ロップ","サクラ")){
    return "ひつじフレンズはメイ・ロップ・サクラの3種、各1,980円で、2026-12-15以降販売予定です。店舗ごとの入荷日は未確認です。鳥フレンズは2026年12月下旬予定で、詳細は未確認です。";
  }
  if(has("ポージング")){
    return "ポージングはむにぎりについてです。\n・全8色、各3,080円\n・公式通販の12月予約は2026-12-14 10:00で受付終了\n・予約分は2026年12月下旬以降出荷予定\n・新規受付の再開日は未確認です";
  }
  if(has("文具女子博","イベント","マリモ")){
    return "文具女子博2026（2026-12-16〜20、パシフィコ横浜）のマリモクラフトブースで、はむにぎりマスコット＋チャームの特別販売があります。各日ごくわずかと案内されています。";
  }
  if(has("トリミング","毛","お手入れ","ブラシ","カット")){
    return "トリミングは必須ではなく、カットは自己責任です（2026-12-14確認）。\n・道具：やわらかい歯ブラシ、小さな糸切りバサミ\n・手順：1.歯ブラシで目元の毛を横に流す 2.目を隠す毛先だけ少しずつ切る 3.正面から確認して仕上げ\n・注意：目の糸・縫い目を切らない／切った毛は伸びない／一度にたくさん切らない\n・ブラッシングだけで目が見えれば切らずにOK\n・スタイル例：くりくりおめめ、ぷっくり口元、まんまるほっぺ、ちょこんと前髪、モヒカン風など\n・汚れたら：水に浸けず固く絞った布で叩いて移し取り陰干し。外出はポーチに入れると汚れ防止に\n詳しくはサイトの「お手入れ・トリミング」項目を見てください。";
  }
  if(has("服","着せ替え","ぬい服","サイズ")){
    return "ぬい服の適合はタイプで違います（2026-12-14確認）。\n・公式旧3セット（1,320〜1,980円）は通常マスコット専用\n・新作Tシャツ1,100円・パーカー1,320円は通常／ポージング／鳥フレンズ対応と案内\n・チャームへの適合は未確認\n・セリアのエプロン（首まわり約9.5cm・腰まわり約12.5cm）は着用できた事例がありますが、合わない服もあります\n・買う前に胴の最大周長と頭の最大周長を測り、服の開口部・内周と比べてください";
  }
  if(has("買える","どこ","購入","販売","在庫")){
    return "今後の予定を先にまとめます（在庫は販売元の最新表示を確認してください）。\n・12/15以降：ひつじフレンズ販売予定（各1,980円）\n・12/16〜20：文具女子博マリモクラフトブースで特別販売（各日ごくわずか）\n・12/24 17:00：HAPiNS限定カラー予約開始予定\n・12月：C-pla限定ふわふわ巾着発売予定\n・受付終了：ポージング12月予約、イオン限定ひじき予約\n[PR] 購入先の探し方はガイド記事へ\n"+BLOG_URL;
  }

  if(has("誕生日")){
    return "公式SNSで確認できる誕生日は8種です（2026-12-14確認）。\n・おもち 10月10日／きなこ 7月5日／みたらし 3月4日／ごまきち 11月5日\n・おこめ 8月18日／こむぎ 9月23日／おそば 10月8日／くろまめ 9月6日\n・限定カラーやフレンズの誕生日は未確認です";
  }
  if(has("人気","ランキング")){
    return "公式の人気ランキングは確認できていません。\n・目安として、ヴィレヴァン公式オンラインのお気に入り登録数（2026-11-19時点）ではきなこ578人、おもち383人、みたらし244人と紹介されています\n・販売数ではないため、人気の断定には使えません";
  }
  if(has("偽物","正規品","類似品","タグ","品番","初期ロット")){
    return "正規品の確認は、見た目だけでなく販売経路とタグで判断してください。\n・メーカーFAQでは、公式通販と、Amazonで販売元・出荷元の両方がAmazon.co.jpの商品が正規商品と案内されています\n・他店購入でも、りぶはあとのタグ確認が案内されています\n・タグや品番だけでは真正性を保証できません\n・初期ロットの見分け方は公式情報では未確認です\n詳しくはサイトの「正規品の見分け方」を見てください。";
  }
  if(has("相場","フリマ","メルカリ","高額","転売")){
    return "相場は出品価格と成約価格を分けて見てください（2026-12-14確認）。\n・通常マスコットの定価は1,760円、公式通販1点の送料込み目安は2,530円（沖縄以外）\n・2026-12-01確認のメルカリ出品例では通常色2,700〜3,550円、限定色13,980〜14,000円がありましたが、成約価格ではありません\n・買う前に販売元、送料、状態、タグを確認してください";
  }
  if(has("違い","比較","選び方","プレゼント","贈り物")){
    return "タイプの違いです。\n・マスコット：1,760円、W6×D5.5×H10cm、チェーンなし、洗濯不可。握る・飾る向き\n・チャーム：1,320円、W5.5×D4×H8cm、チェーンあり、手洗い。付けて持ち歩く向き\n・ポージング：3,080円、骨パーツ入りで姿勢を変えられる。撮影向き\n・フレンズ：各1,980円。ひつじ3種・鳥9種\nプレゼントなら、持ち歩く相手にはチャーム、写真好きにはポージングが候補です。";
  }
  if(has("持ち運び","収納","ポーチ","ケース","飾り方","飾る")){
    return "持ち運び・収納の目安です。\n・マスコット本体はW6×D5.5×H10cm。ケースは内寸で幅・奥行き・高さとも本体より余裕があるものを選んでください\n・外寸90×60×130mm級のボックスポーチは1匹向けの実例として紹介されていますが、内寸は商品ごとに未確認です\n・汚れ防止には透明ケースやポーチが便利です\n・洗濯不可のマスコットは、直接置く場所の汚れにも注意してください";
  }
  const hit=products.find(p=>q.includes(p.character.toLowerCase())||q.includes(p.name.toLowerCase()));
  if(hit) return line(hit)+`\n${hit.description}\n出典：${hit.source}／確認日：${hit.checkedAt}`;
  return "不明です。その情報はこのサイトのデータベースにありません。定価・種類・発売予定・買える場所・トリミング・ぬい服について聞いてみてください。";
}
function initChat(){
  const chips=["定価はいくら？","どこで買える？","誕生日は？","偽物の見分け方","トリミングのやり方","ぬい服のサイズは？"];
  const box=document.getElementById("aiChips");
  box.innerHTML=chips.map(c=>`<button class="chip" type="button">${esc(c)}</button>`).join("");
  box.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>ask(b.textContent)));
  addMsg("こんにちは。はむにぎりAIです。種類・定価・発売予定・買える場所・誕生日・正規品・トリミング・ぬい服について、データベースにある情報だけで答えます。","ai");
}
async function ask(text){
  const t=text.trim(); if(!t) return;
  addMsg(t,"user");
  // Cloudflare Pagesでは /api/chat（Workers AI）を優先。GitHub Pages等で失敗したらルールベースへ。
  try{
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),15000);
    const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:t}),signal:ctrl.signal});
    clearTimeout(timer);
    if(!res.ok) throw new Error("api "+res.status);
    const data=await res.json();
    if(!data.answer) throw new Error("no answer");
    addMsg(data.answer,"ai");
  }catch(_){
    addMsg(answer(t),"ai");
  }
}
document.getElementById("chatForm").addEventListener("submit",e=>{
  e.preventDefault();
  const input=document.getElementById("chatInput");
  ask(input.value); input.value="";
});
load();
