// ============================================================================
// シードスクリプト
// 用途:
//   - 初期タグ投入 (開発 / 本番共通)
//   - ダミーデータ大量投入 (パフォーマンス検証用、--dummy フラグが必要)
//
// 使い方:
//   npm run prisma:seed            # 初期タグのみ
//   npm run prisma:seed -- --dummy # 初期タグ + ダミー 10 万エントリー
// ============================================================================

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { faker } from '@faker-js/faker'
import * as bcrypt from 'bcrypt'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? '',
})
const prisma = new PrismaClient({ adapter })

const INITIAL_TAGS = [
  { name: 'Next.js', color: '#000000' },
  { name: 'NestJS', color: '#E0234E' },
  { name: 'Laravel', color: '#FF2D20' },
  { name: 'Node.js', color: '#339933' },
  { name: 'TypeScript', color: '#3178C6' },
  { name: 'PostgreSQL', color: '#4169E1' },
  { name: 'その他', color: '#6B7280' },
]

const DUMMY_ENTRY_COUNT = 100_000
const BATCH_SIZE = 500

async function main() {
  const isDummy = process.argv.includes('--dummy')

  // --- シードユーザーの作成 ---
  const email = 'seed@example.com'
  const passwordHash = await bcrypt.hash('password123', 12)
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash },
  })
  console.log(`Seed user: ${user.email} (id: ${user.id})`)

  // --- 初期タグの作成 ---
  const tags = await Promise.all(
    INITIAL_TAGS.map((t) =>
      prisma.tag.upsert({
        where: { userId_name: { userId: user.id, name: t.name } },
        update: {},
        create: { ...t, userId: user.id },
      }),
    ),
  )
  console.log(`Created ${tags.length} tags`)

  if (!isDummy) return

  // --- ダミーエントリー大量投入 ---
  // パフォーマンス検証のため 10 万件を BATCH_SIZE 単位で挿入する。
  // createMany は N+1 を起こさず単一 INSERT になるため高速。
  console.log(`Inserting ${DUMMY_ENTRY_COUNT.toLocaleString()} dummy entries...`)
  const start = Date.now()

  for (let i = 0; i < DUMMY_ENTRY_COUNT / BATCH_SIZE; i++) {
    const entries = Array.from({ length: BATCH_SIZE }, () => {
      const title = faker.lorem.sentence()
      const content = faker.lorem.paragraphs(3)
      const problemFaced = Math.random() > 0.5 ? faker.lorem.paragraph() : null
      const solution = problemFaced ? faker.lorem.paragraph() : null

      return {
        userId: user.id,
        title,
        content,
        problemFaced,
        solution,
        durationMinutes: faker.number.int({ min: 15, max: 240 }),
        studiedAt: faker.date.between({
          from: new Date('2023-01-01'),
          to: new Date(),
        }),
      }
    })

    // Prisma の createMany は search_vector 生成カラムも自動的に更新する
    const created = await prisma.entry.createMany({ data: entries })

    // 作成したエントリーにタグを紐付け (10% の確率で 1〜3 タグ)
    if (Math.random() < 0.3) {
      const recent = await prisma.entry.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: BATCH_SIZE,
        select: { id: true },
      })
      const tagLinks = recent.flatMap((e) => {
        const count = faker.number.int({ min: 1, max: 3 })
        const shuffled = [...tags].sort(() => Math.random() - 0.5).slice(0, count)
        return shuffled.map((t) => ({ entryId: e.id, tagId: t.id }))
      })
      await prisma.entryTag.createMany({ data: tagLinks, skipDuplicates: true })
    }

    if ((i + 1) % 20 === 0) {
      const elapsed = ((Date.now() - start) / 1000).toFixed(1)
      console.log(
        `  ${((i + 1) * BATCH_SIZE).toLocaleString()} / ${DUMMY_ENTRY_COUNT.toLocaleString()} entries (${elapsed}s)`,
      )
    }
  }

  const total = (Date.now() - start) / 1000
  console.log(
    `Done! Inserted ${DUMMY_ENTRY_COUNT.toLocaleString()} entries in ${total.toFixed(1)}s`,
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
