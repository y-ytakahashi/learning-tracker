# 学習ログ・キャッチアップトラッカー

技術学習の記録・可視化を行う Web アプリ。  
Next.js + NestJS + Prisma 7 + PostgreSQL のモノレポ構成。

---

## セットアップ

### 前提条件
- Node.js 20+
- Docker / Docker Compose

### 手順

```bash
# 1. 依存パッケージインストール
npm install

# 2. 環境変数の設定
cp .env.example .env
# .env の内容はデフォルトで動作する (PostgreSQL パスワード等を変えたい場合のみ編集)

# 3. PostgreSQL の起動
npm run db:up

# 4. DBマイグレーション実行
npm run prisma:migrate

# 5. 初期タグの投入
npm run prisma:seed

# 6. 開発サーバー起動 (API + Web 同時)
npm run dev
```

| 画面 | URL |
|---|---|
| Web (Next.js) | http://localhost:3000 |
| API (NestJS)  | http://localhost:3001 |

---

## ER 図 (Mermaid)

```mermaid
erDiagram
  users {
    string id PK
    string email UK
    string password_hash
    datetime created_at
  }
  entries {
    string id PK
    string user_id FK
    string title
    text content
    text problem_faced
    text solution
    int duration_minutes
    date studied_at
    tsvector search_vector
    datetime deleted_at
    datetime created_at
    datetime updated_at
  }
  tags {
    string id PK
    string user_id FK
    string name
    string color
    datetime created_at
  }
  entry_tags {
    string entry_id PK,FK
    string tag_id PK,FK
  }
  reference_links {
    string id PK
    string entry_id FK
    string url
    string label
  }
  tag_summary_daily {
    string id PK
    string user_id FK
    string tag_id FK
    date date
    int total_minutes
    int entry_count
  }
  refresh_tokens {
    string id PK
    string token UK
    string user_id FK
    datetime expires_at
  }

  users ||--o{ entries : "has"
  users ||--o{ tags : "has"
  users ||--o{ refresh_tokens : "has"
  users ||--o{ tag_summary_daily : "has"
  entries ||--o{ entry_tags : "has"
  entries ||--o{ reference_links : "has"
  tags ||--o{ entry_tags : "has"
  tags ||--o{ tag_summary_daily : "has"
```

---

## インデックス設計の理由

| インデックス | 種別 | 設計理由 |
|---|---|---|
| `entries(user_id, studied_at)` | 複合 B-tree | 一覧表示が「ユーザー別・日付降順」で頻発するため。複合にすることで user_id でフィルターしつつ studied_at でソートする際にインデックスオンリースキャンが使える |
| `entries(search_vector)` | GIN | tsvector の全文検索に B-tree は使えない。GIN はビットマップスキャンと相性が良く、多くの一致行がある場合でも高速 |
| `entry_tags(tag_id)` | B-tree | タグ絞り込み時に `tag_id = ?` の JOIN が発生するため。entry_id が PK の先頭にあるため tag_id 単独のインデックスが必要 |
| `entries WHERE deleted_at IS NULL` | 部分インデックス | 論理削除済みを常に除外するクエリが多いため。全件インデックスよりサイズが小さく、削除済みが増えるほど恩恵が大きい |

インデックスの SQL 定義:  
`apps/api/prisma/migrations/20260630084248_search_and_partial_indexes/migration.sql`

---

## N+1 問題の発生箇所と解消方法

### 問題箇所: タグ付きエントリー一覧の取得

#### Before (N+1 が発生する素朴な実装)

```typescript
// entries = 100 件の場合、DB クエリが 101 回発行される
const entries = await prisma.entry.findMany({ where: { userId } });
for (const entry of entries) {
  // 1 件ずつ N 回クエリが走る
  entry.tags = await prisma.entryTag.findMany({
    where: { entryId: entry.id },
    include: { tag: true },
  });
}
```

#### After (Prisma の `include` で解消)

```typescript
// SQL JOIN で 1〜2 クエリに集約される
const entries = await prisma.entry.findMany({
  where: { userId },
  include: {
    entryTags: { include: { tag: true } }, // JOIN で一括取得
    referenceLinks: true,
  },
});
```

実装箇所: `apps/api/src/entries/entries.service.ts:18` の `ENTRY_INCLUDE` 定数

---

## ダッシュボード集計: 素朴実装 vs 最適化実装

