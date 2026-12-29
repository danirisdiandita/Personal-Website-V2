'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { pages } from '@/constant/site'

function PageLinks({ pathname }: { pathname: string }) {
  return pages.map(({ href, label }) => (
    <li key={href}>
      <Link
        href={href}
        aria-current={pathname === href ? 'page' : pathname.startsWith(`${href}/`) ? 'true' : undefined}
      >
        {label}
      </Link>
    </li>
  ))
}

function MobileMenu({ pathname, contactHref }: { pathname: string; contactHref: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const close = () => ref.current?.removeAttribute('open')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !ref.current?.open) return
      close()
      ref.current.querySelector('summary')?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  useEffect(close, [pathname])

  return (
    <nav className="nav-menu" aria-label="Main navigation">
      <details ref={ref}>
        <summary className="mono-tag">Menu</summary>
        <ul onClick={close}>
          <PageLinks pathname={pathname} />
          <li>
            <a className="btn btn-signal" href={contactHref}>
              Get in touch
            </a>
          </li>
        </ul>
      </details>
    </nav>
  )
}

export default function NavBar({ contactHref }: { contactHref: string }) {
  const pathname = usePathname()

  return (
    <header className={`gut nav ${pathname === '/' ? 'nav-media' : 'nav-light'}`}>
      <div className="nav-left">
        <Link href="/" className="wordmark" aria-current={pathname === '/' ? 'page' : undefined}>
          Norma Dani Risdiandita
        </Link>
        <nav aria-label="Main navigation">
          <ul className="nav-links">
            <PageLinks pathname={pathname} />
          </ul>
        </nav>
      </div>
      <a className="btn btn-sm btn-signal" href={contactHref}>
        Get in touch
      </a>
      <MobileMenu pathname={pathname} contactHref={contactHref} />
    </header>
  )
}
