import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead } from '@/components/PageHead'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <main className="gut page">
      <PageHead title="Page not found" lead="This page does not exist, or it has moved." />
      <Link href="/" className="btn btn-ink">Go to the home page</Link>
    </main>
  )
}
