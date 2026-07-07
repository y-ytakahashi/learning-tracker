// (app) グループ: 認証が必要なページの共通レイアウト
// ナビバーを持つ内側レイアウトとして分離することで、
// /login / /signup はナビバーなしのシンプルなレイアウトを持てる。

import { Navbar } from '@/components/Navbar'
import { AuthProvider } from '@/components/AuthProvider'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </AuthProvider>
  )
}
