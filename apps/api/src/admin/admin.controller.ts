import { Controller, ForbiddenException, Get, Query, UseGuards } from '@nestjs/common'
import { IsIn, IsOptional } from 'class-validator'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { PrismaService } from '../prisma/prisma.service'

// クエリタイプと対応する EXPLAIN 対象 SQL
const EXPLAIN_QUERIES = {
  'entries-search': (userId: string) =>
    `EXPLAIN ANALYZE SELECT id, title, studied_at, duration_minutes
     FROM entries
     WHERE user_id = '${userId}'
       AND deleted_at IS NULL
       AND search_vector @@ plainto_tsquery('simple', 'NestJS')
     ORDER BY studied_at DESC
     LIMIT 20`,
  'entries-list': (userId: string) =>
    `EXPLAIN ANALYZE SELECT id, title, studied_at, duration_minutes
     FROM entries
     WHERE user_id = '${userId}'
       AND deleted_at IS NULL
     ORDER BY studied_at DESC
     LIMIT 20`,
  'tag-aggregate': (userId: string) =>
    `EXPLAIN ANALYZE
     SELECT t.id, t.name, SUM(e.duration_minutes)
     FROM entries e
     JOIN entry_tags et ON et.entry_id = e.id
     JOIN tags t ON t.id = et.tag_id
     WHERE e.user_id = '${userId}' AND e.deleted_at IS NULL
     GROUP BY t.id, t.name`,
} as const

type ExplainType = keyof typeof EXPLAIN_QUERIES

class ExplainQuery {
  @IsOptional()
  @IsIn(Object.keys(EXPLAIN_QUERIES))
  type?: ExplainType = 'entries-list'
}

// ----------------------------------------------------------------
// 開発環境限定の管理エンドポイント
// EXPLAIN ANALYZE の結果を返すことでインデックス設計の効果を確認できる。
// NODE_ENV === 'production' の場合は 403 を返す。
// ----------------------------------------------------------------
@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('explain')
  async explain(
    @Query() q: ExplainQuery,
    // ユーザー ID を EXPLAIN に埋め込む (実データでの計測のため)
  ) {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException('Admin endpoints are disabled in production')
    }

    const type = q.type ?? 'entries-list'
    const sql = EXPLAIN_QUERIES[type]('dummy-user-id')

    const rows = await this.prisma.$queryRawUnsafe<Array<Record<string, string>>>(`${sql}`)

    return {
      type,
      plan: rows.map((r) => Object.values(r)[0]).join('\n'),
      hint: [
        'インデックス前後で EXPLAIN ANALYZE の結果を比較する手順:',
        '1. ダミーデータを投入: npm run prisma:seed (api ワークスペース)',
        '2. このエンドポイントで結果を確認',
        '3. インデックスを DROP してから再度確認',
      ].join('\n'),
    }
  }
}
