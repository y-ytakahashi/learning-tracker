import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateTagDto } from './dto/create-tag.dto'
import { UpdateTagDto } from './dto/update-tag.dto'

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.tag.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    })
  }

  async create(userId: string, dto: CreateTagDto) {
    try {
      return await this.prisma.tag.create({
        data: { ...dto, userId },
      })
    } catch {
      throw new ConflictException(`Tag "${dto.name}" already exists`)
    }
  }

  async update(userId: string, id: string, dto: UpdateTagDto) {
    await this.ensureOwner(userId, id)
    try {
      return await this.prisma.tag.update({ where: { id }, data: dto })
    } catch {
      throw new ConflictException(`Tag name already exists`)
    }
  }

  async remove(userId: string, id: string) {
    await this.ensureOwner(userId, id)
    await this.prisma.tag.delete({ where: { id } })
    return { message: 'Tag deleted' }
  }

  private async ensureOwner(userId: string, id: string) {
    const tag = await this.prisma.tag.findFirst({ where: { id, userId } })
    if (!tag) throw new NotFoundException(`Tag ${id} not found`)
  }
}
