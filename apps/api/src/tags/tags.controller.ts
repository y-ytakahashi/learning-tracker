import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { TagsService } from './tags.service'
import { CreateTagDto } from './dto/create-tag.dto'
import { UpdateTagDto } from './dto/update-tag.dto'
import { TagEntity } from './entities/tag.entity'
import { MessageResponseEntity } from '../common/entities/message-response.entity'

type AuthRequest = { user: { userId: string } }

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  findAll(@Request() req: AuthRequest): Promise<TagEntity[]> {
    return this.tags.findAll(req.user.userId)
  }

  @Post()
  create(@Request() req: AuthRequest, @Body() dto: CreateTagDto): Promise<TagEntity> {
    return this.tags.create(req.user.userId, dto)
  }

  @Patch(':id')
  update(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTagDto,
  ): Promise<TagEntity> {
    return this.tags.update(req.user.userId, id, dto)
  }

  @Delete(':id')
  remove(@Request() req: AuthRequest, @Param('id') id: string): Promise<MessageResponseEntity> {
    return this.tags.remove(req.user.userId, id)
  }
}
