import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

/**
 * Prisma 7 では PrismaClient を直接インスタンス化するのではなく、
 * ドライバーアダプター (@prisma/adapter-pg) を渡す必要がある。
 * - Prisma 6 以前: new PrismaClient({ datasourceUrl: ... })
 * - Prisma 7 以降: new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
 *
 * NestJS のライフサイクルフック:
 * - onModuleInit: アプリ起動時に DB 接続を確立(初回クエリ遅延を避ける)
 * - onModuleDestroy: graceful shutdown 時にコネクションプールを閉じる
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly adapter: PrismaPg

  constructor() {
    const connectionString = process.env.DATABASE_URL ?? ''
    const adapter = new PrismaPg({ connectionString })
    super({ adapter })
    this.adapter = adapter
  }

  async onModuleInit(): Promise<void> {
    await this.$connect()
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
