'use client'

import { useState } from 'react'
import { ProjectCard } from '@/components/ProjectCard'
import { projects, type Project } from './data'

const soloProjects = new Set([
  'yuzu',
  'notespark-ai',
  'fast-pdf',
  'rekam-medis',
  'infidea-api-gateway',
  'next-router',
  'millionrobo',
])

const filters = {
  'Built Solo': (project: Project) => soloProjects.has(project.slug),
  'Lead + Individual Contributor': (project: Project) => !soloProjects.has(project.slug),
  All: () => true,
}

type Filter = keyof typeof filters

export function ProductList() {
  const [selected, setSelected] = useState<Filter>('Built Solo')

  return (
    <>
      <div className="segmented" role="group" aria-label="Product categories">
        {(Object.keys(filters) as Filter[]).map((filter) => (
          <button key={filter} type="button" aria-pressed={selected === filter} onClick={() => setSelected(filter)}>
            {filter}
          </button>
        ))}
      </div>
      <div className="project-grid">
        {projects.filter(filters[selected]).map((project) => <ProjectCard key={project.slug} project={project} />)}
      </div>
    </>
  )
}
