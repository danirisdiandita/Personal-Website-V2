'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { ResetProgress } from '@/components/flashcards/ResetProgress'
import { StudySession, StudyToolbar } from '@/components/flashcards/StudySession'
import { DECK, TOPIC_NAMES, type Topic } from '@/lib/ml-flashcard/deck'
import { EMPTY_PROGRESS, PACES, scheduleFor, setPace, type PaceName } from '@/lib/ml-flashcard/schedule'
import { progressStore } from '@/lib/ml-flashcard/storage'
import { CardAnswer, CardPrompt, RichText } from './CardContent'

const PACE_LABELS: { id: PaceName; label: string }[] = [
  { id: 'sprint', label: 'Test soon' },
  { id: 'steady', label: 'Long term' },
]

const PRACTICE_SIZE = 20

export function Flashcards({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    progressStore.subscribe,
    progressStore.getSnapshot,
    progressStore.getServerSnapshot,
  )
  const [topic, setTopic] = useState<Topic | null>(null)
  const [run, setRun] = useState(0)
  const schedule = useMemo(() => scheduleFor(topic), [topic])
  const pace = snapshot?.progress.pace ?? null

  const reset = () => {
    progressStore.update((progress) => ({ ...EMPTY_PROGRESS, pace: progress.pace }))
    setRun(run + 1)
  }

  return (
    <>
      <TopicChips selected={topic} onSelect={setTopic} />
      {snapshot && pace ? (
        <StudySession
          key={`${run} ${topic}`}
          store={progressStore}
          snapshot={snapshot}
          schedule={schedule}
          moreCards={PACES[pace].moreCards}
          practiceSize={PRACTICE_SIZE}
          swipe
          controls={<PaceSwitch pace={pace} />}
          tagOf={(card) => ((card.topic as string) === card.kind ? card.kind : `${card.topic} · ${card.kind}`)}
          renderQuestion={(card) => <RichText text={card.question} />}
          renderPrompt={(card, revealed) => <CardPrompt card={card} revealed={revealed} />}
          renderAnswer={(card) => <CardAnswer card={card} />}
        >
          <p className="body-s muted flash-touch-hint">
            Swipe to show the answer. Then swipe right for Good or left for Again. Tap the card to flip it back.
          </p>
        </StudySession>
      ) : (
        <div aria-hidden="true">
          <StudyToolbar>
            <PaceSwitch pace={null} />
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

function TopicChips({ selected, onSelect }: { selected: Topic | null; onSelect: (topic: Topic | null) => void }) {
  return (
    <div className="flash-topics" role="group" aria-label="Topic">
      {[null, ...TOPIC_NAMES].map((topic) => (
        <button key={topic ?? 'All'} type="button" aria-pressed={selected === topic} onClick={() => onSelect(topic)}>
          {topic ?? 'All'}
          <span>{topic ? DECK.filter((card) => card.topic === topic).length : DECK.length}</span>
        </button>
      ))}
    </div>
  )
}

function PaceSwitch({ pace }: { pace: PaceName | null }) {
  return (
    <div className="segmented" role="group" aria-label="Pace">
      {PACE_LABELS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          disabled={!pace}
          aria-pressed={pace === id}
          onClick={() => progressStore.update((progress) => setPace(progress, id))}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
