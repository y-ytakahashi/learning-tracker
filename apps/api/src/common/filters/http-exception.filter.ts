import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common'
import { Request, Response } from 'express'

// API エラーを統一フォーマット { statusCode, message, error } で返すグローバルフィルター
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR

    const message = exception instanceof HttpException ? exception.message : 'Internal server error'

    const errorResponse = exception instanceof HttpException ? exception.getResponse() : null

    const detail =
      errorResponse && typeof errorResponse === 'object'
        ? (errorResponse as Record<string, unknown>)['message']
        : message

    response.status(status).json({
      statusCode: status,
      message: Array.isArray(detail) ? detail : [detail],
      error: exception instanceof HttpException ? exception.name : 'Error',
      path: request.url,
      timestamp: new Date().toISOString(),
    })
  }
}
