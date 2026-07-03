---
name: learning-tracker-implementation
description: 学習トラッカーの実装状況と設計判断 (2026-06-30)
metadata:
  type: project
---

実装済みの機能 (Step 2〜9 完了):

**Why:** 技術学習 (NestJS, Next.js, Prisma, PostgreSQL) の実践プロジェクト

**実装済みステップ:**
- Step 2: Prisma 7 スキーマ定義 + マイグレーション (tsvector GIN インデックス, 部分インデックス含む)
- Step 3: JWT 認証 (signup/login/refresh, bcrypt, refresh token rotation)
- Step 4: エントリー CRUD API + 一覧/詳細/新規作成/編集画面
- Step 5: タグ CRUD + 初期シードタグ
- Step 6: 検索・フィルター (PostgreSQL tsvector + fallback 部分一致)
- Step 7: ダッシュボード (素朴実装 vs 最適化実装の比較, Recharts グラフ)
- Step 8: ダミーデータシード (--dummy フラグで 10 万件), EXPLAIN ANALYZE エンドポイント
- Step 9: README (ER 図, インデックス設計理由, N+1 比較, パフォーマンス比較欄)

**重要な設計決定:**
- Prisma 7 対応: `prisma.config.ts` をプロジェクトルートに配置, `@prisma/adapter-pg` を使用
- モノレポの .env はルートに置き, NestJS は `envFilePath: ['../../.env']` で参照
- Next.js の認証: JWT を localStorage に保存, SSR 時は Cookie から読む設計
- ダッシュボード集計: `_perf` フィールドで素朴/最適化の実行時間を返す

**How to apply:** 今後の機能追加や質問時にこの実装の存在を前提とする

[[prisma7-config]]
