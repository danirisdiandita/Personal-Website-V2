import type { Metadata } from 'next'
import { PageHead } from '@/components/PageHead'
import { ProductList } from './ProductList'

const description =
  "Products I've built or led as a developer, product manager, and entrepreneur. Some are running, others discontinued. All part of learning and experimenting."

export const metadata: Metadata = { title: 'Products', description }

export default function ProductsPage() {
  return (
    <main className="gut page">
      <PageHead title="Things I've built and led" lead={description} />
      <ProductList />
    </main>
  )
}
