# Cloudflare移行セットアップ手順

構成：Cloudflare Pages（サイト公開）＋Workers AI（AI回答）＋D1 Database（商品・店舗情報）＋R2 Storage（画像保存）。無料枠前提。
コード側の準備は完了済み（`wrangler.toml` / `db/schema.sql` / `scripts/seed-d1.mjs` / `functions/api/chat.js`）。
残りはアカウント作成と、IDの貼り付け・デプロイだけ。

## 0. 前提

- GitHubリポジトリ：`hamunigiri-oji/hamunigiri-daihyakka`（main）
- 現在の公開URL（GitHub Pages）は移行が終わるまでそのまま残す。壊れない。
- フロントのAIチャットは `/api/chat` を優先し、失敗時は従来のルールベース回答に自動で戻る。なのでCloudflare側が未完成でもサイトは動く。

## 1. Cloudflareアカウント作成（iPhoneで可）

1. Safariで https://dash.cloudflare.com/sign-up を開く
2. メールアドレスとパスワードを登録し、確認メールのリンクを開く
3. プラン選択は Free のまま進める（ドメイン追加はスキップしてよい）

## 2. PagesにGitHubを連携（iPhoneで可）

1. ダッシュボード左メニュー「Workers & Pages」→「Create」→「Pages」→「Connect to Git」
2. GitHubに接続し、リポジトリ `hamunigiri-daihyakka` を選ぶ
3. 設定：
   - Production branch：`main`
   - Framework preset：`None`
   - Build command：空欄
   - Build output directory：`.`（ドット1つ）
4. 「Save and Deploy」。数分で `https://hamunigiri-daihyakka.pages.dev` のようなURLが発行される
5. 以後、mainにプッシュするたびに自動デプロイされる

## 3. D1とR2とWorkers AIの有効化

ダッシュボードでできるのはPages連携まで。D1・R2の作成とID取得はPC（またはMuse側）で `wrangler` コマンドを使うのが確実。

PC側（Museに任せる場合はアカウント作成後に「Cloudflareできた」と伝えるだけ）：

```bash
npx wrangler login            # ブラウザで承認
npx wrangler d1 create hamunigiri-db
# 表示された database_id を wrangler.toml の REPLACE_WITH_D1_DATABASE_ID に貼る
npx wrangler d1 execute hamunigiri-db --remote --file=db/schema.sql
node scripts/seed-d1.mjs > db/seed.sql
npx wrangler d1 execute hamunigiri-db --remote --file=db/seed.sql
npx wrangler r2 bucket create hamunigiri-images
```

注意：R2は無料枠内でも支払い方法の登録を求められる場合がある。登録したくない場合は `wrangler.toml` の `[[r2_buckets]]` ブロックを削除する。画像はリポジトリ内の `images/products/` のまま配信されるので、サイトは問題なく動く。

Workers AIは追加登録なしで使える（`wrangler.toml` の `[ai]` バインディングのみ）。

## 4. バインディングの反映

GitHub連携のPagesでは、`wrangler.toml` のバインディングがデプロイ時に読み込まれる。
反映されない場合はダッシュボードで手動設定する：

1. 「Workers & Pages」→ 対象プロジェクト →「Settings」→「Bindings」
2. D1 database：変数名 `DB` → `hamunigiri-db`
3. R2 bucket：変数名 `IMAGES` → `hamunigiri-images`（R2を使う場合のみ）
4. Workers AI：変数名 `AI`
5. 設定後は再デプロイ（「Deployments」→ 最新の「Retry deployment」）

## 5. 動作確認

1. 発行された `*.pages.dev` URLを開く。図鑑27件・検索・詳細が表示されること
2. AIチャットで「定価はいくら？」と聞く。Workers AIの回答が返れば成功
3. 回答が従来どおり（ルールベース）なら `/api/chat` が失敗している。ダッシュボードの「Deployments」→「Functions」のログを確認する
4. データにない質問（例：「来年の新商品は？」）に「不明」と答えること

## 6. 無料枠の制限と監視（2026-12-14時点の目安。最新は公式料金表を確認）

- Workers（Pages Functions含む）：1日10万リクエストまで無料。超えるとその日はAPIが止まるが、サイト表示とルールベースAIは動き続ける
- Workers AI：1日あたりの無料利用枠（Neurons）あり。超えるとAI回答だけ止まり、ルールベースに戻る
- D1：無料枠はストレージ5GB、読み取り1日500万行など。このサイトの規模では十分
- R2：無料枠は10GB、読み取り月1,000万回など。画像27点は約780KBで余裕
- Pages：帯域無制限、ビルド月500回まで無料

監視：ダッシュボード「Workers & Pages」→ 対象プロジェクトでリクエスト数を確認できる。月1回程度の確認で十分。アクセスが増えて無料枠に近づいたら、AIチャットに回数制限を入れる。

## 7. 移行後の運用

- 商品データの更新：`data/products.json` を直してプッシュ → Pages自動デプロイ。D1にも反映する場合は seed を再実行する
- 画像：当面はリポジトリ内 `images/products/`。R2へ移す場合はアップロード後に `illustration` のパスをR2の公開URLへ差し替える
- 独自ドメイン：取得後にPagesの「Custom domains」から追加できる（ドメイン代のみ有料）
- GitHub Pages側は、Cloudflare版が安定したら止めてもよいし、予備として残してもよい
