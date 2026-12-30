import { useRef, type TouchEvent } from 'react'

const MIN_DISTANCE = 60

function scrollsSideways(target: EventTarget, card: Element) {
  for (let node = target instanceof Element ? target : null; node && node !== card; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth && getComputedStyle(node).overflowX === 'auto') return true
  }
  return false
}

export function useSwipe(onSwipe: (direction: 'left' | 'right') => void) {
  const start = useRef<{ x: number; y: number } | null>(null)

  return {
    onTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      const usable = event.touches.length === 1 && !scrollsSideways(event.target, event.currentTarget)
      start.current = usable ? { x: touch.clientX, y: touch.clientY } : null
    },
    onTouchEnd(event: TouchEvent) {
      if (!start.current) return
      const touch = event.changedTouches[0]
      const x = touch.clientX - start.current.x
      const y = touch.clientY - start.current.y
      start.current = null
      if (Math.abs(x) >= MIN_DISTANCE && Math.abs(x) > 2 * Math.abs(y)) onSwipe(x < 0 ? 'left' : 'right')
    },
    onTouchCancel() {
      start.current = null
    },
  }
}
