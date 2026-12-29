'use client'

import { useState } from 'react'
import { FileText, FileType } from 'lucide-react'
import { toast } from 'sonner'
import { Spinner } from '@/components/ui/spinner'
import { CVData } from '@/lib/cv-types'

const formats = {
  PDF: {
    Icon: FileText,
    variant: 'btn-signal',
    load: async () => (await import('@/lib/pdf-util')).downloadCVPdf,
  },
  DOCX: {
    Icon: FileType,
    variant: 'btn-ghost-dark',
    load: async () => (await import('@/lib/docx-util')).downloadCVDocx,
  },
}

function DownloadCVButton({ format, cvData }: { format: keyof typeof formats; cvData?: CVData }) {
  const [isLoading, setIsLoading] = useState(false)
  const { Icon, variant, load } = formats[format]

  const download = async () => {
    setIsLoading(true)
    try {
      const save = await load()
      await save(cvData)
      toast.success(`CV downloaded as ${format}`)
    } catch (error) {
      console.error(error)
      toast.error(`The ${format} download failed. Please try again.`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button type="button" className={`btn ${variant}`} disabled={isLoading} onClick={download}>
      {isLoading ? <Spinner /> : <Icon aria-hidden="true" />}
      <span>
        Download <span className="sr-only">CV as </span>
        {format}
      </span>
    </button>
  )
}

export default function DownloadCV({ cvData }: { cvData?: CVData }) {
  return (
    <div className="actions">
      <DownloadCVButton format="PDF" cvData={cvData} />
      <DownloadCVButton format="DOCX" cvData={cvData} />
    </div>
  )
}
