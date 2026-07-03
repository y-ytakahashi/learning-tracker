import {
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator'
import { Type } from 'class-transformer'

class ReferenceLinkDto {
  @IsUrl()
  url: string

  @IsOptional()
  @IsString()
  label?: string
}

export class CreateEntryDto {
  @IsString()
  title: string

  @IsString()
  content: string

  @IsOptional()
  @IsString()
  problemFaced?: string

  @IsOptional()
  @IsString()
  solution?: string

  @IsInt()
  @Min(1)
  durationMinutes: number

  @IsDateString()
  studiedAt: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[]

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReferenceLinkDto)
  referenceLinks?: ReferenceLinkDto[]
}
