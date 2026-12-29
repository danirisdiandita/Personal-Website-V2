'use client'

import { useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CodeBlock(props: React.ComponentPropsWithoutRef<'pre'>) {
  const pre = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(pre.current?.textContent ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="terminal">
      <pre ref={pre} {...props} />
      <button
        type="button"
        onClick={copy}
        className="btn btn-icon btn-ghost-light"
        aria-label={copied ? 'Copied' : 'Copy code to clipboard'}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
    </div>
  )
}
