import type { CVData } from '@/lib/cv-types'

function CVText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"()]+)/g).map((part, index) =>
    /^https?:\/\//.test(part) ? (
      <a key={index} href={part} className="text-link break-words" target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : part,
  )
}

export function CVSections({ data }: { data: CVData }) {
  return (
    <div className="space-y-12">
      <section className="cv-section" aria-labelledby="work-history">
        <h2 id="work-history" className="section-heading">Work experience</h2>
        <div className="mt-6">
          {data.experiences.map((experience) => (
            <article key={`${experience.company}-${experience.period}`} className="experience-entry">
              <p className="experience-date">{experience.period}</p>
              <div className="experience-content">
                <h3 className="text-lg font-semibold tracking-tight">{experience.title}</h3>
                <p className="mt-1 font-medium text-[var(--accent)]">{experience.company}</p>
                <ul className="experience-highlights mt-5 space-y-3">
                  {experience.highlights.map((highlight) => <li key={highlight}><CVText text={highlight} /></li>)}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>
      {!!data.projects?.length && (
        <section className="cv-section" aria-labelledby="cv-projects">
          <h2 id="cv-projects" className="section-heading">Selected projects</h2>
          <div className="mt-6 space-y-6">
            {data.projects.map((project) => (
              <article key={project.title}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{project.url ? <a href={project.url} className="text-link" target="_blank" rel="noopener noreferrer">{project.title}</a> : project.title}</h3>
                  <p className="muted text-sm">{project.period}</p>
                </div>
                <p className="muted mt-2 text-sm leading-7"><CVText text={project.description} /></p>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="cv-section" aria-labelledby="technical-skills">
        <h2 id="technical-skills" className="section-heading">Technical skills</h2>
        <dl className="skills-grid mt-6">
          {data.skills.map((skill) => <div key={skill.category}><dt className="text-sm font-semibold">{skill.category}</dt><dd className="muted mt-2 text-sm leading-7">{skill.items}</dd></div>)}
        </dl>
      </section>
      <section className="cv-section" aria-labelledby="education">
        <h2 id="education" className="section-heading">Education</h2>
        <div className="mt-6 space-y-6">
          {data.education.map((education) => (
            <article key={`${education.school}-${education.degree}`}>
              <h3 className="font-semibold">{education.school}</h3>
              <p className="muted mt-1 text-sm leading-7">{education.degree}</p>
              <p className="muted text-sm">{education.grade}</p>
            </article>
          ))}
        </div>
      </section>
      {!!data.certifications?.length && (
        <section className="cv-section" aria-labelledby="certifications">
          <h2 id="certifications" className="section-heading">Certifications</h2>
          <ul className="muted mt-6 space-y-3 text-sm leading-7">{data.certifications.map((certification) => <li key={certification}>{certification}</li>)}</ul>
        </section>
      )}
      {data.publications.length > 0 && (
        <section className="cv-section" aria-labelledby="publications">
          <h2 id="publications" className="section-heading">Publications &amp; open source</h2>
          <ul className="mt-6 space-y-3 text-sm">{data.publications.map((publication) => <li key={publication.url}><a href={publication.url} className="text-link" target="_blank" rel="noopener noreferrer">{publication.label}</a></li>)}</ul>
        </section>
      )}
      {data.links.length > 0 && (
        <section className="cv-section" aria-labelledby="cv-links">
          <h2 id="cv-links" className="section-heading">Find me online</h2>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {data.links.map((link) => <li key={link.url}><a href={link.url} className="text-link" target={link.url.startsWith('http') ? '_blank' : undefined} rel={link.url.startsWith('http') ? 'noopener noreferrer' : undefined}>{link.label}</a></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
