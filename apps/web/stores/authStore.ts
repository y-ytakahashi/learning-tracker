import { create } from 'zustand'

type AuthState = {
  accessToken: string | null
  email: string | null
  isAuthenticated: boolean
  setAuth: (accessToken: string, email: string) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  email: null,
  isAuthenticated: false,
  setAuth: (accessToken, email) => set({ accessToken, email, isAuthenticated: true }),
  clearAuth: () => set({ accessToken: null, email: null, isAuthenticated: false }),
}))