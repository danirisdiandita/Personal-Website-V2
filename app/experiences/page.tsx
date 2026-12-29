import type { Metadata } from 'next'
import { CVSections } from '@/components/CVSections'
import DownloadCV from '@/components/DownloadCV'
import { PageHead } from '@/components/PageHead'
import { CVData } from '@/constant/cv_2026_05_09'

export const metadata: Metadata = {
  title: 'Experience',
  description: `Work history, skills and education of ${CVData.personalInfo.name}, with the CV to download as PDF or DOCX.`,
}

export default function ExperiencesPage() {
  return (
    <main className="gut page">
      <PageHead title="Professional experience" lead={CVData.personalInfo.summary}>
        <DownloadCV cvData={CVData} />
      </PageHead>
      <CVSections data={CVData} />
    </main>
  )
}
