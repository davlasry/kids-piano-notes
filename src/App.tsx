import { useState } from 'react'
import { NOTES, type Note } from './notes'
import { playChime, playNote } from './audio'

const ROUNDS = 5

function pickTarget(prev?: Note): Note {
  const pool = NOTES.filter((n) => n.id !== prev?.id)
  return pool[Math.floor(Math.random() * pool.length)]
}

export default function App() {
  const [target, setTarget] = useState(() => pickTarget())
  const [stars, setStars] = useState(0)
  const [wobble, setWobble] = useState<string | null>(null)
  const done = stars >= ROUNDS

  function tap(note: Note) {
    playNote(note.midi)
    if (done) return
    if (note.id === target.id) {
      setTimeout(playChime, 250)
      setStars((s) => s + 1)
      setTarget(pickTarget(target))
    } else {
      setWobble(note.id)
      setTimeout(() => setWobble(null), 400)
    }
  }

  function restart() {
    setStars(0)
    setTarget(pickTarget())
  }

  return (
    <main className="app">
      <header className="stars" aria-label={`${stars} of ${ROUNDS} stars`}>
        {Array.from({ length: ROUNDS }, (_, i) => (
          <span key={i} className={i < stars ? 'star on' : 'star'}>★</span>
        ))}
      </header>

      <section className="prompt">
        {done ? (
          <button className="card again" onClick={restart}>🦁 Yay! Play again</button>
        ) : (
          <button className="card" style={{ color: target.color }} onClick={() => playNote(target.midi)}>
            <span className="solfege">{target.solfege}</span>
            <span className="letter">{target.id}</span>
          </button>
        )}
      </section>

      <section className="keyboard">
        {NOTES.map((n) => (
          <button
            key={n.id}
            className={wobble === n.id ? 'key wobble' : 'key'}
            onPointerDown={() => tap(n)}
            aria-label={`${n.solfege} ${n.id}`}
          >
            <span className="dot" style={{ background: n.color }} />
            <span className="label">{n.solfege}</span>
            <span className="label small">{n.id}</span>
          </button>
        ))}
      </section>
    </main>
  )
}
