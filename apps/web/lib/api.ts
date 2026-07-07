// API クライアント: Server/Client Components 両方から使えるユーティリティ
// Server Components では Authorization ヘッダーを Cookie から注入する。
// Client Components では Zustand ストア (stores/authStore) のトークンを使う。
// accessToken は localStorage に保存しない（XSS 対策）。
//
// 型は apps/api の OpenAPI スキーマ (apps/api/openapi.json) から生成される
// components["schemas"][...] を参照する。バックエンドのレスポンス形状が変わると
// `npm run generate:api-types` の再生成を通じてここの型もビルドエラーとして検知される。

import type { components } from './api-schema.generated'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export type TokenPair = components['schemas']['TokenPairEntity']

// Server Components 用: Cookie からトークンを取得するフォールバック
function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  // Zustand ストアからの取得は auth.ts の getToken() 経由で行う。
  // ここでは apiFetch の token 引数未指定時の最終フォールバックとして Cookie を読む。
  const match = document.cookie.match(/(?:^|;\s*)accessToken=([^;]+)/)
  return match ? match[1] : null
}

export function saveTokens(tokens: TokenPair) {
  // accessToken は localStorage に保存しない（XSS 対策）
  localStorage.setItem('refreshToken', tokens.refreshToken)
  // Server Components が cookies() で読めるよう Cookie にも保存する（max-age は 15m）
  document.cookie = `accessToken=${tokens.accessToken}; path=/; SameSite=Lax; max-age=900`
}

export function clearTokens() {
  localStorage.removeItem('refreshToken')
  document.cookie = 'accessToken=; path=/; max-age=0'
}

export function getEmailFromToken(token: string): string | null {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(Buffer.from(b64, 'base64').toString()) as { email?: string }
    return payload.email ?? null
  } catch {
    return null
  }
}

type FetchOptions = RequestInit & { token?: string }

async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...init } = options
  const authToken = token ?? getAccessToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: ['Unknown error'] }))
    throw new ApiError(res.status, err.message?.[0] ?? 'Request failed')
  }

  return res.json() as Promise<T>
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

// --- Auth ---
export const authApi = {
  signup: (email: string, password: string) =>
    apiFetch<TokenPair>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    apiFetch<TokenPair>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  refresh: (refreshToken: string) =>
    apiFetch<TokenPair>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
}

// --- Entries ---
export type Tag = components['schemas']['TagEntity']
export type ReferenceLink = components['schemas']['ReferenceLinkEntity']
export type Entry = components['schemas']['EntryEntity']
export type PaginatedEntries = components['schemas']['PaginatedEntriesEntity']
export type MessageResponse = components['schemas']['MessageResponseEntity']

export type CreateEntryInput = components['schemas']['CreateEntryDto']
export type UpdateEntryInput = components['schemas']['UpdateEntryDto']

export type EntryQuery = {
  page?: number
  limit?: number
  q?: string
  tagIds?: string[]
  from?: string
  to?: string
}

export const entriesApi = {
  list: (query: EntryQuery = {}, token?: string) => {
    const params = new URLSearchParams()
    if (query.page) params.set('page', String(query.page))
    if (query.limit) params.set('limit', String(query.limit))
    if (query.q) params.set('q', query.q)
    query.tagIds?.forEach((id) => params.append('tagIds[]', id))
    if (query.from) params.set('from', query.from)
    if (query.to) params.set('to', query.to)
    return apiFetch<PaginatedEntries>(`/entries?${params}`, { token })
  },
  get: (id: string, token?: string) => apiFetch<Entry>(`/entries/${id}`, { token }),
  create: (data: CreateEntryInput, token?: string) =>
    apiFetch<Entry>('/entries', {
      method: 'POST',
      body: JSON.stringify(data),
      token,
    }),
  update: (id: string, data: UpdateEntryInput, token?: string) =>
    apiFetch<Entry>(`/entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      token,
    }),
  delete: (id: string, token?: string) =>
    apiFetch<MessageResponse>(`/entries/${id}`, {
      method: 'DELETE',
      token,
    }),
}

// --- Tags ---
export type CreateTagInput = components['schemas']['CreateTagDto']
export type UpdateTagInput = components['schemas']['UpdateTagDto']

export const tagsApi = {
  list: (token?: string) => apiFetch<Tag[]>('/tags', { token }),
  create: (data: CreateTagInput, token?: string) =>
    apiFetch<Tag>('/tags', { method: 'POST', body: JSON.stringify(data), token }),
  update: (id: string, data: UpdateTagInput, token?: string) =>
    apiFetch<Tag>(`/tags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      token,
    }),
  delete: (id: string, token?: string) =>
    apiFetch<MessageResponse>(`/tags/${id}`, {
      method: 'DELETE',
      token,
    }),
}

// --- Dashboard ---
export type DashboardSummary = components['schemas']['DashboardSummaryEntity']
export type TimeByTagRow = components['schemas']['TimeByTagRowEntity']
export type TimeByTagResponse = components['schemas']['TimeByTagResponseEntity']
export type TimeSeriesRow = components['schemas']['TimeSeriesRowEntity']

export const dashboardApi = {
  summary: (token?: string) => apiFetch<DashboardSummary>('/dashboard/summary', { token }),
  timeByTag: (token?: string) => apiFetch<TimeByTagResponse>('/dashboard/time-by-tag', { token }),
  timeSeries: (period: 'week' | 'month' = 'week', token?: string) =>
    apiFetch<TimeSeriesRow[]>(`/dashboard/time-series?period=${period}`, { token }),
}
