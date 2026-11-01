import { ArrowUpRight, Smartphone } from 'lucide-react'
import type { Project } from '@/app/products/data'

export function ProjectCard({ project }: { project: Project }) {
  const initials = project.title.split(/[\s:-]+/).slice(0, 2).map((word) => word[0]).join('')

  return (
    <article className="project-card" data-project={project.slug}>
      <div className="project-topline">
        <span className="project-mark" aria-hidden="true">{initials}</span>
        <span className={`badge ${project.status === 'Running' ? 'badge-active' : ''}`}>
          {project.status === 'Running' && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
          {project.status}
        </span>
      </div>
      <div>
        <h3 className="text-lg font-semibold tracking-tight leading-snug">{project.title}</h3>
        {project.domain && (
          <a href={`https://${project.domain}`} target="_blank" rel="noopener noreferrer" className="text-link mt-2 inline-flex items-center gap-1.5 text-sm break-all">
            {project.domain}<ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
      <p className="muted text-sm leading-relaxed">{project.description}</p>
      {(project.appStoreUrl || project.googlePlayUrl) && (
        <div className="flex flex-wrap gap-2" aria-label={`${project.title} downloads`}>
          {project.appStoreUrl && (
            <a href={project.appStoreUrl} target="_blank" rel="noopener noreferrer" className="button button-secondary text-sm">
              <Smartphone className="size-4" aria-hidden="true" />App Store<ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          )}
          {project.googlePlayUrl && (
            <a href={project.googlePlayUrl} target="_blank" rel="noopener noreferrer" className="button button-secondary text-sm">
              <Smartphone className="size-4" aria-hidden="true" />Google Play<ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {project.techStack.map((tech) => <span key={tech} className="tag">{tech}</span>)}
      </div>
      <div className="project-meta">
        <div className="flex flex-col gap-1">
          {project.userCount && <span>{project.userCount}</span>}
          {project.role && <span>{project.role}</span>}
        </div>
        <span>{project.year}</span>
      </div>
    </article>
  )
}
