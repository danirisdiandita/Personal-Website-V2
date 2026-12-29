'use client'

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { Copy, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { commandFor, sourceUrl, type DeckCard, type Platform } from '@/lib/pstack-flashcard/deck'
import {
  allowMoreNewCards,
  EMPTY_PROGRESS,
  NEW_CARDS_PER_DAY,
  nextCard,
  previewIntervals,
  rate,
  stats,
  type Progress,
  type RatingName,
  type Stats,
} from '@/lib/pstack-flashcard/schedule'
import { progressStore, type Snapshot } from '@/lib/pstack-flashcard/storage'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'claude', label: 'Claude Code' },
  { id: 'codex', label: 'Codex' },
]

const RATINGS: { id: RatingName; label: string }[] = [
  { id: 'again', label: 'Again' },
  { id: 'hard', label: 'Hard' },
  { id: 'good', label: 'Good' },
  { id: 'easy', label: 'Easy' },
]

interface HeldCard {
  card: DeckCard
  reviewedAt: number | undefined
  revealed: boolean
}

function reviewedAt(progress: Progress, card: DeckCard) {
  return progress.cards[card.name]?.last_review.getTime()
}

function pick(progress: Progress, now: Date): HeldCard | null {
  const card = nextCard(progress, now)
  return card && { card, reviewedAt: reviewedAt(progress, card), revealed: false }
}

function startOfTomorrow(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
}

function friendlyDay(date: Date, now: Date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((day.getTime() - startOfTomorrow(now).getTime()) / 86_400_000) + 1
  if (days <= 0) return `today at ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
  if (days === 1) return 'tomorrow'
  if (days < 7) return `on ${date.toLocaleDateString('en-GB', { weekday: 'long' })}`
  return `on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
}

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(message)
  } catch {
    toast.error("This browser didn't allow copying.")
  }
}

export function ShareButton({ title }: { title: string }) {
  const share = async () => {
    const url = location.origin + location.pathname
    if (!navigator.share) return copyText(url, 'Link copied')
    try {
      await navigator.share({ title, url })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      await copyText(url, 'Link copied')
    }
  }

  return (
    <button type="button" className="btn btn-icon btn-ghost-dark" aria-label="Share this page" onClick={share}>
      <Share2 aria-hidden="true" />
    </button>
  )
}

export function Flashcards({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    progressStore.subscribe,
    progressStore.getSnapshot,
    progressStore.getServerSnapshot,
  )
  const [run, setRun] = useState(0)

  return (
    <>
      {snapshot ? <Study key={run} {...snapshot} /> : <Loading />}
      <section className="flash-notes">
        {children}
        <ResetProgress onReset={() => setRun(run + 1)} />
      </section>
    </>
  )
}

function Loading() {
  return (
    <div aria-hidden="true">
      <Toolbar platform={null} />
      <div className="flash-card" />
      <div className="flash-actions" />
    </div>
  )
}

function Toolbar({ platform, counts }: { platform: Platform | null; counts?: Stats }) {
  return (
    <div className="flash-toolbar">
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
      <dl className="flash-stats mono-tag">
        {counts && (
          <>
            <div>
              <dt>Due</dt>
              <dd>{counts.due}</dd>
            </div>
            <div>
              <dt>New left</dt>
              <dd>{counts.newLeftToday}</dd>
            </div>
            <div>
              <dt>Learned</dt>
              <dd>
                {counts.learned} / {counts.total}
              </dd>
            </div>
          </>
        )}
      </dl>
      <div className="flash-bar" aria-hidden="true">
        {counts && <span style={{ width: `${(counts.learned / counts.total) * 100}%` }} />}
      </div>
    </div>
  )
}

