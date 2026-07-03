import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { EntriesService } from './entries.service'
import { CreateEntryDto } from './dto/create-entry.dto'
import { UpdateEntryDto } from './dto/update-entry.dto'
import { QueryEntryDto } from './dto/query-entry.dto'
import { EntryEntity } from './entities/entry.entity'
import { PaginatedEntriesEntity } from './entities/paginated-entries.entity'
import { MessageResponseEntity } from '../common/entities/message-response.entity'

type AuthRequest = { user: { userId: string } }

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntriesController {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  findAll(
    @Request() req: AuthRequest,
    @Query() query: QueryEntryDto,
  ): Promise<PaginatedEntriesEntity> {
    return this.entries.findAll(req.user.userId, query)
  }

  @Get(':id')
  findOne(@Request() req: AuthRequest, @Param('id') id: string): Promise<EntryEntity> {
    return this.entries.findOne(req.user.userId, id)
  }

  @Post()
  create(@Request() req: AuthRequest, @Body() dto: CreateEntryDto): Promise<EntryEntity> {
    return this.entries.create(req.user.userId, dto)
  }

  @Patch(':id')
  update(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdateEntryDto,
  ): Promise<EntryEntity> {
    return this.entries.update(req.user.userId, id, dto)
  }

  @Delete(':id')
  remove(@Request() req: AuthRequest, @Param('id') id: string): Promise<MessageResponseEntity> {
    return this.entries.remove(req.user.userId, id)
  }
}
