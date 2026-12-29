'use client'

import { useAnimate } from 'motion/react-mini'
import { useEffect } from 'react'

const HOLD = 2
const MOVE = 0.7
const STEP = HOLD + MOVE

function rollThrough(count: number) {
  const down = Array.from({ length: count }, (_, row) => row)
  const path = [...down, ...down.slice(1, -1).reverse()]
  const duration = path.length * STEP
  const stops = path.flatMap((row, step) => [
    { row, at: step * STEP },
    { row, at: step * STEP + HOLD },
  ])
  stops.push({ row: path[0], at: duration })
  return {
    transform: stops.map(({ row }) => `translateY(${(-100 * row) / count}%)`),
    times: stops.map(({ at }) => at / duration),
    duration,
  }
}

export function RoleRoll({ roles }: { roles: string[] }) {
  const [column, animate] = useAnimate<HTMLSpanElement>()

  useEffect(() => {
    const { transform, times, duration } = rollThrough(roles.length)
    const roll = animate(
      column.current,
      { transform },
      { times, duration, ease: times.map(() => [0.65, 0, 0.35, 1] as const), repeat: Infinity },
    )
    return () => roll.stop()
  }, [animate, column, roles.length])

  return (
    <span className="role-roll">
      <span className="sr-only">{new Intl.ListFormat('en-GB').format(roles)}.</span>
      <span ref={column} className="role-roll-column" aria-hidden="true">
        {roles.map((role) => <span key={role}>{role}.</span>)}
      </span>
    </span>
  )
}
