import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from './db'

export default function Subjects() {
  const subjects = useLiveQuery(() => db.subjects.orderBy('createdAt').toArray())
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState('')

  async function addSubject(e: React.FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) {
      setError('Vul eerst de naam van een vak in.')
      return
    }
    const exists = await db.subjects
      .filter((s) => s.name.toLowerCase() === clean.toLowerCase())
      .count()
    if (exists > 0) {
      setError('Dit vak bestaat al.')
      return
    }
    await db.subjects.add({ name: clean, createdAt: Date.now() } as never)
    setName('')
    setError('')
  }

  function startEdit(id: number, current: string) {
    setEditingId(id)
    setEditName(current)
    setError('')
  }

  async function saveEdit(id: number) {
    const clean = editName.trim()
    if (!clean) {
      setError('De naam van het vak mag niet leeg zijn.')
      return
    }
    await db.subjects.update(id, { name: clean })
    setEditingId(null)
    setError('')
  }

  async function removeSubject(id: number, subjectName: string) {
    const ok = window.confirm(
      `Ben je zeker dat je "${subjectName}" wilt verwijderen?`,
    )
    if (ok) {
      await db.subjects.delete(id)
    }
  }

  return (
    <div>
      <h1>Mijn vakken</h1>

      <form className="card row" onSubmit={addSubject}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Naam van het vak (bv. Fysica)"
          aria-label="Naam van het vak"
        />
        <button type="submit">Vak toevoegen</button>
      </form>

      {error && <p className="warning">{error}</p>}

      {subjects && subjects.length === 0 && (
        <p className="muted">
          Je hebt nog geen vakken. Voeg hierboven je eerste vak toe.
        </p>
      )}

      {subjects?.map((s) => (
        <div key={s.id} className="card row spread">
          {editingId === s.id ? (
            <>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                aria-label="Nieuwe naam"
              />
              <div className="row">
                <button onClick={() => saveEdit(s.id)}>Opslaan</button>
                <button
                  className="secondary"
                  onClick={() => setEditingId(null)}
                >
                  Annuleren
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to={`/vakken/${s.id}`}>
                <strong>{s.name}</strong>
              </Link>
              <div className="row">
                <button
                  className="secondary"
                  onClick={() => startEdit(s.id, s.name)}
                >
                  Naam wijzigen
                </button>
                <button
                  className="danger"
                  onClick={() => removeSubject(s.id, s.name)}
                >
                  Verwijderen
                </button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}