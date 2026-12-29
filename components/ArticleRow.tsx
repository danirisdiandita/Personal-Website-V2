import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { ArticleWithSlug } from '@/lib/articles'
import { formatDate } from '@/lib/formatDate'

export function ArticleRow({ article, heading: Heading }: { article: ArticleWithSlug; heading: 'h2' | 'h3' }) {
  return (
    <article className="article-row">
      <time className="mono-tag muted" dateTime={article.date}>
        {formatDate(article.date)}
      </time>
      <div>
        <Heading className="heading-xs">
          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
        </Heading>
        <p className="body-s muted">{article.description}</p>
      </div>
      <ArrowRight size={16} strokeWidth={1.6} aria-hidden="true" />
    </article>
  )
}
