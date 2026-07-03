export class DashboardSummaryEntity {
  totalMinutes: number
  totalEntries: number
  streak: number
}

// measureOptimized() が返すタグの部分集合 (id/name/color のみ、TagEntity 全体ではない)
export class TagSummaryEntity {
  id: string
  name: string
  color: string
}

export class TimeByTagRowEntity {
  tag: TagSummaryEntity
  totalMinutes: number
}

export class TimeByTagPerfEntity {
  naiveMs: number
  optimizedMs: number
}

export class TimeByTagResponseEntity {
  data: TimeByTagRowEntity[]
  _perf: TimeByTagPerfEntity
}

export class TimeSeriesRowEntity {
  period: string
  totalMinutes: number
}
