import { spawnSync } from 'node:child_process'
import { DECK } from '../lib/ml-flashcard/deck.ts'

const python = process.env.PYTHON || 'python3'
const coding = DECK.filter(card => card.solution && card.tests)
const failed = coding.filter(({ name, solution, tests }) => {
  const { status, stderr } = spawnSync(python, ['-I', '-W', 'error', '-c', `${solution}\n\n${tests}\n`], { encoding: 'utf8' })
  console.log(`${status === 0 ? 'PASS' : 'FAIL'} ${name}`)
  if (status !== 0) console.error(stderr)
  return status !== 0
})
console.log(`${coding.length - failed.length} of ${coding.length} coding answers pass their tests`)
process.exitCode = failed.length ? 1 : 0
