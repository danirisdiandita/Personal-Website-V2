'use client'

import { Share2 } from 'lucide-react'
import { toast } from 'sonner'

export async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(message)
  } catch {
    toast.error("This browser didn't allow copying.")
  }
}

export function ShareButton({ title }: { title: string }) {
  const share = async () => {
    const url = location.origin + location.pathname
    if (!navigator.share) return copyText(url, 'Link copied')
    try {
      await navigator.share({ title, url })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      await copyText(url, 'Link copied')
    }
  }

  return (
    <button type="button" className="btn btn-icon btn-ghost-dark" aria-label="Share this page" onClick={share}>
      <Share2 aria-hidden="true" />
    </button>
  )
}
