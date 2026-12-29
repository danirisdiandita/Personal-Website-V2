'use client'

import { CircleCheckIcon, OctagonXIcon } from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="top-center"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
      }}
      toastOptions={{ className: 'shadow-none!' }}
      style={
        {
          '--normal-bg': 'var(--ink)',
          '--normal-text': 'var(--paper)',
          '--normal-border': 'var(--white-18)',
          '--border-radius': 'var(--radius-s)',
        } as ToasterProps['style']
      }
    />
  )
}
