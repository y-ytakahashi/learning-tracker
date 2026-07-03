'use client'

import { saveTokens, clearTokens, authApi } from './api'

export async function login(email: string, password: string): Promise<void> {
  const tokens = await authApi.login(email, password)
  saveTokens(tokens)
}

export async function signup(email: string, password: string): Promise<void> {
  const tokens = await authApi.signup(email, password)
  saveTokens(tokens)
}

export function logout(): void {
  clearTokens()
  window.location.href = '/login'
}

export function getToken(): string | null {
  return localStorage.getItem('accessToken')
}

export function isLoggedIn(): boolean {
  return !!getToken()
}

export function getUserEmail(): string | null {
  const token = getToken()
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return (payload.email as string) ?? null
  } catch {
    return null
  }
}
