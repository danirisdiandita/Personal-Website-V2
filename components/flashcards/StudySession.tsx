'use client'

import { Fragment, useEffect, useEffectEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  practiceLeft,
  type BaseProgress,
  type Practice,
  type RatingName,
  type Schedule,
  type Stats,
} from '@/lib/flashcards/schedule'
import type { ProgressStore, Snapshot } from '@/lib/flashcards/storage'
import { useSwipe } from './useSwipe'

const RATINGS: { id: RatingName; label: string }[] = [
  { id: 'again', label: 'Again' },
  { id: 'hard', label: 'Hard' },
  { id: 'good', label: 'Good' },
  { id: 'easy', label: 'Easy' },
]

interface HeldCard<C> {
  card: C
  reviewedAt: number | undefined
  side: 'front' | 'back'
  answerSeen: boolean
}

interface StudySessionProps<C extends { readonly name: string }, P extends BaseProgress> {
  store: ProgressStore<P>
  snapshot: Snapshot<P>
  schedule: Schedule<C, P>
  controls: React.ReactNode
  tagOf: (card: C) => string
  renderQuestion: (card: C) => React.ReactNode
  renderPrompt?: (card: C, revealed: boolean) => React.ReactNode
  /** One element in the answer carries `data-answer-focus` and `tabIndex={-1}`. */
  renderAnswer: (card: C) => React.ReactNode
  moreCards: number
  practiceSize?: number
  swipe?: boolean
  children?: React.ReactNode
}

function reviewedAt(progress: BaseProgress, name: string) {
  return progress.cards[name]?.last_review.getTime()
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

export function StudyToolbar({ counts, children }: { counts?: Stats; children: React.ReactNode }) {
  return (
    <div className="flash-toolbar">
      {children}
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

export function StudySession<C extends { readonly name: string }, P extends BaseProgress>({
  store,
  snapshot: { progress, persistent },
  schedule,
  controls,
  tagOf,
  renderQuestion,
  renderPrompt,
  renderAnswer,
  moreCards,
  practiceSize = 0,
  swipe = false,
  children,
}: StudySessionProps<C, P>) {
  const [now, setNow] = useState(() => new Date())
  const [practice, setPractice] = useState<Practice | null>(null)
  const pick = (at: Date): HeldCard<C> | null => {
    const card = schedule.nextCard(progress, at, practice)
    return card && { card, reviewedAt: reviewedAt(progress, card.name), side: 'front', answerSeen: false }
  }
  const [held, setHeld] = useState(() => pick(now))
  const question = useRef<HTMLHeadingElement>(null)
  const article = useRef<HTMLElement>(null)

  // Holding the card by its last review keeps it still until someone rates it, in this tab or another.
  if (held ? reviewedAt(progress, held.card.name) !== held.reviewedAt : schedule.nextCard(progress, now, practice)) {
    setHeld(pick(now))
  }

  const counts = schedule.stats(progress, now)
  const practising = practice ? practiceLeft(progress, practice).length : 0
  const tomorrow = startOfTomorrow(now)
  const wakeAt = Math.min(counts.nextDueAt?.getTime() ?? Infinity, tomorrow.getTime())

  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), wakeAt - Date.now())
    return () => clearTimeout(timer)
  }, [wakeAt, now])

  useEffect(() => {
    const tick = () => setNow(new Date())
    const unsubscribe = store.subscribe(tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', tick)
    }
  }, [store])

  const flip = () => {
    if (!held) return
    const side = held.side === 'front' ? 'back' : 'front'
    flushSync(() => {
      setNow(new Date())
      setHeld({ ...held, side, answerSeen: true })
    })
    if (side === 'front') question.current?.focus()
    else article.current?.querySelector<HTMLElement>('[data-answer-focus]')?.focus()
  }

  const flipOnClick = (event: React.MouseEvent) => {
    const selecting = window.getSelection()?.isCollapsed === false
    const onLink = event.target instanceof Element && event.target.closest('a')
    const doubleClick = event.detail > 1
    if (!selecting && !onLink && !doubleClick) flip()
  }

  const change = (update: (progress: P) => P) => {
    flushSync(() => store.update(update))
    question.current?.focus()
  }

  const rateHeld = (rating: RatingName) => {
    if (held?.answerSeen) change((current) => schedule.rate(current, held.card.name, rating, new Date()))
  }

  const practise = () => {
    flushSync(() => {
      setNow(new Date())
      setPractice({ names: schedule.weakest(progress, practiceSize), startedAt: new Date() })
    })
    question.current?.focus()
  }

  const swipeHandlers = useSwipe((direction) => {
    if (held?.side === 'front') flip()
    else rateHeld(direction === 'left' ? 'again' : 'good')
  })

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('input, textarea, select, [contenteditable]')) return

    if (event.key === ' ' || event.key === 'Enter') {
      if (!held || target?.closest('a, button, summary')) return
      event.preventDefault()
      flip()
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
  const intervals = held?.answerSeen ? schedule.previewIntervals(progress, held.card.name, now) : null

  return (
    <section aria-label="Flashcards">
      <StudyToolbar counts={{ ...counts, due: counts.due + practising }}>{controls}</StudyToolbar>
      {!persistent && (
        <p className="body-s flash-notice" role="status">
          Progress can&apos;t be saved in this browser.
        </p>
      )}

      {held ? (
        <article
          ref={article}
          className="flash-card"
          data-side={held.side}
          data-turned={held.answerSeen ? '' : undefined}
          onClick={flipOnClick}
          {...(swipe ? swipeHandlers : {})}
        >
          <div className="flash-card-head">
            <p className="mono-tag signal-tag">{tagOf(held.card)}</p>
            {held.answerSeen && (
              <button type="button" className="mono-tag flash-flip">
                {held.side === 'back' ? 'Show question' : 'Show answer'}
              </button>
            )}
          </div>
          <h2 ref={question} tabIndex={-1} className="flash-question">
            {renderQuestion(held.card)}
          </h2>
          {renderPrompt && (
            <Fragment key={`${held.card.name} ${held.reviewedAt}`}>
              {renderPrompt(held.card, held.side === 'back')}
            </Fragment>
          )}
          {held.side === 'back' && renderAnswer(held.card)}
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
            <button type="button" className="btn btn-signal" onClick={flip}>
              Show answer
            </button>
          )}
        </div>
      )}
      {!held && (counts.unseen > 0 || practiceSize > 0) && (
        <div className="flash-actions flash-more">
          {counts.unseen > 0 && (
            <button
              type="button"
              className="btn btn-signal"
              onClick={() => change((current) => schedule.allowMoreNewCards(current, new Date()))}
            >
              Learn {Math.min(moreCards, counts.unseen)} more
            </button>
          )}
          {practiceSize > 0 && counts.unseen < counts.total && (
            <button type="button" className="btn btn-ghost-dark" onClick={practise}>
              Practise {Math.min(practiceSize, counts.total - counts.unseen)} weakest
            </button>
          )}
        </div>
      )}

      <p className="body-s muted flash-hint">Press Space to flip the card. Once you&apos;ve seen the answer, press 1 to 4 to rate it.</p>
      {children}
    </section>
  )
}
