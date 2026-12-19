import { useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

type Props = {
  onText: (text: string) => void
}

export default function PdfImport({ onText }: Props) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf') {
      setMessage('Kies een PDF-bestand.')
      return
    }

    setBusy(true)
    setMessage('PDF wordt gelezen…')
    try {
      const data = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data }).promise
      const pages: string[] = []

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        const lines = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
        pages.push(lines.trim())
      }

      const text = pages.filter(Boolean).join('\n\n')
      if (text.length < 20) {
        setMessage(
          'Er werd weinig of geen tekst gevonden. Dit PDF is misschien een scan. Controleer het bestand.',
        )
      } else {
        onText(text)
        setMessage('Tekst geïmporteerd. Controleer en pas hem aan vóór het opslaan.')
      }
    } catch {
      setMessage('Dit PDF kon niet worden gelezen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <label>
        PDF importeren in deze les:{' '}
        <input type="file" accept="application/pdf" onChange={handleFile} disabled={busy} />
      </label>
      {message && <p role="status">{message}</p>}
    </div>
  )
}