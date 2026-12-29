import type { CVData } from '@/lib/cv-types'

function CVText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"()]*[^\s<>"().,:;])/g).map((part, index) =>
    /^https?:\/\//.test(part) ? <CVLink key={index} label={part} url={part} /> : part,
  )
}

function CVLink({ label, url }: { label: string; url: string }) {
  const external = url.startsWith('http')
  return (
    <a
      href={url}
      className="text-link"
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {label}
    </a>
  )
}

function CVSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="cv-section" aria-labelledby={id}>
      <h2 id={id} className="display-s">{title}</h2>
      {children}
    </section>
  )
}

export function CVSections({ data }: { data: CVData }) {
  return (
    <>
      <CVSection id="work-history" title="Work experience">
        <div>
          {data.experiences.map((experience) => (
            <article key={`${experience.company}-${experience.period}`} className="cv-entry">
              <div className="cv-entry-head">
                <div>
                  <h3 className="heading-xs">{experience.title}</h3>
                  <p className="muted">{experience.company}</p>
                </div>
                <p className="mono-tag muted">{experience.period}</p>
              </div>
              <ul className="cv-list">
                {experience.highlights.map((highlight) => <li key={highlight}><CVText text={highlight} /></li>)}
              </ul>
            </article>
          ))}
        </div>
      </CVSection>
      {!!data.projects?.length && (
        <CVSection id="cv-projects" title="Projects">
          <div className="cv-rows">
            {data.projects.map((project) => (
              <article key={project.title}>
                <div className="cv-entry-head">
                  <h3 className="heading-xs">
                    {project.url ? <CVLink label={project.title} url={project.url} /> : project.title}
                  </h3>
                  <p className="mono-tag muted">{project.period}</p>
                </div>
                <p className="body-s muted"><CVText text={project.description} /></p>
              </article>
            ))}
          </div>
        </CVSection>
      )}
      <CVSection id="technical-skills" title="Technical skills">
        <dl className="cv-skills">
          {data.skills.map((skill) => (
            <div key={skill.category}>
              <dt className="mono-tag muted">{skill.category}</dt>
              <dd>{skill.items}</dd>
            </div>
          ))}
        </dl>
      </CVSection>
      <CVSection id="education" title="Education">
        <div className="cv-rows">
          {data.education.map((education) => (
            <article key={`${education.school}-${education.degree}`}>
              <div className="cv-entry-head">
                <h3 className="heading-xs">{education.school}</h3>
                <p className="mono-tag muted">{education.grade}</p>
              </div>
              <p className="body-s muted">{education.degree}</p>
            </article>
          ))}
        </div>
      </CVSection>
      {!!data.certifications?.length && (
        <CVSection id="certifications" title="Certifications">
          <ul className="cv-rows">
            {data.certifications.map((certification) => <li key={certification}>{certification}</li>)}
          </ul>
        </CVSection>
      )}
      {data.publications.length > 0 && (
        <CVSection id="publications" title="Publications and open source">
          <ul className="cv-rows">
            {data.publications.map((publication) => <li key={publication.url}><CVLink {...publication} /></li>)}
          </ul>
        </CVSection>
      )}
      {data.links.length > 0 && (
        <CVSection id="cv-links" title="Links">
          <ul className="cv-links">
            {data.links.map((link) => <li key={link.url}><CVLink {...link} /></li>)}
          </ul>
        </CVSection>
      )}
    </>
  )
}
