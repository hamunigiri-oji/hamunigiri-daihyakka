# はむにぎり大百科

はむにぎりの種類・定価・買える場所・発売予定・ぬい服・トリミングをまとめた、非公式ファンサイトです。

公開URL：https://hamunigiri-oji.github.io/hamunigiri-daihyakka/

## 実装済み機能

- 図鑑：商品・キャラクター一覧（27件）、キーワード検索、カテゴリー絞り込み
- 商品詳細：カードをタップでモーダル表示（`#product/<id>` のハッシュルーティング）、関連商品
- 販売・購入情報／ニュース：出典・確認日付き（4件）
- ぬい服・着せ替え図鑑：適合未確認は「適合未確認」と明記
- ショップ・おすすめ：[PR] 購入導線は運営ブログのガイド記事へ
- はむにぎりAI：データベース内情報だけで答えるチャットUI（不明は不明と回答、おすすめ質問ボタン付き）
- SEO：title / description / OGP / JSON-LD / sitemap.xml / robots.txt
- SNS共有（X・LINE・リンクコピー）、お問い合わせは GitHub Issues
- プライバシーポリシー（privacy.html）・利用規約（terms.html）
- スマートフォン最優先のレスポンシブデザイン（クリーム・ベージュ・ブラウン基調）

## データの正確性

- 架空の商品・価格・店舗は掲載しません。確認済み情報のみ掲載し、未確認は未確認と表示します。
- 情報確認日：2026年12月14日。各商品に出典と確認日を記録しています。
- 画像は公式画像を転載せず、自作SVGイラストと色チップで表現しています。
- 非公式ファンサイトであり、メーカー・販売元とは関係ありません。

## ファイル構成

- `index.html` トップページ
- `styles.css` スタイル
- `app.js` 検索・絞り込み・詳細モーダル・AIチャット
- `data/products.json` 商品データ（27件）
- `data/news.json` ニュース・発売情報（4件）
- `privacy.html` / `terms.html` 法務ページ
- `sitemap.xml` / `robots.txt` SEO

## 商品データの追加方法

`data/products.json` の配列に1件追加します。必須項目：`id`、`name`、`character`、`category`（mascot / charm / posing / friends / limited / wear）、`categoryLabel`、`price`（未確認は null）、`size`、`status`、`release`、`description`、`color`、`symbol`、`source`、`checkedAt`、`related`（関連商品IDの配列）。

## 公開

GitHub Pages（main ブランチ / root）で公開しています。main にプッシュすると自動で反映されます。

## 未確認として残している点

- 鳥フレンズの種類・価格・サイズ（2026年12月下旬予定、詳細未確認）
- ぬい服の適合サイズ（商品ごとに未確認）
- 各商品の在庫・店舗ごとの入荷日
