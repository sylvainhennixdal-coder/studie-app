import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { db, type Lesson } from './db'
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
    const lesson: Omit<Lesson, 'id'> = {
      subjectId: id,
      title: cleanTitle,
      text: text.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await db.lessons.add(lesson as Lesson)
    setTitle('')
    setText('')
    setError('')
  }

  function startEdit(lessonId: number, t: string, body: string) {
    setEditingId(lessonId)
    setEditTitle(t)
    setEditText(body)
    setError('')
  }

  async function saveEdit(lessonId: number) {
    const cleanTitle = editTitle.trim()
    if (!cleanTitle) {
      setError('De titel mag niet leeg zijn.')
      return
    }
    await db.lessons.update(lessonId, {
      title: cleanTitle,
      text: editText.trim(),
      updatedAt: Date.now(),
    })
    setEditingId(null)
    setError('')
  }

  async function removeLesson(lessonId: number, t: string) {
    const ok = window.confirm(`Ben je zeker dat je de les "${t}" wilt verwijderen?`)
    if (ok) {
      await db.lessons.delete(lessonId)
    }
  }

  return (
    <div>
      <p>
        <Link to="/vakken">← Terug naar mijn vakken</Link>
      </p>
      <h1>{subject?.name ?? 'Vak'}</h1>

      <form onSubmit={addLesson} style={{ marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Titel van de les"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ width: '100%', marginBottom: '0.5rem' }}
        />
        <PdfImport onText={(t) => setText((prev) => (prev ? prev + '\n\n' + t : t))} />
        <textarea
          placeholder="Tekst van de les"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Tekst van de les"
          rows={8}
          style={{ width: '100%', marginBottom: '0.5rem' }}
        />
        <button type="submit">Les opslaan</button>
      </form>

      {error && <p className="warning">{error}</p>}

      {lessons && lessons.length === 0 && (
        <p className="muted">
          Nog geen lessen in dit vak. Voeg hierboven je eerste les toe.
        </p>
      )}

      {lessons?.map((l) => (
        <div key={l.id} className="card" style={{ marginBottom: '1rem' }}>
          {editingId === l.id ? (
            <>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                style={{ width: '100%', marginBottom: '0.5rem' }}
              />
              <PdfImport onText={(t) => setEditText((prev) => (prev ? prev + '\n\n' + t : t))} />
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                aria-label="Tekst van de les bewerken"
                rows={8}
                style={{ width: '100%', marginBottom: '0.5rem' }}
              />
              <div className="row">
                <button onClick={() => saveEdit(l.id)}>Opslaan</button>
                <button className="secondary" onClick={() => setEditingId(null)}>
                  Annuleren
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{l.title}</strong>
                <div className="row">
                  <Link to={`/vakken/${subjectId}/les/${l.id}`}>Lezen</Link>
                  <button className="secondary" onClick={() => startEdit(l.id, l.title, l.text)}>
                    Wijzigen
                  </button>
                  <button className="danger" onClick={() => removeLesson(l.id, l.title)}>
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