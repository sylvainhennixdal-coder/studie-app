import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { db, type Lesson } from './db'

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
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [notFound, setNotFound] = useState(false)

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

  useEffect(() => {
    db.lessons.get(Number(lessonId)).then((l) => {
      if (l) setLesson(l)
      else setNotFound(true)
    })
  }, [lessonId])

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

      <article style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: 18 }}>
        {lesson.text || 'Deze les heeft nog geen tekst.'}
      </article>
    </div>
  )
}