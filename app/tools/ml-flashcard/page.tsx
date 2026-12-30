import type { Metadata, Viewport } from 'next'
import { PACES } from '@/lib/ml-flashcard/schedule'
import { ShareButton } from '@/components/flashcards/ShareButton'
import { Flashcards } from './Flashcards'

const title = 'ML Flashcard'
const description =
  'Practise for a machine learning engineer interview with spaced repetition: concepts, formulas, derivations, code review and coding. No account needed.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: 'website', title, description },
  twitter: { card: 'summary', title, description },
}

export const viewport: Viewport = { viewportFit: 'cover' }

export default function MlFlashcardPage() {
  return (
    <main className="gut flash-page ml-flash">
      <header className="flash-head">
        <div>
          <h1 className="display-m">{title}</h1>
          <p className="body-s muted">Rehearse for an ML engineer interview.</p>
        </div>
        <ShareButton title={title} />
      </header>
      <Flashcards>
        <h2 className="display-s">How it works</h2>
        <p className="body-s">
          Answer out loud or on paper first, then show the answer. Press Again if you got it wrong, Hard or Good if
          you got it, and Easy if it took no effort. An algorithm called FSRS uses your rating to choose when you see
          the card again.
        </p>
        <p className="body-s">
          <strong>Test soon</strong> gives you {PACES.sprint.newCardsPerDay} new cards a day and brings every card back within a day.{' '}
          <strong>Long term</strong> gives you {PACES.steady.newCardsPerDay} new cards a day and lets the gaps grow, so you remember for months.
        </p>
        <p className="body-s">
          For coding cards, write the function in your editor and run the tests before you look.
        </p>
        <p className="body-s">
          Your progress stays in this browser. Nothing is sent to a server, and clearing your site data deletes it.
        </p>
      </Flashcards>
    </main>
  )
}
