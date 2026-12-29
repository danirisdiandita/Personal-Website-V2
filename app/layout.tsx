import type { Metadata } from 'next'
import { Geist, IBM_Plex_Mono, Inter } from 'next/font/google'
import './globals.css'

import { Footer } from '@/components/Footer'
import NavBar from '@/components/NavBar'
import { Toaster } from '@/components/ui/sonner'
import { contactHref } from '@/constant/contact'

const geist = Geist({ variable: '--font-geist', subsets: ['latin'], weight: ['400', '500'] })
const inter = Inter({ variable: '--font-inter', subsets: ['latin'], weight: ['400', '500'] })
const plexMono = IBM_Plex_Mono({ variable: '--font-plex-mono', subsets: ['latin'], weight: '400' })

export const metadata: Metadata = {
  title: {
    default: 'Norma Dani Risdiandita, software engineer',
    template: '%s | Norma Dani Risdiandita',
  },
  description:
    'Software engineer working on product, AI, web and mobile. Hands-on founding engineer and former CTO.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${inter.variable} ${plexMono.variable}`}>
      <body>
        <NavBar contactHref={contactHref} />
        {children}
        <Footer />
        <Toaster />
      </body>
    </html>
  )
}
