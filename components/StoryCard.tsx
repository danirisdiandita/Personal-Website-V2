import Link from 'next/link'

interface StoryCardProps {
  href: string
  index: number
  tag: string
  title: string
  body: string
  heading: 'h2' | 'h3'
}

export function StoryCard({ href, index, tag, title, body, heading: Heading }: StoryCardProps) {
  return (
    <Link href={href} className="story-card">
      <div className="card-top">
        <span className="mono-tag signal-tag">{String(index + 1).padStart(2, '0')}</span>
        <span className="mono-tag muted">{tag}</span>
      </div>
      <div>
        <Heading className="display-s">{title}</Heading>
        <p className="body-s card-body">{body}</p>
      </div>
    </Link>
  )
}
