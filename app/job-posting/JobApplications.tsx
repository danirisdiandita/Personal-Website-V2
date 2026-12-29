'use client'

import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { CVSections } from '@/components/CVSections'
import DownloadCV from '@/components/DownloadCV'
import { Field } from '@/components/Field'
import { PageHead } from '@/components/PageHead'
import { useStoredList } from '@/hooks/useStoredList'
import { CvRegistry, GetCompanies, GetCV, GetDates } from '@/lib/cvs/registry'

const dates = GetDates()
const firstCompany = (date: string) => GetCompanies(date)[0].company
const submissionId = (date: string, company: string) => `${date}/${company}`
const submittedInRegistry = CvRegistry
  .filter((entry) => entry.submitted)
  .map((entry) => submissionId(entry.date, entry.company))

export function JobApplications() {
  const [date, setDate] = useState(dates[0])
  const [company, setCompany] = useState(() => firstCompany(dates[0]))
  const { items: submitted, toggle, update } = useStoredList('cv-submissions')

  useEffect(() => {
    if (submittedInRegistry.length > 0) {
      update((current) => [...new Set([...current, ...submittedInRegistry])])
    }
    // Merges the registry once per visit, so an entry can still be unticked afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cv = GetCV(date, company)!.cv
  const currentId = submissionId(date, company)
  const isSubmitted = submitted.includes(currentId)
  const applications = GetCompanies(date).map((entry) => {
    const id = submissionId(date, entry.company)
    return { ...entry, id, submitted: submitted.includes(id) }
  })

  return (
    <>
      <PageHead title="Job applications" lead="Choose a posting, download its CV, and track what you have submitted.">
        <DownloadCV cvData={cv} />
      </PageHead>

      <section className="panel" aria-label="Application">
        <div className="field-grid">
          <Field id="date" label="Date">
            <select
              id="date"
              className="control"
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setCompany(firstCompany(event.target.value))
              }}
            >
              {dates.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field id="company" label="Company">
            <select id="company" className="control" value={company} onChange={(event) => setCompany(event.target.value)}>
              {applications.map((entry) => (
                <option key={entry.company} value={entry.company}>
                  {entry.label}{entry.submitted ? ' (submitted)' : ''}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button
          type="button"
          className={`btn panel-action ${isSubmitted ? 'btn-ghost-dark' : 'btn-ink'}`}
          onClick={() => toggle(currentId)}
        >
          {isSubmitted && <Check aria-hidden="true" />}
          {isSubmitted ? 'Submitted' : 'Mark as submitted'}
        </button>

        <div className="tracker">
          <div className="tracker-head mono-tag">
            <h2>Application tracker</h2>
            <span role="status">
              {applications.filter((entry) => entry.submitted).length} / {applications.length} submitted
            </span>
          </div>
          <ul>
            {applications.map((entry) => (
              <li key={entry.id}>
                <input
                  type="checkbox"
                  className="check"
                  aria-label={`${entry.label} submitted`}
                  checked={entry.submitted}
                  onChange={() => toggle(entry.id)}
                />
                <button
                  type="button"
                  className={entry.submitted ? 'is-done' : undefined}
                  aria-current={entry.company === company || undefined}
                  onClick={() => setCompany(entry.company)}
                >
                  {entry.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <p className="body-l cv-summary">{cv.personalInfo.summary}</p>
      <CVSections data={cv} />
    </>
  )
}
