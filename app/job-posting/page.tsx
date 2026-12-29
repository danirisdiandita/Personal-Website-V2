import type { Metadata } from 'next'
import { JobApplications } from './JobApplications'

export const metadata: Metadata = {
  title: 'Job applications',
  description: 'Choose the CV for a job posting, download it, and track which applications are submitted.',
}

export default function JobPostingPage() {
  return (
    <main className="gut page">
      <JobApplications />
    </main>
  )
}
