import type { Metadata, Viewport } from 'next'
import { ShareButton } from '@/components/flashcards/ShareButton'
import { Flashcards } from './Flashcards'

const title = 'PStack Flashcard'
const description =
  'Learn the pstack skills for Claude Code and Codex with flashcards that come back just before you forget them. No account needed.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: 'website', title, description },
  twitter: { card: 'summary', title, description },
}

export const viewport: Viewport = { viewportFit: 'cover' }

export default function PStackFlashcardPage() {
  return (
    <main className="gut flash-page">
      <header className="flash-head">
        <div>
          <h1 className="display-m">{title}</h1>
          <p className="body-s muted">Learn every pstack skill by heart.</p>
        </div>
        <ShareButton title={title} />
      </header>
      <Flashcards>
        <h2 className="display-s">How it works</h2>
        <p className="body-s">
          Read the front, recall the command, then check the answer. Press Again if you forgot it, Hard or Good if
          you got it, and Easy if it took no effort. An algorithm called FSRS uses your rating to choose when you
          see the card again.
        </p>
        <p className="body-s">
          Your progress stays in this browser. Nothing is sent to a server, and clearing your site data deletes it.
        </p>
        <p className="body-s muted">
          This is an unofficial study aid. The skills are from{' '}
          <a
            className="text-link"
            href="https://github.com/cursor/plugins/tree/main/pstack"
            target="_blank"
            rel="noopener noreferrer"
          >
            pstack
          </a>{' '}
          by Lauren Tan, under the MIT License.
        </p>
      </Flashcards>
    </main>
  )
}
