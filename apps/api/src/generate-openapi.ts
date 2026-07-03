import { Test } from '@nestjs/testing'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { writeFileSync } from 'fs'
import { AppModule } from './app.module'
import { PrismaService } from './prisma/prisma.service'

// PrismaService をダミーに差し替え、DB 接続なしでルート/DTOメタデータのみから
// OpenAPI ドキュメントを生成する (SwaggerModule はサービスの実処理を呼び出さない)
async function generate() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile()

  const app = moduleRef.createNestApplication()
  await app.init()

  const config = new DocumentBuilder()
    .setTitle('Learning Tracker API')
    .setVersion('1.0')
    .addBearerAuth()
    .build()
  const document = SwaggerModule.createDocument(app, config)

  writeFileSync('openapi.json', JSON.stringify(document, null, 2))
  console.log('Wrote openapi.json')

  await app.close()
}

generate()
