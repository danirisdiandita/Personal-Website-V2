import { ArrowUpRight } from 'lucide-react'
import type { Project } from '@/app/products/data'

const stores = [
  { key: 'appStoreUrl', label: 'App Store' },
  { key: 'googlePlayUrl', label: 'Google Play' },
] as const

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <div className="card-top mono-tag">
        <span className="project-status" data-running={project.status === 'Running' || undefined}>
          {project.status}
        </span>
        <span className="muted">{project.year}</span>
      </div>
      <h2 className="display-s">{project.title}</h2>
      <p className="body-s muted">{project.description}</p>
      {project.domain && (
        <p className="body-s">
          <a href={`https://${project.domain}`} target="_blank" rel="noopener noreferrer" className="text-link">
            {project.domain}
          </a>
        </p>
      )}
      {(project.appStoreUrl || project.googlePlayUrl) && (
        <div className="actions">
          {stores.map(({ key, label }) => project[key] && (
            <a key={key} href={project[key]} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost-dark">
              {label}
              <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
      <ul className="project-tech mono-tag" aria-label="Technology">
        {project.techStack.map((tech) => <li key={tech}>{tech}</li>)}
      </ul>
      {(project.role || project.userCount) && (
        <p className="project-meta body-s">
          {project.role && <span>{project.role}</span>}
          {project.userCount && <span className="muted">{project.userCount}</span>}
        </p>
      )}
    </article>
  )
}
