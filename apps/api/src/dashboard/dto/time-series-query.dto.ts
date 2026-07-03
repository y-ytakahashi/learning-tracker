import { ApiProperty } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'

export class TimeSeriesQueryDto {
  @IsOptional()
  @IsIn(['week', 'month'])
  @ApiProperty({ enum: ['week', 'month'], required: false, default: 'week' })
  period?: 'week' | 'month' = 'week'
}
