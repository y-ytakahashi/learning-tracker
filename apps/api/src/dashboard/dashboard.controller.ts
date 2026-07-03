import { Controller, Get, Query, Request, UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { DashboardService } from './dashboard.service'
import { TimeSeriesQueryDto } from './dto/time-series-query.dto'
import {
  DashboardSummaryEntity,
  TimeByTagResponseEntity,
  TimeSeriesRowEntity,
} from './entities/dashboard.entity'

type AuthRequest = { user: { userId: string } }

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  getSummary(@Request() req: AuthRequest): Promise<DashboardSummaryEntity> {
    return this.dashboard.getSummary(req.user.userId)
  }

  @Get('time-by-tag')
  getTimeByTag(@Request() req: AuthRequest): Promise<TimeByTagResponseEntity> {
    return this.dashboard.getTimeByTag(req.user.userId)
  }

  @Get('time-series')
  getTimeSeries(
    @Request() req: AuthRequest,
    @Query() q: TimeSeriesQueryDto,
  ): Promise<TimeSeriesRowEntity[]> {
    return this.dashboard.getTimeSeries(req.user.userId, q.period ?? 'week')
  }
}
