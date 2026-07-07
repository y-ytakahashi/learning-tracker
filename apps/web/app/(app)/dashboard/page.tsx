import { PomodoroTimer } from '@/components/parts/PomodoroTimer'
import { TagList } from '@/components/parts/TagList'
import { RecentLogs } from '@/components/parts/RecentLogs'

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <PomodoroTimer />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TagList />
        <RecentLogs />
      </div>
    </div>
  )
}