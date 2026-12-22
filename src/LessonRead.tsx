import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Lesson } from './db'
import { buildExercisePrompt } from './ExercisePrompt'
import { parseExerciseFile, type ExerciseFile } from './exerciseTypes'

const STUDY_MINUTES = 20
const BREAK_MINUTES = 5

function pickDutchVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => v.lang === 'nl-BE') ||
    voices.find((v) => v.lang === 'nl-NL') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('nl'))
  )
}

export default function LessonRead() {
  const { subjectId, lessonId } = useParams()
  const lessonIdNum = Number(lessonId)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [notFound, setNotFound] = useState(false)

  // Oefeningen opgeslagen voor deze les
  const savedExercises = useLiveQuery(
    () => db.exercises.where('lessonId').equals(lessonIdNum).sortBy('createdAt'),
    [lessonIdNum],
  )
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [shown, setShown] = useState<Record<number, boolean>>({})

  // Minuteur
  const [isBreak, setIsBreak] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(STUDY_MINUTES * 60)
  const [running, setRunning] = useState(false)

  // Audio
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [rate, setRate] = useState(1)
  const [message, setMessage] = useState('')
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null)

  // Prompt d'exercices
  const [promptText, setPromptText] = useState('')
  const [copied, setCopied] = useState(false)

  // Import des exercices (JSON collé)
  const [jsonInput, setJsonInput] = useState('')
  const [importError, setImportError] = useState('')
  const [importPreview, setImportPreview] = useState<ExerciseFile | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    db.lessons.get(lessonIdNum).then((l) => {
      if (l) setLesson(l)
      else setNotFound(true)
    })
  }, [lessonIdNum])

  // Minuteur : une fois par seconde
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s > 1) return s - 1
        setIsBreak((b) => !b)
        return (isBreak ? STUDY_MINUTES : BREAK_MINUTES) * 60
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [running, isBreak])

  // Arrêter la lecture en quittant la page
  useEffect(() => {
    return () => window.speechSynthesis?.cancel()
  }, [])

  function readAloud() {
    if (!lesson) return
    const synth = window.speechSynthesis
    synth.cancel()
    const voice = pickDutchVoice()
    if (!voice) {
      setMessage(
        'Geen Nederlandse stem gevonden. Controleer de spraakinstellingen van Windows of Chrome.',
      )
      return
    }
    setMessage('')
    const text = `${lesson.title}. ${lesson.text}`
    const utter = new SpeechSynthesisUtterance(text)
    utter.voice = voice
    utter.lang = voice.lang
    utter.rate = rate
    utter.onend = () => {
      setSpeaking(false)
      setPaused(false)
    }
    utter.onerror = () => {
      setSpeaking(false)
      setPaused(false)
      setMessage('Het voorlezen is mislukt. Probeer het opnieuw.')
    }
    utterRef.current = utter
    synth.speak(utter)
    setSpeaking(true)
    setPaused(false)
  }

  function togglePause() {
    const synth = window.speechSynthesis
    if (paused) {
      synth.resume()
      setPaused(false)
    } else {
      synth.pause()
      setPaused(true)
    }
  }

  function stopReading() {
    window.speechSynthesis.cancel()
    setSpeaking(false)
    setPaused(false)
  }

  function changeRate(value: number) {
    setRate(value)
    if (speaking) {
      setMessage('Druk opnieuw op Voorlezen om de nieuwe snelheid te horen.')
      stopReading()
    }
  }

  function checkExercises() {
    setImportError('')
    setImportPreview(null)
    try {
      const file = parseExerciseFile(jsonInput)
      setImportPreview(file)
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Onbekende fout.')
    }
  }

  // Remplace les exercices de la leçon par ceux du JSON
  async function saveExercises() {
    if (!importPreview) return
    setSaving(true)
    setImportError('')
    try {
      const now = Date.now()
      await db.transaction('rw', db.exercises, async () => {
        await db.exercises.where('lessonId').equals(lessonIdNum).delete()
        await db.exercises.bulkAdd(
          importPreview.exercises.map((ex, i) => ({
            lessonId: lessonIdNum,
            question: ex.question,
            answer: ex.answer,
            explanation: ex.explanation,
            createdAt: now + i,
          })),
        )
      })
      setAnswers({})
      setShown({})
      setJsonInput('')
      setImportPreview(null)
      setMessage('Oefeningen opgeslagen.')
    } catch {
      setImportError('Opslaan is mislukt. Probeer het opnieuw.')
    } finally {
      setSaving(false)
    }
  }

  if (notFound) {
    return (
      <div>
        <p className="warning">Deze les bestaat niet meer.</p>
        <Link to={`/vakken/${subjectId}`}>← Terug naar de lessen</Link>
      </div>
    )
  }

  if (!lesson) return <p className="muted">Laden…</p>

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div>
      <p>
        <Link to={`/vakken/${subjectId}`}>← Terug naar de lessen</Link>
      </p>
      <h1>{lesson.title}</h1>

      <section className="card">
        <p>
          <strong>{isBreak ? 'Pauze' : 'Studeermoment'}</strong>
        </p>
        <p style={{ fontSize: 32, margin: '8px 0' }}>
          {minutes}:{seconds}
        </p>
        <p className="muted">
          {isBreak
            ? 'Ontspan even. Drink iets en kijk weg van het scherm.'
            : 'Lees rustig de les. Neem na 20 minuten een pauze.'}
        </p>
        <div className="row">
          <button onClick={() => setRunning((r) => !r)}>
            {running ? 'Pauzeren' : 'Starten'}
          </button>
          <button
            className="secondary"
            onClick={() => {
              setRunning(false)
              setIsBreak(false)
              setSecondsLeft(STUDY_MINUTES * 60)
            }}
          >
            Opnieuw
          </button>
        </div>
      </section>

      <section className="card">
        <div className="row">
          <button onClick={readAloud}>Voorlezen</button>
          <button className="secondary" onClick={togglePause} disabled={!speaking}>
            {paused ? 'Verder' : 'Pauzeren'}
          </button>
          <button className="secondary" onClick={stopReading} disabled={!speaking}>
            Stoppen
          </button>
          <label>
            Snelheid:{' '}
            <select value={rate} onChange={(e) => changeRate(Number(e.target.value))}>
              <option value={0.8}>Langzaam</option>
              <option value={1}>Normaal</option>
              <option value={1.2}>Snel</option>
            </select>
          </label>
        </div>
        {message && <p className="warning">{message}</p>}
      </section>

      <section className="card">
        <div className="row">
          <button
            onClick={() => {
              setPromptText(buildExercisePrompt(lesson.title, lesson.text))
              setCopied(false)
            }}
          >
            Prompt d'exercices maken
          </button>
          {promptText && (
            <button
              className="secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(promptText)
                setCopied(true)
              }}
            >
              {copied ? 'Gekopieerd ✓' : 'Kopiëren'}
            </button>
          )}
        </div>
        {promptText && (
          <textarea
            readOnly
            value={promptText}
            rows={12}
            aria-label="Prompt d'exercices"
            style={{ width: '100%', marginTop: '0.5rem' }}
          />
        )}
      </section>

      <section className="card">
        <h2>Oefeningen importeren</h2>
        <p className="muted">
          Plak hier het JSON-antwoord van de AI. De vorige oefeningen van deze les worden vervangen.
        </p>
        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          rows={8}
          aria-label="JSON met oefeningen"
          style={{ width: '100%' }}
        />
        <div className="row" style={{ marginTop: '0.5rem' }}>
          <button onClick={checkExercises} disabled={!jsonInput.trim()}>
            Controleren
          </button>
          {importPreview && (
            <button onClick={saveExercises} disabled={saving}>
              {saving ? 'Opslaan…' : 'Opslaan'}
            </button>
          )}
        </div>
        {importError && <p className="warning">{importError}</p>}
        {importPreview && (
          <p>✓ {importPreview.exercises.length} oefeningen gevonden.</p>
        )}
      </section>

      <section className="card">
        <h2>Oefeningen</h2>
        {savedExercises && savedExercises.length === 0 && (
          <p className="muted">Nog geen oefeningen voor deze les.</p>
        )}
        {savedExercises?.map((ex, i) => (
          <div key={ex.id} style={{ marginBottom: '1rem' }}>
            <p>
              <strong>
                {i + 1}. {ex.question}
              </strong>
            </p>
            <input
              value={answers[ex.id!] ?? ''}
              onChange={(e) => setAnswers({ ...answers, [ex.id!]: e.target.value })}
              aria-label={`Antwoord op oefening ${i + 1}`}
              style={{ width: '100%' }}
            />
            <div className="row" style={{ marginTop: '0.25rem' }}>
              <button
                className="secondary"
                onClick={() => setShown({ ...shown, [ex.id!]: true })}
              >
                Nakijken
              </button>
            </div>
            {shown[ex.id!] && (
              <div className="card">
                <p>
                  <strong>Antwoord:</strong> {ex.answer}
                </p>
                <p className="muted">{ex.explanation}</p>
              </div>
            )}
          </div>
        ))}
      </section>

      <article style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: 18 }}>
        {lesson.text || 'Deze les heeft nog geen tekst.'}
      </article>
    </div>
  )
}