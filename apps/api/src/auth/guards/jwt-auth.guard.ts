import { Injectable } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'

// 全 API ルートのデフォルト認証ガード。
// @UseGuards(JwtAuthGuard) をコントローラーまたはルートに付与して使う。
// AppModule で APP_GUARD として登録すればグローバルに適用できるが、
// 個人利用アプリのシンプルさを優先し、各コントローラーに明示的に付与する方針とする。
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
