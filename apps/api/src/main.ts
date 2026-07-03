import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { AllExceptionsFilter } from './common/filters/http-exception.filter'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  // 開発時のみ Swagger UI を提供する (コード生成のソースは generate-openapi.ts の openapi.json)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Learning Tracker API')
      .setVersion('1.0')
      .addBearerAuth()
      .build()
    const document = SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('api-docs', app, document)
  }

  // グローバルバリデーションパイプ
  // whitelist: DTO に定義されていないプロパティを自動で除去する
  // transform: クエリパラメーターの型変換 (string → number など) を行う
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  // グローバルエラーフィルター: { statusCode, message, error } 形式で統一
  app.useGlobalFilters(new AllExceptionsFilter())

  // CORS: Next.js からのリクエストを許可
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  })

  const port = process.env.API_PORT ?? 3001
  await app.listen(port)
  console.log(`API is running on http://localhost:${port}`)
}
bootstrap()
