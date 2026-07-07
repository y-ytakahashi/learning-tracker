'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { entriesApi, tagsApi, type Entry, type Tag } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { TagBadge } from '@/components/ui/TagBadge'
import { Button } from '@/components/ui/Button'
import { EntryForm, type EntryFormData } from '@/components/EntryForm'

export default function EntryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [entry, setEntry] = useState<Entry | null>(null)
  const [tags, setTags] = useState<Tag[]>([])
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = getToken()
    if (!token) return
    Promise.all([entriesApi.get(id, token), tagsApi.list(token)]).then(([e, t]) => {
      setEntry(e)
      setTags(t)
    })
  }, [id])

  async function handleUpdate(data: EntryFormData) {
    const token = getToken()
    if (!token || !entry) return
    setLoading(true)
    setError('')
    try {
      const updated = await entriesApi.update(entry.id, data, token)
      setEntry(updated)
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm('このエントリーを削除しますか？')) return
    const token = getToken()
    if (!token || !entry) return
    await entriesApi.delete(entry.id, token)
    router.push('/entries')
  }

  if (!entry) return <p className="text-center text-gray-400 py-12">読み込み中...</p>

  if (editing) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setEditing(false)}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← 戻る
          </button>
          <h1 className="text-2xl font-bold text-gray-900">編集</h1>
        </div>
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
            {error}
          </div>
        )}
        <EntryForm
          initialData={entry}
          tags={tags}
          onSubmit={handleUpdate}
          disabled={loading}
          submitLabel="更新する"
        />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/entries" className="text-sm text-gray-500 hover:text-gray-700">
          ← 一覧に戻る
        </Link>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            編集
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            削除
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-5">
        <h1 className="text-2xl font-bold text-gray-900">{entry.title}</h1>

        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>
            {new Date(entry.studiedAt).toLocaleDateString('ja-JP', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
          <span>{entry.durationMinutes}分</span>
        </div>

        {entry.entryTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {entry.entryTags.map((et) => (
              <TagBadge key={et.tag.id} tag={et.tag} />
            ))}
          </div>
        )}

        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-2">学習内容</h2>
          <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 rounded p-4 font-sans leading-relaxed">
            {entry.content}
          </pre>
        </div>

        {entry.problemFaced && (
          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-2">詰まったこと</h2>
            <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-amber-50 rounded p-4 font-sans leading-relaxed">
              {entry.problemFaced}
            </pre>
          </div>
        )}

        {entry.solution && (
          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-2">解決方法</h2>
            <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-green-50 rounded p-4 font-sans leading-relaxed">
              {entry.solution}
            </pre>
          </div>
        )}

        {entry.referenceLinks.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-2">参考リンク</h2>
            <ul className="space-y-1">
              {entry.referenceLinks.map((l) => (
                <li key={l.id}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:underline text-sm"
                  >
                    {l.label || l.url}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
