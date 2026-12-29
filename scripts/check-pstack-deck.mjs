import { readdirSync } from 'node:fs'
import path from 'node:path'
import { DECK } from '../lib/pstack-flashcard/deck.ts'

const checkout = process.argv[2]
if (!checkout) {
  console.error('Usage: npm run check:pstack-deck -- <path to the pstack folder of a cursor/plugins checkout>')
  process.exit(2)
}

const upstream = new Set(
  readdirSync(path.join(checkout, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name),
)
const deck = new Set(DECK.map(card => card.name))
const missing = [...upstream].filter(name => !deck.has(name))
const removed = [...deck].filter(name => !upstream.has(name))

if (missing.length || removed.length) {
  if (missing.length) console.error(`Missing from the deck: ${missing.join(', ')}`)
  if (removed.length) console.error(`No longer upstream: ${removed.join(', ')}`)
  process.exit(1)
}
console.log(`The deck matches all ${upstream.size} upstream skills.`)
