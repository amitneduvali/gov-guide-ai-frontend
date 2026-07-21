import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admin Dashboard | GovGuide AI',
  description: 'Admin dashboard for GovGuide AI',
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {children}
    </div>
  )
}
