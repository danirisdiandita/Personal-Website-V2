import { BackLink } from '@/components/PageHead'
import { type ArticleWithSlug } from '@/lib/articles'
import { formatDate } from '@/lib/formatDate'

export function ArticleLayout({ article, children }: { article: ArticleWithSlug; children: React.ReactNode }) {
  return (
    <main className="gut page">
      <article className="article">
        <header>
          <BackLink href="/articles" label="All articles" />
          <h1 className="display-l">{article.title}</h1>
          <p className="mono-tag article-meta">
            <span>{article.author}</span>
            <time dateTime={article.date}>{formatDate(article.date)}</time>
          </p>
        </header>
        <div className="prose">{children}</div>
      </article>
    </main>
  )
}