function Study({ progress, persistent }: Snapshot) {
  const [now, setNow] = useState(() => new Date())
  const [held, setHeld] = useState(() => pick(progress, now))
  const question = useRef<HTMLHeadingElement>(null)
  const answer = useRef<HTMLParagraphElement>(null)

  // Holding the card by its last review keeps it still until someone rates it, in this tab or another.
  if (held ? reviewedAt(progress, held.card) !== held.reviewedAt : nextCard(progress, now)) {
    setHeld(pick(progress, now))
  }

  const counts = stats(progress, now)
  const tomorrow = startOfTomorrow(now)
  const wakeAt = Math.min(counts.nextDueAt?.getTime() ?? Infinity, tomorrow.getTime())

  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), wakeAt - Date.now())
    return () => clearTimeout(timer)
  }, [wakeAt, now])

  useEffect(() => {
    const tick = () => setNow(new Date())
    const unsubscribe = progressStore.subscribe(tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const reveal = () => {
    if (!held || held.revealed) return
    flushSync(() => {
      setNow(new Date())
      setHeld({ ...held, revealed: true })
    })
    answer.current?.focus()
  }

  const change = (update: (progress: Progress) => Progress) => {
    flushSync(() => progressStore.update(update))
    question.current?.focus()
  }

  const rateHeld = (rating: RatingName) => {
    if (held?.revealed) change((current) => rate(current, held.card.name, rating, new Date()))
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('input, textarea, select, [contenteditable]')) return

    if (event.key === ' ' || event.key === 'Enter') {
      if (!held || held.revealed || target?.closest('a, button, summary')) return
      event.preventDefault()
      reveal()
      return
    }
    const rating = RATINGS[['1', '2', '3', '4'].indexOf(event.key)]
    if (rating) rateHeld(rating.id)
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  const nextAt = counts.unseen > 0 ? new Date(wakeAt) : counts.nextDueAt
  const intervals = held?.revealed ? previewIntervals(progress, held.card.name, now) : null

  return (
    <section aria-label="Flashcards">
      <Toolbar platform={progress.platform} counts={counts} />
      {!persistent && (
        <p className="body-s flash-notice" role="status">
          Progress can&apos;t be saved in this browser.
        </p>
      )}

      {held ? (
        <article
          className="flash-card"
          data-side={held.revealed ? 'back' : 'front'}
          onClick={held.revealed ? undefined : reveal}
        >
          <p className="mono-tag signal-tag">{held.card.kind}</p>
          <h2 ref={question} tabIndex={-1} className="flash-question">
            <span>The skill for</span> {held.card.usage}
          </h2>
          {held.revealed && <Answer card={held.card} platform={progress.platform} commandRef={answer} />}
        </article>
      ) : (
        <article className="flash-card">
          <p className="mono-tag signal-tag">Done</p>
          <h2 ref={question} tabIndex={-1} className="flash-question">
            You&apos;re done for now
          </h2>
          {counts.studiedToday > 0 && (
            <p>
              You studied {counts.studiedToday} {counts.studiedToday === 1 ? 'card' : 'cards'} today.
            </p>
          )}
          {nextAt && <p>Your next card is due {friendlyDay(nextAt, now)}.</p>}
        </article>
      )}

      {held && (
        <div className="flash-actions" data-answer={intervals ? '' : undefined}>
          {intervals ? (
            <div className="flash-ratings" role="group" aria-label="How well did you remember it?">
              {RATINGS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`btn ${id === 'good' ? 'btn-signal' : 'btn-ghost-dark'}`}
                  onClick={() => rateHeld(id)}
                >
                  {label}
                  <span>{intervals[id]}</span>
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="btn btn-signal" onClick={reveal}>
              Show answer
            </button>
          )}
        </div>
      )}
      {!held && counts.unseen > 0 && (
        <div className="flash-actions">
          <button
            type="button"
            className="btn btn-signal"
            onClick={() => change((current) => allowMoreNewCards(current, new Date()))}
          >
            Learn {Math.min(NEW_CARDS_PER_DAY, counts.unseen)} more
          </button>
        </div>
      )}

      <p className="body-s muted flash-hint">Press Space to show the answer, then 1 to 4 to rate it.</p>
      {progress.platform === 'codex' && (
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
    </section>
  )
}

interface AnswerProps {
  card: DeckCard
  platform: Platform
  commandRef: React.Ref<HTMLParagraphElement>
}

function Answer({ card, platform, commandRef }: AnswerProps) {
  const command = commandFor(card.name, platform)

  return (
    <div className="flash-answer">
      <div className="flash-command">
        <p ref={commandRef} tabIndex={-1}>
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

function ResetProgress({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  const reset = () => {
    progressStore.update(({ platform }) => ({ ...EMPTY_PROGRESS, platform }))
    setConfirming(false)
    onReset()
    toggle.current?.focus()
    toast.success('Progress deleted')
  }

  return (
    <div>
      <div className="actions">
        <button
          ref={toggle}
          type="button"
          className="btn btn-ghost-dark"
          onClick={() => setConfirming(!confirming)}
        >
          {confirming ? 'Keep progress' : 'Reset progress'}
        </button>
        {confirming && (
          <button type="button" className="btn btn-ink" onClick={reset}>
            Delete progress
          </button>
        )}
      </div>
      <p className="body-s flash-warning" role="status">
        {confirming && "This deletes your progress on every card. You can't undo it."}
      </p>
    </div>
  )
}
