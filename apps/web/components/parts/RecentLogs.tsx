'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { entriesApi, type Entry } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

export function RecentLogs() {
  const [entries, setEntries] = useState<Entry[]>([])

  useEffect(() => {
    entriesApi
      .list({ limit: 5 }, getToken() ?? undefined)
      .then((res) => setEntries(res.items))
      .catch(() => {})
  }, [])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">最近の学習ログ</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {entries.length === 0 ? (
          <p className="px-6 pb-6 text-xs text-muted-foreground">ログがありません</p>
        ) : (
          <ul>
            {entries.map((entry, i) => (
              <li key={entry.id}>
                {i > 0 && <Separator />}
                <Link
                  href={`/entries/${entry.id}`}
                  className="flex items-start justify-between gap-3 px-6 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{entry.title}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {entry.entryTags.map((et) => (
                        <Badge
                          key={et.tag.id}
                          style={{ backgroundColor: et.tag.color }}
                          className="text-white border-0 text-[10px] px-1.5 py-0"
                        >
                          {et.tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(entry.studiedAt).toLocaleDateString('ja-JP', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}