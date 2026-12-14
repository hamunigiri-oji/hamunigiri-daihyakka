// 購入導線リンク（楽天・ブログ）のクリック回数を日別集計する軽量計測。
// 送信するのは商品IDとリンク種別のみ。個人情報は収集しない。
// Cloudflare Web Analyticsにはカスタムイベント機能がないため、
// 自サイトのWorker（/api/click）＋D1で集計する。GitHub Pages版では
// 送信先が無いため何も起きない（失敗しても遷移には影響しない）。
(function () {
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-product-id][data-link-type]") : null;
    if (!a) return;
    var payload = JSON.stringify({
      productId: a.getAttribute("data-product-id"),
      linkType: a.getAttribute("data-link-type"),
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/click", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/click", { method: "POST", body: payload, keepalive: true, headers: { "content-type": "application/json" } }).catch(function () {});
      }
    } catch (_) {}
  }, true);
})();