### 素朴実装 (`EntriesService#measureNaive`)

全エントリーを取得してアプリケーション層で集計する。

```typescript
const entries = await prisma.entry.findMany({
  where: { userId, deletedAt: null },
  include: { entryTags: { include: { tag: true } } },
});
// JS でループして集計
const map = new Map();
for (const entry of entries) {
  for (const et of entry.entryTags) {
    const cur = map.get(et.tagId) ?? { tag: et.tag, totalMinutes: 0 };
    cur.totalMinutes += entry.durationMinutes;
    map.set(et.tagId, cur);
  }
}
```

### 最適化実装 (`EntriesService#measureOptimized`)

SQL の `GROUP BY` で DB 側で集計する。

```sql
SELECT
  t.id AS "tagId", t.name, t.color,
  SUM(e.duration_minutes)::int AS "totalMinutes"
FROM entries e
JOIN entry_tags et ON et.entry_id = e.id
JOIN tags t        ON t.id = et.tag_id
WHERE e.user_id = $1 AND e.deleted_at IS NULL
GROUP BY t.id, t.name, t.color
ORDER BY "totalMinutes" DESC
```

### パフォーマンス比較結果

> ダミーデータ 10 万件投入後に `GET /dashboard/time-by-tag` を実行し、  
> レスポンスの `_perf` フィールドで確認できる。  
> 以下は実測値の記録欄 (計測後に記入):

| データ件数 | 素朴実装 | 最適化実装 | 差 |
|---|---|---|---|
| 1,000 件 | - ms | - ms | - |
| 10,000 件 | - ms | - ms | - |
| 100,000 件 | - ms | - ms | - |

計測方法:
```bash
# ダミーデータ投入
npm run prisma:seed -- --dummy

# 計測
curl -s http://localhost:3001/dashboard/time-by-tag \
  -H "Authorization: Bearer <token>" | jq '._perf'
```

---

## コマンド一覧

| コマンド | 説明 |
|---|---|
| `npm run dev` | API + Web を同時起動 |
| `npm run dev:api` | API のみ起動 |
| `npm run dev:web` | Web のみ起動 |
| `npm run db:up` | PostgreSQL (Docker) を起動 |
| `npm run db:down` | PostgreSQL を停止 |
| `npm run prisma:migrate` | DBマイグレーション実行 |
| `npm run prisma:studio` | Prisma Studio 起動 |
| `npm run prisma:seed` | 初期タグ投入 |
| `npm run prisma:seed -- --dummy` | ダミー 10 万件投入 |
| `npm run build` | API + Web をビルド |

---

## パフォーマンス検証 (EXPLAIN ANALYZE)

開発環境限定の管理エンドポイント:

```bash
# エントリー全文検索のクエリプラン
GET /admin/explain?type=entries-search

# エントリー一覧のクエリプラン
GET /admin/explain?type=entries-list

# タグ集計のクエリプラン
GET /admin/explain?type=tag-aggregate
```

インデックス効果の比較手順:
1. ダミーデータ投入: `npm run prisma:seed -- --dummy`
2. インデックスあり: `/admin/explain?type=entries-search` を確認
3. インデックスなし: `DROP INDEX idx_entries_search_vector;` を実行後に再確認
4. `Seq Scan` → `Bitmap Index Scan` への変化を確認

---

## 学習目標のまとめ

| 技術 | 実装箇所 |
|---|---|
| Next.js App Router / Server Components | `apps/web/app/(app)/page.tsx` |
| Next.js Client Components | `apps/web/app/(app)/DashboardCharts.tsx` |
| NestJS モジュール設計 | `apps/api/src/{auth,entries,tags,dashboard}/` |
| NestJS DI / Guard | `apps/api/src/auth/guards/jwt-auth.guard.ts` |
| Prisma 7 + driver adapter | `apps/api/src/prisma/prisma.service.ts` |
| DB インデックス設計 | `apps/api/prisma/migrations/` |
| N+1 解消 | `apps/api/src/entries/entries.service.ts:18` |
| 全文検索 (tsvector + GIN) | `migration.sql` + `entries.service.ts` |
| パフォーマンス比較 | `apps/api/src/dashboard/dashboard.service.ts` |
| TailwindCSS | `apps/web/components/`, `apps/web/app/(app)/` |
| Recharts | `apps/web/app/(app)/DashboardCharts.tsx` |
