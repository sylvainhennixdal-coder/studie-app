import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { db } from './db'
import PdfImport from './PdfImport'

export default function Lessons() {
  const { subjectId } = useParams()
  const id = Number(subjectId)

  const subject = useLiveQuery(() => db.subjects.get(id), [id])
  const lessons = useLiveQuery(
    () => db.lessons.where('subjectId').equals(id).sortBy('createdAt'),
    [id],
  )

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editText, setEditText] = useState('')
  const [error, setError] = useState('')

  async function addLesson(e: React.FormEvent) {
    e.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setError('Geef de les een titel.')
      return
    }
    await db.lessons.add({
      subjectId: id,
      title: cleanTitle,
      text: text.trim(),
      createdAt: Date.now(),
    })
    setTitle('')
    setText('')
    setError('')
  }

  function startEdit(lessonId: number, lessonTitle: string, lessonText: string) {
    setEditingId(lessonId)
    setEditTitle(lessonTitle)
    setEditText(lessonText)
  }

  async function saveEdit(lessonId: number) {
    const cleanTitle = editTitle.trim()
    if (!cleanTitle) {
      setError('Geef de les een titel.')
      return
    }
    await db.lessons.update(lessonId, {
      title: cleanTitle,
      text: editText.trim(),
    })
    setEditingId(null)
    setError('')
  }

  async function removeLesson(lessonId: number, lessonTitle: string) {
    if (!window.confirm(`Les "${lessonTitle}" verwijderen?`)) return
    await db.lessons.delete(lessonId)
  }

  return (
    <div>
      <h1>{subject?.name ?? 'Vak'}</h1>

      <form onSubmit={addLesson} className="card">
        <label>
          Titel
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <PdfImport
          onText={(t) => setText((prev) => (prev ? prev + '\n\n' + t : t))}
        />

        <label>
          Tekst
          <textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>

        {error && <p className="error">{error}</p>}
        <button type="submit">Versturen</button>
      </form>

      {lessons?.map((l) => (
        <div key={l.id} className="card">
          {editingId === l.id ? (
            <>
              <label>
                Titel
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </label>

              <PdfImport
                onText={(t) =>
                  setEditText((prev) => (prev ? prev + '\n\n' + t : t))
                }
              />

              <label>
                Tekst
                <textarea
                  rows={8}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                />
              </label>

              <div className="row">
                <button onClick={() => saveEdit(l.id!)}>Opslaan</button>
                <button className="secondary" onClick={() => setEditingId(null)}>
                  Annuleren
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="row spread">
                <strong>{l.title}</strong>
                <div className="row">
                  <Link to={`/vakken/${subjectId}/les/${l.id}`}>Lezen</Link>
                  <button
                    className="secondary"
                    onClick={() => startEdit(l.id!, l.title, l.text)}
                  >
                    Wijzigen
                  </button>
                  <button className="danger" onClick={() => removeLesson(l.id!, l.title)}>
                    Verwijderen
                  </button>
                </div>
              </div>
              {l.text && <p style={{ whiteSpace: 'pre-wrap' }}>{l.text}</p>}
            </>
          )}
        </div>
      ))}
    </div>
  )
}