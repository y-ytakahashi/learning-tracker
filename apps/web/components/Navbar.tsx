'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { logout, getUserEmail } from '@/lib/auth'

const links = [
  { href: '/', label: 'ダッシュボード' },
  { href: '/entries', label: '学習ログ' },
  { href: '/tags', label: 'タグ' },
]

export function Navbar() {
  const pathname = usePathname()
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    setEmail(getUserEmail())
  }, [])

  return (
    <nav className="bg-indigo-700 text-white">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-6">
        <span className="font-bold text-lg">学習トラッカー</span>
        <div className="flex gap-4 flex-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm hover:text-indigo-200 transition-colors ${
                pathname === l.href ? 'border-b-2 border-white font-semibold' : ''
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-4">
          {email && <span className="text-sm text-indigo-200 hidden sm:block">{email}</span>}
          <button onClick={logout} className="text-sm hover:text-indigo-200 transition-colors">
            ログアウト
          </button>
        </div>
      </div>
    </nav>
  )
}
