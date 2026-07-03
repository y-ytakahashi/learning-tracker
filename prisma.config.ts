// ============================================================================
// Prisma 7 設定ファイル (プロジェクトルート)
// Prisma 7 では datasource の接続 URL を schema.prisma から分離し、
// このファイルで定義する。
// engine: 'classic' を指定することで既存の PostgreSQL 接続をそのまま利用できる。
// ============================================================================

import { defineConfig } from 'prisma/config';
import * as dotenv from 'dotenv';

// CLI 実行時に .env を読み込む
dotenv.config();

export default defineConfig({
  schema: 'apps/api/prisma/schema.prisma',
  engine: 'classic',
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
