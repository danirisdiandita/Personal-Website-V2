import { useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import type { MlCard } from '@/lib/ml-flashcard/deck'

function Formula({ source, display = false }: { source: string; display?: boolean }) {
  // KaTeX breaks inline formulas over lines but never display ones, and a phone needs the breaks.
  const html = katex.renderToString(display ? String.raw`\displaystyle ${source}` : source, { throwOnError: false })
  return <span className={display ? 'flash-formula' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}

export function RichText({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*.+?\*\*|\$[^$]+\$)/).map((part, index) => {
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    if (part.startsWith('**')) {
      return (
        <strong key={index}>
          <RichText text={part.slice(2, -2)} />
        </strong>
      )
    }
    if (part.startsWith('$')) return <Formula key={index} source={part.slice(1, -1)} />
    return part
  })
}

function Code({ source, label, numbered = false }: { source: string; label: string; numbered?: boolean }) {
  const lines = source.split('\n')
  const width = String(lines.length).length
  return (
    <div className="terminal flash-code" onClick={(event) => event.stopPropagation()}>
      <pre tabIndex={0} role="group" aria-label={label}>
        {numbered
          ? lines.map((line, index) => (
              <span key={index}>
                <span className="flash-line">{String(index + 1).padStart(width)}</span>
                {`  ${line}\n`}
              </span>
            ))
          : source}
      </pre>
    </div>
  )
}

export function CardPrompt({ card, revealed }: { card: MlCard; revealed: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null)

  return (
    <>
      {card.options && (
        <ol className="flash-options">
          {card.options.map((option, index) => {
            const result = !revealed ? undefined : index === card.correct ? 'right' : index === chosen ? 'wrong' : undefined
            return (
              <li key={option}>
                {/* The click also reaches the card, which shows the answer. */}
                <button type="button" disabled={revealed} data-result={result} onClick={() => setChosen(index)}>
                  <span className="mono-tag">{'ABCD'[index]}</span>
                  <span>
                    <RichText text={option} />
                  </span>
                  {result && <span className="mono-tag">{result === 'right' ? 'Correct' : 'Your answer'}</span>}
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {card.code && <Code source={card.code} label="Code" numbered={card.kind === 'Code review'} />}
      {card.tests && !revealed && (
        <div className="flash-block">
          <p className="mono-tag">Must pass</p>
          <Code source={card.tests} label="Tests" />
        </div>
      )}
    </>
  )
}

export function CardAnswer({ card }: { card: MlCard }) {
  return (
    <div className="flash-answer flash-rich">
      <p className="body-l" tabIndex={-1} data-answer-focus>
        <RichText text={card.answer} />
      </p>
      {card.formula?.map((source) => <Formula key={source} source={source} display />)}
      {card.steps && (
        <div className="flash-block">
          <p className="mono-tag">Step by step</p>
          <ol className="flash-steps">
            {card.steps.map(([source, note]) => (
              <li key={source}>
                <Formula source={source} display />
                {note && (
                  <p className="body-s">
                    <RichText text={note} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
      {card.solution && <Code source={card.solution} label="Solution" />}
      {card.points && (
        <ul className="flash-points">
          {card.points.map((point) => (
            <li key={point}>
              <RichText text={point} />
            </li>
          ))}
        </ul>
      )}
      {card.trap && (
        <div className="flash-block flash-trap">
          <p className="mono-tag signal-tag">Watch out</p>
          <p className="body-s">
            <RichText text={card.trap} />
          </p>
        </div>
      )}
    </div>
  )
}
