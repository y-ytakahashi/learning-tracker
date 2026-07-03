import { Controller, Get } from '@nestjs/common'
import { HelloService } from './hello.service'

@Controller()
@Controller('hello')
export class HelloController {
  constructor(private readonly appService: HelloService) {}

  @Get('/hello')
  getHello(): string {
    return this.appService.getHello()
  }
}
