'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { entriesApi, tagsApi, type Tag } from '@/lib/api'
import { getToken } from '@/lib/auth'
import { EntryForm, type EntryFormData } from '@/components/EntryForm'

export default function NewEntryPage() {
  const router = useRouter()
  const [tags, setTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = getToken()
    if (token) tagsApi.list(token).then(setTags)
  }, [])

  async function handleSubmit(data: EntryFormData) {
    const token = getToken()
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const entry = await entriesApi.create(data, token)
      router.push(`/entries/${entry.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '作成に失敗しました')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">新規学習ログ</h1>
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          {error}
        </div>
      )}
      <EntryForm tags={tags} onSubmit={handleSubmit} disabled={loading} submitLabel="作成する" />
    </div>
  )
}
