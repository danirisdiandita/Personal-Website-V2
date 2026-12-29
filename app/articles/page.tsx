import type { Metadata } from 'next'
import { ArticleRow } from '@/components/ArticleRow'
import { PageHead } from '@/components/PageHead'
import { getAllArticles } from '@/lib/articles'

const description = 'I write about software engineering, web development, and building things in public.'

export const metadata: Metadata = { title: 'Articles', description }

export default async function ArticlesPage() {
  const articles = await getAllArticles()

  return (
    <main className="gut page">
      <PageHead title="Articles" lead={description} />
      <div className="article-list">
        {articles.map((article) => <ArticleRow key={article.slug} article={article} heading="h2" />)}
      </div>
    </main>
  )
}
