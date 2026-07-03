import { Global, Module } from '@nestjs/common'
import { PrismaService } from './prisma.service'

// @Global() にすることで各ドメインモジュールでの imports 記述を省略できる。
// 全モジュールから利用される横断的関心事のため Global が適切。
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
