import type { Metadata } from 'next'
import { PageHead } from '@/components/PageHead'
import { TimezoneConverter } from './TimezoneConverter'

const description = 'Convert a working window between timezones, including DST-aware aliases.'

export const metadata: Metadata = { title: 'Working timezone', description }

export default function WorkingTimezonePage() {
  return (
    <main className="gut page">
      <PageHead title="Working timezone" lead={description} back={{ href: '/tools', label: 'All tools' }} />
      <TimezoneConverter />
    </main>
  )
}
