// (app) グループ: 認証が必要なページの共通レイアウト
// ナビバーを持つ内側レイアウトとして分離することで、
// /login / /signup はナビバーなしのシンプルなレイアウトを持てる。

import { Navbar } from '@/components/Navbar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </>
  )
}
