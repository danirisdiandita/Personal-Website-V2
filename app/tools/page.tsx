import type { Metadata } from 'next'
import { PageHead } from '@/components/PageHead'
import { StoryCard } from '@/components/StoryCard'

const description = 'Small tools I build for everyday work.'

const tools = [
  {
    href: '/tools/working-timezone',
    tag: 'Time',
    title: 'Working timezone',
    body: 'Check working hours across timezones.',
  },
  {
    href: '/tools/pstack-flashcard',
    tag: 'Learning',
    title: 'PStack Flashcard',
    body: 'Learn the pstack skills for Claude Code and Codex with spaced repetition.',
  },
  {
    href: '/tools/ml-flashcard',
    tag: 'Learning',
    title: 'ML Flashcard',
    body: 'Rehearse for a machine learning interview, with formulas, derivations and code.',
  },
]

export const metadata: Metadata = { title: 'Tools', description }

export default function ToolsPage() {
  return (
    <main className="gut page">
      <PageHead title="Tools" lead={description} />
      <div className="story-grid">
        {tools.map((tool, index) => (
          <StoryCard key={tool.href} {...tool} index={index} heading="h2" />
        ))}
      </div>
    </main>
  )
}
