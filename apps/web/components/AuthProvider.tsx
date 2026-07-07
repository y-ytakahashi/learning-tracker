'use client'

import { useEffect } from 'react'
import { tryRestoreSession } from '@/lib/auth'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    tryRestoreSession()
  }, [])

  return <>{children}</>
}