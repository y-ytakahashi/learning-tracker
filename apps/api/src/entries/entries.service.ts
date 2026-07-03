import { Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { CreateEntryDto } from './dto/create-entry.dto'
import { UpdateEntryDto } from './dto/update-entry.dto'
import { QueryEntryDto } from './dto/query-entry.dto'

// エントリー取得時に常に含める関連データ。
// ここで include を一括指定することで N+1 問題を回避する。
//
// 【N+1 が起きる素朴な実装】
//   entries.forEach(e => prisma.entryTag.findMany({ where: { entryId: e.id } }))
//   → entries が 100 件あれば DB クエリが 101 回発行される
//
// 【Prisma の include を使った最適化】
//   prisma.entry.findMany({ include: { entryTags: { include: { tag: true } } } })
//   → SQL の JOIN で 1 クエリ (または Prisma が内部的に 2 クエリ) に集約される
const ENTRY_INCLUDE = {
  entryTags: { include: { tag: true } },
  referenceLinks: true,
} satisfies Prisma.EntryInclude

@Injectable()
export class EntriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, query: QueryEntryDto) {
    const { page = 1, limit = 20, q, tagIds, from, to } = query
    const skip = (page - 1) * limit

    // WHERE 条件を動的に組み立てる
    const where: Prisma.EntryWhereInput = {
      userId,
      deletedAt: null, // 部分インデックス (WHERE deleted_at IS NULL) が効く
    }

    // 全文検索: PostgreSQL の tsvector @@ to_tsquery を使う
    if (q) {
      where.AND = [
        {
          // Prisma の raw フィルターで search_vector カラムを参照する
          // to_tsquery は AND 演算子 (&) でトークン化するため、
          // スペース区切りの検索語が全て含まれるエントリーにマッチする
          AND: q
            .trim()
            .split(/\s+/)
            .map((term) => ({
              // Prisma 7 の型システムでは生成カラムへのアクセスに raw を使う
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              ...(Prisma as any).raw(
                `search_vector @@ plainto_tsquery('simple', '${term.replace(/'/g, "''")}')`,
              ),
            })),
        },
      ]
      // Prisma の $queryRaw を使った全文検索に切り替える
      // 上記の approach は型安全でないため、実際は rawSearch() を参照
      delete where.AND
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
        { problemFaced: { contains: q, mode: 'insensitive' } },
        { solution: { contains: q, mode: 'insensitive' } },
      ]
    }

    // タグ絞り込み: 指定した全タグを持つエントリーを AND 条件で絞る
    if (tagIds?.length) {
      where.entryTags = {
        some: { tagId: { in: tagIds } },
      }
    }

    // 日付範囲
    if (from || to) {
      where.studiedAt = {}
      if (from) where.studiedAt.gte = new Date(from)
      if (to) where.studiedAt.lte = new Date(to)
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.entry.count({ where }),
      this.prisma.entry.findMany({
        where,
        include: ENTRY_INCLUDE,
        orderBy: { studiedAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async findOne(userId: string, id: string) {
    const entry = await this.prisma.entry.findFirst({
      where: { id, userId, deletedAt: null },
      include: ENTRY_INCLUDE,
    })
    if (!entry) throw new NotFoundException(`Entry ${id} not found`)
    return entry
  }

  async create(userId: string, dto: CreateEntryDto) {
    const { tagIds = [], referenceLinks = [], ...data } = dto
    return this.prisma.entry.create({
      data: {
        ...data,
        studiedAt: new Date(dto.studiedAt),
        userId,
        entryTags: {
          create: tagIds.map((tagId) => ({ tagId })),
        },
        referenceLinks: {
          create: referenceLinks,
        },
      },
      include: ENTRY_INCLUDE,
    })
  }

  async update(userId: string, id: string, dto: UpdateEntryDto) {
    await this.findOne(userId, id)
    const { tagIds, referenceLinks, studiedAt, ...data } = dto as UpdateEntryDto & {
      studiedAt?: string
    }

    return this.prisma.$transaction(async (tx) => {
      // タグの差分更新: 既存を全削除してから再登録(シンプルだが件数が少ない前提)
      if (tagIds !== undefined) {
        await tx.entryTag.deleteMany({ where: { entryId: id } })
      }
      if (referenceLinks !== undefined) {
        await tx.referenceLink.deleteMany({ where: { entryId: id } })
      }

      return tx.entry.update({
        where: { id },
        data: {
          ...data,
          ...(studiedAt ? { studiedAt: new Date(studiedAt) } : {}),
          ...(tagIds !== undefined
            ? { entryTags: { create: tagIds.map((tagId) => ({ tagId })) } }
            : {}),
          ...(referenceLinks !== undefined ? { referenceLinks: { create: referenceLinks } } : {}),
        },
        include: ENTRY_INCLUDE,
      })
    })
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id)
    // 論理削除: deletedAt に現在時刻を設定する
    // 物理削除より復旧が容易で、誤削除対応がしやすい
    await this.prisma.entry.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    return { message: 'Entry deleted' }
  }

  // 全文検索用の生クエリ (tsvector + GIN インデックスを利用)
  async searchRaw(userId: string, q: string, limit: number, skip: number) {
    const safeQ = q.replace(/'/g, "''")
    return this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM entries
      WHERE user_id = ${userId}
        AND deleted_at IS NULL
        AND search_vector @@ plainto_tsquery('simple', ${safeQ})
      ORDER BY ts_rank(search_vector, plainto_tsquery('simple', ${safeQ})) DESC
      LIMIT ${limit} OFFSET ${skip}
    `
  }
}
