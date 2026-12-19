import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import Subjects from './Subjects'
import Lessons from './Lessons'
import LessonRead from './LessonRead'

function Home() {
  return (
    <div>
      <h1>Welkom bij Studie</h1>
      <p>
        Hier kan je stap voor stap leren, op je eigen tempo. Begin met je
        vakken toe te voegen.
      </p>
      <p className="muted">
        Alles wat je invoert blijft op deze computer, in deze browser.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <header className="topbar">
        <NavLink to="/">Start</NavLink>
        <NavLink to="/vakken">Mijn vakken</NavLink>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/vakken" element={<Subjects />} />
          <Route path="/vakken/:subjectId" element={<Lessons />} />
          <Route path="/vakken/:subjectId/les/:lessonId" element={<LessonRead />} />
        </Routes>
      </main>
    </HashRouter>
  )
}