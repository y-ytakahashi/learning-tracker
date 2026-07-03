import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { EntriesModule } from './entries/entries.module'
import { TagsModule } from './tags/tags.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { AdminModule } from './admin/admin.module'
// APIの動作を確認する
import { HelloModule } from './hello/hello.module'

@Module({
  imports: [
    // ConfigModule を isGlobal にすることで各モジュールで ConfigService が使える。
    // .env はモノレポルートに置いているため envFilePath で明示的に指定する。
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    PrismaModule,
    AuthModule,
    EntriesModule,
    TagsModule,
    DashboardModule,
    AdminModule,
    // 自分で実装したhello module
    HelloModule,
  ],
})
export class AppModule {}
