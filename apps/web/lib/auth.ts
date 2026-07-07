'use client'

import { saveTokens, clearTokens, authApi, getEmailFromToken } from './api'
import { useAuthStore } from '@/stores/authStore'

export async function login(email: string, password: string): Promise<void> {
  const tokens = await authApi.login(email, password)
  saveTokens(tokens)
  const resolvedEmail = getEmailFromToken(tokens.accessToken) ?? email
  useAuthStore.getState().setAuth(tokens.accessToken, resolvedEmail)
}

export async function signup(email: string, password: string): Promise<void> {
  const tokens = await authApi.signup(email, password)
  saveTokens(tokens)
  const resolvedEmail = getEmailFromToken(tokens.accessToken) ?? email
  useAuthStore.getState().setAuth(tokens.accessToken, resolvedEmail)
}

export function logout(): void {
  clearTokens()
  useAuthStore.getState().clearAuth()
  window.location.href = '/login'
}

// ストアから accessToken を取得（Client Components 用）
export function getToken(): string | null {
  return useAuthStore.getState().accessToken
}

// ページリロード時に refreshToken でセッションを復元する
export async function tryRestoreSession(): Promise<void> {
  const refreshToken = localStorage.getItem('refreshToken')
  if (!refreshToken) return
  try {
    const tokens = await authApi.refresh(refreshToken)
    saveTokens(tokens)
    const email = getEmailFromToken(tokens.accessToken) ?? ''
    useAuthStore.getState().setAuth(tokens.accessToken, email)
  } catch {
    // refreshToken が無効な場合はクリアしてログイン画面へ
    clearTokens()
    useAuthStore.getState().clearAuth()
  }
}

export function getUserEmail(): string | null {
  return useAuthStore.getState().email
}