'use client'

import { useState, useSyncExternalStore } from 'react'
import { Copy } from 'lucide-react'
import { ResetProgress } from '@/components/flashcards/ResetProgress'
import { copyText } from '@/components/flashcards/ShareButton'
import { StudySession, StudyToolbar } from '@/components/flashcards/StudySession'
import { commandFor, sourceUrl, type DeckCard, type Platform } from '@/lib/pstack-flashcard/deck'
import { EMPTY_PROGRESS, NEW_CARDS_PER_DAY, schedule } from '@/lib/pstack-flashcard/schedule'
import { progressStore } from '@/lib/pstack-flashcard/storage'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'claude', label: 'Claude Code' },
  { id: 'codex', label: 'Codex' },
]

export function Flashcards({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    progressStore.subscribe,
    progressStore.getSnapshot,
    progressStore.getServerSnapshot,
  )
  const [run, setRun] = useState(0)
  const platform = snapshot?.progress.platform ?? null

  const reset = () => {
    progressStore.update((progress) => ({ ...EMPTY_PROGRESS, platform: progress.platform }))
    setRun(run + 1)
  }

  return (
    <>
      {snapshot && platform ? (
        <StudySession
          key={run}
          store={progressStore}
          snapshot={snapshot}
          schedule={schedule}
          moreCards={NEW_CARDS_PER_DAY}
          controls={<PlatformSwitch platform={platform} />}
          tagOf={(card) => card.kind}
          renderQuestion={(card) => (
            <>
              <span>The skill for</span> {card.usage}
            </>
          )}
          renderAnswer={(card) => <Answer card={card} platform={platform} />}
        >
      {platform === 'codex' && (
            <p className="body-s muted">
              In Codex, the part before the colon is the plugin&apos;s installed name. With the community port{' '}
              <a
                className="text-link"
                href="https://github.com/Aqua-123/pstack-for-codex"
                target="_blank"
                rel="noopener noreferrer"
              >
                pstack-for-codex
              </a>
              , type $pstack-for-codex:poteto-mode.
            </p>
          )}
        </StudySession>
      ) : (
        <div aria-hidden="true">
          <StudyToolbar>
            <PlatformSwitch platform={null} />
          </StudyToolbar>
          <div className="flash-card" />
          <div className="flash-actions" />
        </div>
      )}
      <section className="flash-notes">
        {children}
        <ResetProgress onReset={reset} />
      </section>
    </>
  )
}

function PlatformSwitch({ platform }: { platform: Platform | null }) {
  return (
    <div className="segmented" role="group" aria-label="Show commands for">
      {PLATFORMS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          disabled={!platform}
          aria-pressed={platform === id}
          onClick={() => progressStore.update((progress) => ({ ...progress, platform: id }))}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

interface AnswerProps {
  card: DeckCard
  platform: Platform
}

function Answer({ card, platform }: AnswerProps) {
  const command = commandFor(card.name, platform)

  return (
    <div className="flash-answer">
      <div className="flash-command">
        <p tabIndex={-1} data-answer-focus>
          {command}
        </p>
        <button
          type="button"
          className="btn btn-icon btn-ghost-dark"
          aria-label="Copy command"
          onClick={() => copyText(command, 'Command copied')}
        >
          <Copy aria-hidden="true" />
        </button>
      </div>
      <p className="body-s">{card.description}</p>
      <div className="terminal">
        <pre>
          {command} {card.example}
        </pre>
      </div>
      {card.kind === 'principle' && (
        <p className="body-s muted">
          poteto-mode usually applies this for you. To steer a run, say &quot;{card.phrase}&quot;.
        </p>
      )}
      <a className="body-s text-link" href={sourceUrl(card.name)} target="_blank" rel="noopener noreferrer">
        Read the full skill on GitHub
      </a>
    </div>
  )
}
