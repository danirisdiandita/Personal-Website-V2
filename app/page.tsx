import Image from 'next/image'
import Link from 'next/link'
import { ArticleRow } from '@/components/ArticleRow'
import { RoleRoll } from '@/components/RoleRoll'
import { GitHubIcon, LinkedInIcon, XIcon } from '@/components/SocialIcons'
import { WorkRail } from '@/components/WorkRail'
import { CVData } from '@/constant/cv_2026_05_09'
import { profiles } from '@/constant/site'
import { getAllArticles } from '@/lib/articles'
import { projects } from './products/data'

const roles = ['software engineer', 'ML engineer', 'AI engineer']

const socials = [
  { href: profiles.x, label: 'X', Icon: XIcon },
  { href: profiles.github, label: 'GitHub', Icon: GitHubIcon },
  { href: profiles.linkedin, label: 'LinkedIn', Icon: LinkedInIcon },
]

const facts = [
  { label: 'Role', value: CVData.personalInfo.title },
  { label: 'Now', value: CVData.experiences[0].company },
  { label: 'Location', value: CVData.personalInfo.location },
]

function Hero() {
  return (
    <section className="hero ink-grid">
      <div className="gut hero-main">
        <div className="hero-copy">
          <h1 className="display-xl">
            Norma Dani Risdiandita, <RoleRoll roles={roles} />
          </h1>
          <p className="body-l hero-lead">
            I&apos;ve co-founded and joined startups, taking products from 0 to 1 and scaling them from 1 to
            100k users. As a hands-on founding engineer and former CTO, I&apos;ve led teams and contributed
            directly to building the products.
          </p>
          <div className="actions">
            <Link className="btn btn-signal" href="/experiences">View experience</Link>
            <Link className="btn btn-ghost-light" href="/products">See products</Link>
          </div>
          <div className="hero-social">
            <span className="mono-tag">Find me on</span>
            {socials.map(({ href, label, Icon }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-icon btn-ghost-light"
                aria-label={label}
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>
        <div className="portrait">
          <Image src="/profile.jpeg" alt="Norma Dani Risdiandita" width={460} height={460} preload />
          <dl>
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt className="mono-tag">{label}</dt>
                <dd className="body-s">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <ul className="gut hero-capabilities mono-tag" aria-label="Areas of work">
        {['Product', 'AI', 'Web', 'Mobile'].map((area) => <li key={area}>{area}</li>)}
      </ul>
    </section>
  )
}

function Hire() {
  return (
    <section className="gut approach ink-grid" aria-labelledby="hire">
      <div className="approach-copy">
        <span className="mono-tag signal-tag">Experience</span>
        <h2 id="hire" className="display-m">Looking to hire?</h2>
        <p>
          I bring peace of mind to your projects, from building startup MVPs to maintaining large-scale
          applications. Currently available for full-time or part-time positions.
        </p>
        <h3 className="mono-tag approach-roles-label">Actively looking for</h3>
        <ul className="approach-roles">
          {['Senior Software Engineer', 'Full Stack Software Engineer', 'AI Engineer'].map((role) => (
            <li key={role}>{role}</li>
          ))}
        </ul>
        <Link className="btn btn-signal" href="/experiences">View details</Link>
      </div>
      <ol className="stack" aria-label="Work history, latest first">
        {CVData.experiences.map(({ company, title, period }) => (
          <li key={company} className={period.endsWith('Present') ? 'layer is-active' : 'layer'}>
            <span className="mono-tag layer-period">{period}</span>
            <div>
              <p className="heading-xs">{company}</p>
              <p className="layer-note">{title}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default async function Home() {
  const articles = await getAllArticles()

  return (
    <main>
      <Hero />
      <WorkRail projects={projects.slice(0, 6)} />
      <Hire />
      <section className="gut section" aria-labelledby="writing">
        <div className="section-head">
          <div>
            <h2 id="writing" className="display-m">Articles</h2>
            <p>
              I write about software engineering, product building, web development, AI, and what I learn along
              the way.
            </p>
          </div>
          <Link href="/articles" className="btn btn-sm btn-ghost-dark">See all articles</Link>
        </div>
        <div className="article-list">
          {articles.slice(0, 5).map((article) => <ArticleRow key={article.slug} article={article} heading="h3" />)}
        </div>
      </section>
    </main>
  )
}
