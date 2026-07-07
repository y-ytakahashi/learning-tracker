'use client'

import { useState } from 'react'
import type { Entry, Tag } from '@/lib/api'
import { TagBadge } from './ui/TagBadge'
import { Button } from './ui/Button'

export type EntryFormData = {
  title: string
  content: string
  problemFaced: string
  solution: string
  durationMinutes: number
  studiedAt: string
  tagIds: string[]
  referenceLinks: Array<{ url: string; label: string }>
}

type Props = {
  initialData?: Partial<Entry>
  tags: Tag[]
  onSubmit: (data: EntryFormData) => Promise<void>
  disabled?: boolean
  submitLabel?: string
}

export function EntryForm({ initialData, tags, onSubmit, disabled, submitLabel = '保存' }: Props) {
  const [title, setTitle] = useState(initialData?.title ?? '')
  const [content, setContent] = useState(initialData?.content ?? '')
  const [problemFaced, setProblemFaced] = useState(initialData?.problemFaced ?? '')
  const [solution, setSolution] = useState(initialData?.solution ?? '')
  const [durationMinutes, setDurationMinutes] = useState(initialData?.durationMinutes ?? 60)
  const [studiedAt, setStudiedAt] = useState(
    initialData?.studiedAt
      ? new Date(initialData.studiedAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  )
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
    initialData?.entryTags?.map((et) => et.tag.id) ?? [],
  )
  const [links, setLinks] = useState<Array<{ url: string; label: string }>>(
    initialData?.referenceLinks?.map((l) => ({
      url: l.url,
      label: l.label ?? '',
    })) ?? [],
  )

  function toggleTag(id: string) {
    setSelectedTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]))
  }

  function addLink() {
    setLinks((prev) => [...prev, { url: '', label: '' }])
  }

  function updateLink(i: number, field: 'url' | 'label', value: string) {
    setLinks((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: value } : l)))
  }

  function removeLink(i: number) {
    setLinks((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const data: EntryFormData = {
      title,
      content,
      problemFaced,
      solution,
      durationMinutes,
      studiedAt,
      tagIds: selectedTagIds,
      referenceLinks: links.filter((l) => l.url),
    }
    await onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-lg shadow p-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          タイトル <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            学習日 <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={studiedAt}
            onChange={(e) => setStudiedAt(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            学習時間 (分) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            min={1}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          学習内容 (Markdown) <span className="text-red-500">*</span>
        </label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          rows={6}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">詰まったこと</label>
        <textarea
          value={problemFaced}
          onChange={(e) => setProblemFaced(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">解決方法</label>
        <textarea
          value={solution}
          onChange={(e) => setSolution(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">タグ</label>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTag(t.id)}
              className={`transition-opacity ${
                selectedTagIds.includes(t.id) ? 'opacity-100' : 'opacity-30'
              }`}
            >
              <TagBadge tag={t} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">参考リンク</label>
          <button
            type="button"
            onClick={addLink}
            className="text-xs text-indigo-600 hover:underline"
          >
            + 追加
          </button>
        </div>
        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="url"
                placeholder="URL"
                value={link.url}
                onChange={(e) => updateLink(i, 'url', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                placeholder="ラベル (任意)"
                value={link.label}
                onChange={(e) => updateLink(i, 'label', e.target.value)}
                className="w-40 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => removeLink(i)}
                className="text-red-500 hover:text-red-700 px-2"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
