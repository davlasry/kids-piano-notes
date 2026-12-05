// Synth placeholder until the piano samples land: no network, so it works offline from day one.
let ctx: AudioContext | null = null

function audio(): AudioContext {
  ctx ??= new AudioContext()
  // iOS starts the context suspended until a user gesture
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function playNote(midi: number, duration = 0.9, when = 0) {
  const ac = audio()
  const t = ac.currentTime + when
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.5, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  gain.connect(ac.destination)
  for (const [type, mult, level] of [['triangle', 1, 1], ['sine', 2, 0.3]] as const) {
    const osc = ac.createOscillator()
    const g = ac.createGain()
    osc.type = type
    osc.frequency.value = hz(midi) * mult
    g.gain.value = level
    osc.connect(g).connect(gain)
    osc.start(t)
    osc.stop(t + duration)
  }
}

export function playChime() {
  ;[72, 76, 79].forEach((m, i) => playNote(m, 0.5, i * 0.08))
}
