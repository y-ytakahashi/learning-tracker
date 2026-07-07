'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { entriesApi, tagsApi, type Entry, type Tag, type EntryQuery } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { TagBadge } from '@/components/ui/TagBadge'
import { Button } from '@/components/ui/Button'

export default function EntriesPage() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)

  const [q, setQ] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const fetchEntries = useCallback(
    async (query: EntryQuery = {}) => {
      const token = getToken()
      if (!token) return
      setLoading(true)
      try {
        const res = await entriesApi.list(
          {
            page,
            ...query,
            q: q || undefined,
            tagIds: selectedTags.length ? selectedTags : undefined,
            from: from || undefined,
            to: to || undefined,
          },
          token,
        )
        setEntries(res.items)
        setTotal(res.total)
        setTotalPages(res.totalPages)
      } finally {
        setLoading(false)
      }
    },
    [page, q, selectedTags, from, to],
  )

  useEffect(() => {
    tagsApi.list(getToken() ?? undefined).then(setTags)
  }, [])

  useEffect(() => {
    fetchEntries()
  }, [fetchEntries])

  function toggleTag(id: string) {
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]))
    setPage(1)
  }

  async function handleDelete(id: string) {
    if (!confirm('このエントリーを削除しますか？')) return
    const token = getToken()
    if (!token) return
    await entriesApi.delete(id, token)
    fetchEntries()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          学習ログ
          <span className="ml-2 text-sm font-normal text-gray-500">{total}件</span>
        </h1>
        <Link href="/entries/new">
          <Button>+ 新規追加</Button>
        </Link>
      </div>

      {/* 検索・フィルター */}
      <div className="bg-white rounded-lg shadow p-4 space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="キーワード検索..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(1)
            }}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
          <span className="self-center text-gray-400">〜</span>
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(1)
            }}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button
              key={t.id}
              onClick={() => toggleTag(t.id)}
              className={`px-2 py-1 rounded text-xs font-medium transition-opacity ${
                selectedTags.includes(t.id) ? 'opacity-100' : 'opacity-40'
              }`}
              style={{ backgroundColor: t.color, color: 'white' }}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* エントリー一覧 */}
      {loading ? (
        <p className="text-center text-gray-400 py-12">読み込み中...</p>
      ) : entries.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p>エントリーがありません</p>
          <Link href="/entries/new" className="text-indigo-600 hover:underline mt-2 block">
            最初の学習ログを追加する
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div key={entry.id} className="bg-white rounded-lg shadow p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/entries/${entry.id}`}
                    className="text-lg font-semibold text-gray-900 hover:text-indigo-600 line-clamp-1"
                  >
                    {entry.title}
                  </Link>
                  <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                    <span>{new Date(entry.studiedAt).toLocaleDateString('ja-JP')}</span>
                    <span>{entry.durationMinutes}分</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/entries/${entry.id}`}>
                    <Button variant="secondary" className="text-xs px-3 py-1">
                      詳細
                    </Button>
                  </Link>
                  <Button
                    variant="destructive"
                    className="text-xs px-3 py-1"
                    onClick={() => handleDelete(entry.id)}
                  >
                    削除
                  </Button>
                </div>
              </div>
              {entry.entryTags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {entry.entryTags.map((et) => (
                    <TagBadge key={et.tag.id} tag={et.tag} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            前へ
          </Button>
          <span className="self-center text-sm text-gray-600">
            {page} / {totalPages}
          </span>
          <Button
            variant="secondary"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            次へ
          </Button>
        </div>
      )}
    </div>
  )
}
