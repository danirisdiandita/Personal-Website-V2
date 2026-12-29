import Link from 'next/link'
import { contactHref } from '@/constant/contact'
import { CVData } from '@/constant/cv_2026_05_09'
import { pages, profiles } from '@/constant/site'

const elsewhere = [
  { href: profiles.github, label: 'GitHub' },
  { href: profiles.linkedin, label: 'LinkedIn' },
  { href: profiles.x, label: 'X' },
]

export function Footer() {
  const { name, location } = CVData.personalInfo

  return (
    <footer className="gut footer">
      <div className="footer-cta">
        <h2 className="display-m">Have a role or a product in mind?</h2>
        <a className="btn btn-signal" href={contactHref}>
          Get in touch
        </a>
      </div>
      <div className="footer-grid">
        <div>
          <p className="wordmark">{name}</p>
          <p className="muted">{location}</p>
        </div>
        <nav aria-labelledby="footer-pages">
          <h2 id="footer-pages" className="mono-tag footer-heading">Pages</h2>
          <ul>
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-elsewhere">
          <h2 id="footer-elsewhere" className="mono-tag footer-heading">Elsewhere</h2>
          <ul>
            {elsewhere.map(({ href, label }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="caption footer-note">© {new Date().getFullYear()} {name}</p>
    </footer>
  )
}
