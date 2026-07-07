'use client'

import { useEffect, useState } from 'react'
import { tagsApi, type Tag } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { TagBadge } from '@/components/ui/TagBadge'
import { Button } from '@/components/ui/Button'

const PRESET_COLORS = [
  '#6B7280',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#000000',
  '#E0234E',
  '#FF2D20',
  '#339933',
  '#3178C6',
  '#4169E1',
]

export default function TagsPage() {
  const [tags, setTags] = useState<Tag[]>([])
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#6B7280')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function getTokenOrThrow() {
    const t = getToken()
    if (!t) throw new Error('Not authenticated')
    return t
  }

  async function refresh() {
    const tags = await tagsApi.list(getToken() ?? undefined)
    setTags(tags)
  }

  useEffect(() => {
    refresh()
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setLoading(true)
    setError('')
    try {
      await tagsApi.create({ name: newName, color: newColor }, getTokenOrThrow())
      setNewName('')
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : '作成に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdate(id: string) {
    setLoading(true)
    setError('')
    try {
      await tagsApi.update(id, { name: editName, color: editColor }, getTokenOrThrow())
      setEditingId(null)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('このタグを削除しますか？')) return
    await tagsApi.delete(id, getTokenOrThrow())
    await refresh()
  }

  function startEdit(tag: Tag) {
    setEditingId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">タグ管理</h1>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          {error}
        </div>
      )}

      {/* 新規作成 */}
      <div className="bg-white rounded-lg shadow p-5">
        <h2 className="text-base font-semibold text-gray-800 mb-3">新規タグ</h2>
        <form onSubmit={handleCreate} className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">名前</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="タグ名"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">色</label>
            <div className="flex gap-1.5 flex-wrap max-w-[200px]">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    newColor === c ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <Button type="submit" disabled={loading}>
            作成
          </Button>
        </form>
      </div>

      {/* タグ一覧 */}
      <div className="bg-white rounded-lg shadow divide-y">
        {tags.length === 0 ? (
          <p className="p-6 text-center text-gray-500 text-sm">タグがありません</p>
        ) : (
          tags.map((tag) =>
            editingId === tag.id ? (
              <div key={tag.id} className="p-4 flex gap-3 items-end">
                <div className="flex-1">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex gap-1.5 flex-wrap max-w-[160px]">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEditColor(c)}
                      className={`w-5 h-5 rounded-full transition-transform ${
                        editColor === c ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <Button
                  onClick={() => handleUpdate(tag.id)}
                  disabled={loading}
                  className="text-xs px-3 py-1"
                >
                  保存
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setEditingId(null)}
                  className="text-xs px-3 py-1"
                >
                  キャンセル
                </Button>
              </div>
            ) : (
              <div key={tag.id} className="p-4 flex items-center justify-between">
                <TagBadge tag={tag} />
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => startEdit(tag)}
                    className="text-xs px-3 py-1"
                  >
                    編集
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDelete(tag.id)}
                    className="text-xs px-3 py-1"
                  >
                    削除
                  </Button>
                </div>
              </div>
            ),
          )
        )}
      </div>
    </div>
  )
}
