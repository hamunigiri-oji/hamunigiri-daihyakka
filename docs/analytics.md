# アクセス解析・クリック計測（2026-12-14導入）

## Cloudflare Web Analytics
- 全ページ（index / privacy / terms / 個別ページ36件）に計測タグを設置。
- Cookie不使用。閲覧数・参照元・デバイス等の統計はCloudflareダッシュボード
  「Analytics → Web Analytics」で確認する。
- カスタムイベント機能はないため、リンククリックは下記の自前集計で数える。

## 購入導線クリック集計（Worker + D1）
- 対象：`data-product-id` / `data-link-type`（rakuten / blog / rakuten-thumb）付きリンク。
- `clicks.js` がクリック時に `/api/click` へ商品IDとリンク種別のみ送信し、
  WorkerがD1テーブル `link_clicks` に日別集計する。個人情報は保存しない。
- GitHub Pages版では送信先が無く集計されない（遷移には影響しない）。

### 集計の見方（要wranglerログイン）
```sh
npx wrangler d1 execute hamunigiri-db --remote \
  --command "SELECT product_id, link_type, SUM(count) AS clicks FROM link_clicks GROUP BY product_id, link_type ORDER BY clicks DESC"
```
