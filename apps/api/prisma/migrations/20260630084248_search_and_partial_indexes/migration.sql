-- ============================================================================
-- カスタムマイグレーション: 全文検索カラム + 部分インデックス
--
-- Prisma の schema.prisma では以下を直接記述できないため手動で定義する:
--   1. tsvector 生成カラム (GENERATED ALWAYS AS ... STORED)
--   2. GIN インデックス (全文検索用)
--   3. 部分インデックス (WHERE deleted_at IS NULL)
-- ============================================================================

-- 1. search_vector 生成カラムの追加
--    title, content, problem_faced, solution を日本語+英語対応の設定で結合する。
--    'simple' 設定を使うのは日本語に適した辞書が標準で存在しないため。
--    本番で形態素解析を使いたい場合は pg_bigm 等の拡張を導入すること。
ALTER TABLE entries
  ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (
      to_tsvector('simple',
        coalesce(title, '') || ' ' ||
        coalesce(content, '') || ' ' ||
        coalesce(problem_faced, '') || ' ' ||
        coalesce(solution, '')
      )
    ) STORED;

-- 2. GIN インデックス: tsvector の全文検索を高速化する
--    B-tree では全文検索インデックスを作れないため GIN を使う。
--    GIN はビットマップスキャンと相性が良く、大量の一致行がある場合でも高速。
CREATE INDEX idx_entries_search_vector ON entries USING GIN (search_vector);

-- 3. 部分インデックス: 論理削除済み (deleted_at IS NOT NULL) を常に除外するクエリが多いため、
--    未削除レコードのみを対象にした部分インデックスを作成する。
--    全件インデックスと比較してインデックスサイズを小さく保てる。
--    削除済みが増えるほど相対的な恩恵が大きくなる。
CREATE INDEX idx_entries_active ON entries (user_id, studied_at DESC)
  WHERE deleted_at IS NULL;

-- ============================================================================
-- ロールバック用コメント (down migration)
-- Prisma は down を自動生成しないため手動で記録しておく:
--   DROP INDEX idx_entries_active;
--   DROP INDEX idx_entries_search_vector;
--   ALTER TABLE entries DROP COLUMN search_vector;
-- ============================================================================
