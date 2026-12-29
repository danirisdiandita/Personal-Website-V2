import { useMemo, useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function parse(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

/** A list of ids kept in localStorage under `key`. It is empty during server rendering. */
export function useStoredList(key: string) {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null)
  const items = useMemo(() => parse(raw), [raw])

  const update = (change: (current: string[]) => string[]) => {
    localStorage.setItem(key, JSON.stringify(change(parse(localStorage.getItem(key)))))
    listeners.forEach((listener) => listener())
  }

  const toggle = (id: string) =>
    update((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))

  return { items, toggle, update }
}
