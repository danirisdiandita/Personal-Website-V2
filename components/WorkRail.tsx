'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Project } from '@/app/products/data'
import { StoryCard } from './StoryCard'

export function WorkRail({ projects }: { projects: Project[] }) {
  const rail = useRef<HTMLDivElement>(null)

  const scroll = (direction: 1 | -1) => {
    const card = rail.current?.firstElementChild
    if (!rail.current || !card) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const gap = parseFloat(getComputedStyle(rail.current).columnGap)
    rail.current.scrollBy({
      left: direction * (card.clientWidth + gap),
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  return (
    <section className="gut section" aria-labelledby="work">
      <div className="section-head">
        <h2 id="work" className="display-m">Things I&apos;ve built and led</h2>
        <div className="rail-controls">
          <Link href="/products" className="btn btn-sm btn-ghost-dark">See all products</Link>
          <button type="button" className="btn btn-icon btn-ghost-dark" aria-label="Previous projects" onClick={() => scroll(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-icon btn-ghost-dark" aria-label="Next projects" onClick={() => scroll(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="rail" ref={rail}>
        {projects.map((project, index) => (
          <StoryCard
            key={project.slug}
            href="/products"
            index={index}
            tag={`${project.status} · ${project.year}`}
            title={project.title}
            body={project.description}
            heading="h3"
          />
        ))}
      </div>
    </section>
  )
}
