import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

type TimeSeriesPeriod = 'week' | 'month'

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name)

  constructor(private readonly prisma: PrismaService) {}

  // ----------------------------------------------------------------
  // サマリー: 総学習時間・エントリー数・継続日数
  // ----------------------------------------------------------------
  async getSummary(userId: string) {
    const [totalMinutes, totalEntries, streakData] = await Promise.all([
      this.prisma.entry.aggregate({
        where: { userId, deletedAt: null },
        _sum: { durationMinutes: true },
      }),
      this.prisma.entry.count({ where: { userId, deletedAt: null } }),
      this.prisma.entry.findMany({
        where: { userId, deletedAt: null },
        select: { studiedAt: true },
        orderBy: { studiedAt: 'desc' },
        distinct: ['studiedAt'],
      }),
    ])

    return {
      totalMinutes: totalMinutes._sum.durationMinutes ?? 0,
      totalEntries,
      streak: this.calcStreak(streakData.map((e) => e.studiedAt)),
    }
  }

  // ----------------------------------------------------------------
  // タグ別累計学習時間
  //
  // 【素朴な実装】: 全エントリーを JS 側で集計 → measureNaive()
  // 【最適化実装】: SQL の GROUP BY で DB 側集計 → measureOptimized()
  //
  // 実行時間をログ出力し、パフォーマンス比較の材料にする。
  // 詳細な比較結果は README の「パフォーマンス比較」セクションを参照。
  // ----------------------------------------------------------------
  async getTimeByTag(userId: string) {
    const [naive, optimized] = await Promise.all([
      this.measureNaive(userId),
      this.measureOptimized(userId),
    ])

    this.logger.log(`getTimeByTag naive=${naive.durationMs}ms optimized=${optimized.durationMs}ms`)

    return {
      data: optimized.data,
      _perf: { naiveMs: naive.durationMs, optimizedMs: optimized.durationMs },
    }
  }

  /** 素朴な実装: 全エントリーをアプリケーション層で集計 */
  private async measureNaive(userId: string) {
    const start = performance.now()

    const entries = await this.prisma.entry.findMany({
      where: { userId, deletedAt: null },
      include: { entryTags: { include: { tag: true } } },
    })

    const map = new Map<
      string,
      { tag: { id: string; name: string; color: string }; totalMinutes: number }
    >()
    for (const entry of entries) {
      for (const et of entry.entryTags) {
        const cur = map.get(et.tagId) ?? { tag: et.tag, totalMinutes: 0 }
        cur.totalMinutes += entry.durationMinutes
        map.set(et.tagId, cur)
      }
    }

    const data = Array.from(map.values()).sort((a, b) => b.totalMinutes - a.totalMinutes)
    return { data, durationMs: Math.round(performance.now() - start) }
  }

  /** 最適化実装: DB の GROUP BY で集計 */
  private async measureOptimized(userId: string) {
    const start = performance.now()

    const rows = await this.prisma.$queryRaw<
      Array<{ tagId: string; name: string; color: string; totalMinutes: number }>
    >`
      SELECT
        t.id        AS "tagId",
        t.name,
        t.color,
        SUM(e.duration_minutes)::int AS "totalMinutes"
      FROM entries e
      JOIN entry_tags et ON et.entry_id = e.id
      JOIN tags t        ON t.id = et.tag_id
      WHERE e.user_id = ${userId}
        AND e.deleted_at IS NULL
        AND t.user_id   = ${userId}
      GROUP BY t.id, t.name, t.color
      ORDER BY "totalMinutes" DESC
    `

    const data = rows.map((r) => ({
      tag: { id: r.tagId, name: r.name, color: r.color },
      totalMinutes: r.totalMinutes,
    }))
    return { data, durationMs: Math.round(performance.now() - start) }
  }

  // ----------------------------------------------------------------
  // 週次/月次 時系列
  // ----------------------------------------------------------------
  async getTimeSeries(userId: string, period: TimeSeriesPeriod) {
    const trunc = period === 'week' ? 'week' : 'month'
    const rows = await this.prisma.$queryRaw<Array<{ period: string; totalMinutes: number }>>`
      SELECT
        DATE_TRUNC(${trunc}, e.studied_at)::date::text AS period,
        SUM(e.duration_minutes)::int AS "totalMinutes"
      FROM entries e
      WHERE e.user_id = ${userId}
        AND e.deleted_at IS NULL
      GROUP BY DATE_TRUNC(${trunc}, e.studied_at)
      ORDER BY period ASC
    `
    return rows
  }

  // ----------------------------------------------------------------
  // tag_summary_daily の再構築 (バッチ再集計パターン)
  // ----------------------------------------------------------------
  async rebuildTagSummaryDaily(userId: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{
        tagId: string
        date: Date
        totalMinutes: number
        entryCount: number
      }>
    >`
      SELECT
        et.tag_id AS "tagId",
        e.studied_at::date AS date,
        SUM(e.duration_minutes)::int AS "totalMinutes",
        COUNT(e.id)::int AS "entryCount"
      FROM entries e
      JOIN entry_tags et ON et.entry_id = e.id
      WHERE e.user_id = ${userId} AND e.deleted_at IS NULL
      GROUP BY et.tag_id, e.studied_at::date
    `

    await this.prisma.$transaction([
      this.prisma.tagSummaryDaily.deleteMany({ where: { userId } }),
      this.prisma.tagSummaryDaily.createMany({
        data: rows.map((r) => ({
          userId,
          tagId: r.tagId,
          date: r.date,
          totalMinutes: r.totalMinutes,
          entryCount: r.entryCount,
        })),
      }),
    ])

    return { rebuilt: rows.length }
  }

  // 連続記録日数の計算
  private calcStreak(dates: Date[]): number {
    if (dates.length === 0) return 0
    const unique = Array.from(new Set(dates.map((d) => d.toISOString().split('T')[0]))).sort(
      (a, b) => b.localeCompare(a),
    )

    let streak = 1
    for (let i = 1; i < unique.length; i++) {
      const prev = new Date(unique[i - 1])
      const curr = new Date(unique[i])
      const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24)
      if (diff === 1) {
        streak++
      } else {
        break
      }
    }
    return streak
  }
}
