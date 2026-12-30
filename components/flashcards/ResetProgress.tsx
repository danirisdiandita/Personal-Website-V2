'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'

export function ResetProgress({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  const reset = () => {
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
