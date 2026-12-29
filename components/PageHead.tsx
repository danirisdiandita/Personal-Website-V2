import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface PageHeadProps {
  title: string
  lead: string
  back?: { href: string; label: string }
  children?: React.ReactNode
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="page-back body-s">
      <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
      {label}
    </Link>
  )
}

export function PageHead({ title, lead, back, children }: PageHeadProps) {
  return (
    <header className="page-head">
      <div className="page-head-copy">
        {back && <BackLink {...back} />}
        <h1 className="display-l">{title}</h1>
        <p className="body-l page-lead">{lead}</p>
      </div>
      {children}
    </header>
  )
}
