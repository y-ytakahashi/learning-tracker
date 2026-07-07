'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/card'

const DURATIONS = { work: 25 * 60, break: 5 * 60 } as const
type Phase = keyof typeof DURATIONS

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function PomodoroTimer() {
  const [phase, setPhase] = useState<Phase>('work')
  const [timeLeft, setTimeLeft] = useState(DURATIONS.work)
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    if (!isRunning) return
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000)
    return () => clearInterval(id)
  }, [isRunning])

  useEffect(() => {
    if (timeLeft > 0) return
    setIsRunning(false)
    const next: Phase = phase === 'work' ? 'break' : 'work'
    setPhase(next)
    setTimeLeft(DURATIONS[next])
  }, [timeLeft, phase])

  const reset = () => {
    setIsRunning(false)
    setPhase('work')
    setTimeLeft(DURATIONS.work)
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-6 py-8">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          {phase === 'work' ? '作業中' : '休憩中'}
        </p>
        <p className="text-7xl font-mono font-bold tabular-nums">{fmt(timeLeft)}</p>
        <div className="flex gap-3">
          <Button onClick={() => setIsRunning((r) => !r)} className="w-24">
            {isRunning ? '停止' : '開始'}
          </Button>
          <Button variant="outline" onClick={reset} className="w-24">
            リセット
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}