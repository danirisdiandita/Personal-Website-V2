import type { Metadata } from 'next'
import { PageHead } from '@/components/PageHead'
import { StoryCard } from '@/components/StoryCard'

const description = 'Small tools I build for everyday work.'

export const metadata: Metadata = { title: 'Tools', description }

export default function ToolsPage() {
  return (
    <main className="gut page">
      <PageHead title="Tools" lead={description} />
      <StoryCard
        href="/tools/working-timezone"
        index={0}
        tag="Time"
        title="Working timezone"
        body="Check working hours across timezones."
        heading="h2"
      />
    </main>
  )
}
