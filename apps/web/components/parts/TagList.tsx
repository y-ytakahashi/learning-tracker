'use client'

import { useEffect, useState } from 'react'
import { tagsApi, type Tag } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function TagList() {
  const [tags, setTags] = useState<Tag[]>([])

  useEffect(() => {
    tagsApi.list(getToken() ?? undefined).then(setTags).catch(() => {})
  }, [])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">タグ</CardTitle>
      </CardHeader>
      <CardContent>
        {tags.length === 0 ? (
          <p className="text-xs text-muted-foreground">タグがありません</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge
                key={tag.id}
                style={{ backgroundColor: tag.color }}
                className="text-white border-0"
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}