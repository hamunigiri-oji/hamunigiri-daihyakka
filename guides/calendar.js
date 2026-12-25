// 販売カレンダー：data/news.json を読み、受付中／予定／終了の順に表示する。
(function(){
  var esc=function(v){return String(v??"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
  fetch("../data/news.json?v=20261225a",{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(function(news){
    var order={"受付中":0,"予定":1,"終了":2};
    var sorted=news.slice().sort(function(a,b){return ((order[a.status]??1)-(order[b.status]??1))||String(a.sort||a.date).localeCompare(String(b.sort||b.date));});
    document.getElementById("newsList").innerHTML=sorted.map(function(n){
      return '<article class="news-card calendar-card"><div class="calendar-head"><time>'+esc(n.date)+'</time><span class="status-badge status-'+esc(n.status||"予定")+'">'+esc(n.status||"予定")+'</span></div><h3>'+esc(n.title)+'</h3>'
      +'<p>'+esc(n.body)+'</p>'
      +'<p class="calendar-meta">'+(n.place?'販売先：'+esc(n.place)+'<br>':'')+'購入制限：'+esc(n.limit||"未確認")+'</p>'
      +'<p class="meta">出典：'+esc(n.source)+'／確認日：'+esc(n.checkedAt)+'</p>'
      +(n.url?'<a href="'+esc(n.url)+'" target="_blank" rel="noopener">公式ページを見る →</a>':'')+'</article>';
    }).join("");
  }).catch(function(){
    document.getElementById("newsList").innerHTML='<p class="empty-note">販売カレンダーの読み込みに失敗しました。通信環境を確認して再読み込みしてください。</p>';
  });
})();
