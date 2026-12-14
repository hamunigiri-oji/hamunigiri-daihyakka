# はむにぎり大百科 starter

はむにぎり関連情報サイトの初期テンプレートです。スマートフォン・PC対応の静的サイトです。

## 現在できること
- トップページとカテゴリー導線
- 商品データのJSON読み込み
- キーワード検索・カテゴリー絞り込み
- ぬい服・ショップ・AI機能の案内枠
- 広告・アフィリエイト表示方針の案内
- プライバシー・利用上の注意の下書き

## まだ実装していないこと
- 本物の商品データ、商品画像、価格、在庫情報
- AIチャット（現在は開発予定の案内のみ）
- 管理画面・ユーザー投稿
- 決済・注文受付・在庫管理
- アフィリエイトリンク
- 独自ドメイン

## 公開前に必ず行うこと
1. `data/products.json` に公式情報等で確認した商品データを追加する。
2. 画像・ロゴ・文章は権利・利用条件を確認した素材だけを使う。
3. `hello@example.com` を実際に管理できる問い合わせ先に変更する。
4. `PRIVACY.md` と `TERMS.md` を運営実態に合わせて確認・修正する。
5. アフィリエイト参加審査に通過する前に、参加済みであるかのようなリンクや表示をしない。
6. 商品販売を開始する場合は、特定商取引法に基づく表示、返品・配送条件、個人情報の取扱い、決済事業者の条件を整える。
7. このサイトがメーカー公式ではないことを明示する。

## 商品データの追加方法
`data/products.json` は配列です。1件の例：

```json
{
  "id": "hm-0001",
  "name": "確認済みの商品名",
  "character": "確認済みのキャラクター名",
  "category": "plush",
  "categoryLabel": "ぬいぐるみ",
  "description": "確認した内容を簡潔に記載",
  "status": "公式情報確認済み",
  "symbol": "♡"
}
```

category は `plush`（ぬいぐるみ）、`goods`（関連グッズ）、`wear`（ぬい服）のいずれか。現状は画像URLを表示する機能を入れていないため、画像を掲載する際は権利確認と表示機能の追加が必要です。

## 無料公開の候補
Cloudflare Pages / Workers などの無料枠を利用できます。無料枠・制限は変更されるため、公開時点で公式料金表を確認してください。独自ドメインは通常別途費用がかかります。

## iPhoneからの公開について
このZIPをGitHubリポジトリにアップロードし、Cloudflare Pagesと連携する方法が候補です。iPhoneのSafariからも操作できますが、初回の設定はPCの方が簡単な場合があります。


## iPhoneだけで公開する手順（GitHub + Cloudflare Pages）
1. iPhoneのSafariでGitHubにサインインし、新しいPublicまたはPrivate repository `hamunigiri-daihyakka` を作成します。
2. リポジトリ画面の **Add file → Upload files** から、このZIPを解凍した中身（`index.html`、`styles.css`、`app.js`、`data/`、各Markdown）をアップロードしてCommitします。ZIPそのものだけをアップロードしないでください。
3. Cloudflareにサインインし、Workers & PagesからPagesのGit連携を選び、GitHubの `hamunigiri-daihyakka` を接続します。
4. フレームワークはNone、Build commandは空欄または `exit 0`、Build output directoryは `.`（リポジトリのルート）に設定します。
5. デプロイ後に発行される `*.pages.dev` のURLで表示確認します。
6. 独自ドメイン取得後、Cloudflare PagesのCustom domainsから登録済みドメインを追加します。

※Cloudflareの画面表示や無料枠は変更されることがあります。設定時に公式ドキュメントを確認してください。独自 `.com` ドメインは無料ではなく、登録料・更新料が発生します。
