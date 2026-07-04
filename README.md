# 富士アクシス株式会社 / Fuji Axis Co., Ltd. — コーポレートサイト

電子機器・デバイス領域を中心としたテクニカルコンサルティング会社の 1 ページ完結型コーポレート LP です。
ビルド工程不要の**静的サイト**（HTML / CSS / Vanilla JavaScript）で実装しています。任意の静的ホスティング
（Netlify / Vercel / Cloudflare Pages / GitHub Pages / S3 など）にそのまま配置できます。

- 日本語を主言語とし、右上で **日本語 / English / 中文（簡体字）** を切り替え可能
- レスポンシブ / スマートフォン最適化 / アクセシビリティ配慮（スキップリンク・フォームラベル・コントラスト）
- SEO 基本対応（title / description / OGP / Twitter Card / JSON-LD 構造化データ / sitemap / robots）
- 問い合わせフォームは**実送信前提**。送信先は設定ファイル 1 つで後から接続可能

---

## ディレクトリ構成

```
.
├── index.html                 … ページ本体（日本語テキストを直接記述＝SEO/ノーJS時の基準）
├── robots.txt
├── sitemap.xml
├── assets/
│   ├── css/styles.css         … デザイントークン（:root）＋全スタイル
│   ├── js/
│   │   ├── config.js          … ★問い合わせフォーム・連絡先の設定（ここだけ編集）
│   │   ├── icons.js           … インラインSVGアイコン定義
│   │   ├── i18n.js            … 日本語/英語/中国語の翻訳辞書
│   │   └── main.js            … 言語切替・モバイルメニュー・FAQ・フォーム送信
│   └── img/
│       ├── logo.svg           … ロゴ（プレースホルダー：後で差し替え）
│       ├── favicon.svg
│       ├── representative.svg … 代表者写真（プレースホルダー：後で差し替え）
│       └── og-image.*         … OGP画像（任意で追加）
└── build/content.ja.json      … 日本語コンテンツの元データ（参考・再生成用）
```

---

## ローカルでの確認

ビルド不要です。任意の静的サーバーで開いてください。

```bash
# 例: Python
python3 -m http.server 8000
# → http://localhost:8000

# 例: Node
npx serve .
```

`index.html` をブラウザで直接開いても動作しますが、フォント・フォーム送信の挙動確認のため簡易サーバー推奨です。

---

## ★ 問い合わせフォームの接続（送信先設定）

`assets/js/config.js` を編集するだけです。以下のいずれかを選択してください。

### 方法1：Web3Forms（推奨・無料・サーバー不要）
1. <https://web3forms.com> でアクセスキーを取得
2. `config.js` を編集：
   ```js
   FORM_PROVIDER: "web3forms",
   WEB3FORMS_ACCESS_KEY: "取得したアクセスキー",
   ```

### 方法2：Formspree
1. <https://formspree.io> でフォームを作成しエンドポイントを取得
2. `config.js` を編集：
   ```js
   FORM_PROVIDER: "formspree",
   FORM_ENDPOINT: "https://formspree.io/f/xxxxxxx",
   ```

### 方法3：独自エンドポイント（JSON を受け取る API）
```js
FORM_PROVIDER: "generic",
FORM_ENDPOINT: "https://your-endpoint.example/submit",
```

> 未接続のまま公開した場合：`CONTACT_EMAIL` を設定しておくと、送信時にメールクライアントが起動する
> フォールバックになります。設定が無い場合は「未接続」の案内を表示します。

---

## 後から差し替える項目（プレースホルダー）

| 項目 | 場所 |
| --- | --- |
| ロゴ画像 | `assets/img/logo.svg` を差し替え（または別形式に変更し `index.html` の `src` を更新） |
| 代表者写真 | `assets/img/representative.svg` を実写真に差し替え（`representative.jpg` 等にする場合は `index.html` の `src` を更新） |
| 代表者名 `［代表者名］` | `build/content.ja.json` と `assets/js/i18n.js`（en/zh）を更新 |
| メール `［メールアドレス］` | 同上＋`config.js` の `CONTACT_EMAIL` |
| 電話 `［電話番号］` | 同上 |
| 独自ドメイン | `index.html` の `canonical` / `og:url` / 各メタ、`sitemap.xml`、`robots.txt` のURL |
| OGP画像 | `assets/img/og-image.png` を用意し、`index.html` の `og:image` / `twitter:image` を確認 |

テキストを変更する際は、**日本語＝`index.html` 内の文言**、**英語・中国語＝`assets/js/i18n.js`** の双方を
更新してください（`build/content.ja.json` は元データの控えです）。
※日本語も `assets/js/i18n.js` の `ja` 辞書が優先表示されます。見出しの改行位置は辞書内の `\n` で指定できます。

CSS / JS を編集した場合は、`index.html` 内の `?v=数字`（キャッシュ対策のバージョン番号）を1つ上げてください。

---

## ヒーローの3Dグラフィックス

ファーストビュー右側の筐体は **Three.js**（CDN読み込み・ビルド不要）による
インタラクティブな3D「動く技術図面」です（[hero3d.js](assets/js/hero3d.js)）。

- **ホバー**：筐体が分解図に開き、紫のエッジの「素材シート」が現れます（素材→製品の物語）
- **ドラッグ**：自由に回転
- **マウス移動**：視差でゆるやかに追従、アイドル時はごく緩やかに揺らぎます
- 画面外・非表示タブでは描画を停止（省電力）。`prefers-reduced-motion` では静止画になります
- **フォールバック**：WebGL不可・CDN不達・900px未満の画面では、従来のSVG図面が表示されます
- Three.js のバージョンは `index.html` の `importmap` で固定（`three@0.170.0`）

## 多言語の仕組み

- `index.html` には日本語テキストを直接記述（検索エンジン・JS無効時の基準）。
- 各要素の `data-i18n="キー.パス"` を `assets/js/i18n.js` の `en` / `zh` 辞書と対応させ、言語切替時に差し替えます。
- 選択言語は `localStorage` に保存。初回はブラウザ言語から推定します。
- 新しいテキストを追加する場合は、`index.html` に `data-i18n` を付け、`i18n.js` の `en` / `zh` に同じキーを追加します。

---

## アクセシビリティ / SEO メモ

- 画像には `alt` を設定（装飾画像は `aria-hidden`）。
- フォームは各入力に `<label>` を関連付け。必須/任意を明示。
- `prefers-reduced-motion` に対応（アニメーション抑制）。
- 構造化データ（JSON-LD）に会社情報・事業内容を記載。代表経歴は**個人の職務経歴**として扱い、
  記載企業（IBM / Lenovo）との提携・推薦・認定を示すものではない旨をフッターに明記しています。

---

## デプロイ

静的ファイルをそのまま公開するだけです。
例（Netlify）：このディレクトリをドラッグ＆ドロップ、または `netlify deploy --dir=.`。
公開ドメイン確定後に上記「独自ドメイン」のURLを更新してください。
