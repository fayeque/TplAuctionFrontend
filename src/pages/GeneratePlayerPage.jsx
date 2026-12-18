import { useEffect, useRef, useState } from "react"
import { ArrowLeft, AudioLines, CircleDot, Sparkles, Volume2, VolumeX } from "lucide-react"
import { Link } from "react-router-dom"
import "./GeneratePlayerPage.css"

const DEFAULT_RANGE = { min: 1, max: 16 }
const DRAW_STORAGE_KEY = "tplPlayerDraw"
const DRAW_DURATION = 3200
const MAX_NUMBER = 9999

const DRAW_SOUNDS = [
  {
    waveform: "triangle",
    beat: 0.24,
    backing: [220, 329.63, 440, 329.63],
    roll: [392, 440, 493.88, 587.33],
    reveal: [523.25, 659.25, 783.99],
    intro: "The next draw is underway!",
    result: (number) => `Player number ${number}, you're up for auction!`,
  },
  {
    waveform: "sine",
    beat: 0.33,
    backing: [523.25, 659.25, 783.99, 659.25],
    roll: [659.25, 783.99, 880, 1046.5],
    reveal: [783.99, 1046.5, 1318.51, 1046.5],
    intro: "Ready for the next player?",
    result: (number) => `The next player is number ${number}.`,
  },
  {
    waveform: "square",
    beat: 0.19,
    backing: [130.81, 196, 164.81, 261.63],
    roll: [196, 246.94, 261.63, 329.63],
    reveal: [392, 523.25, 659.25, 783.99],
    intro: "Here comes the next auction number!",
    result: (number) => `Please welcome player number ${number}!`,
  },
  {
    waveform: "triangle",
    beat: 0.29,
    backing: [293.66, 440, 392, 587.33],
    roll: [349.23, 523.25, 440, 698.46],
    reveal: [659.25, 523.25, 783.99],
    intro: "Let's see who's up next.",
    result: (number) => `Number ${number} is on the auction block!`,
  },
]

function readDrawState() {
  try {
    const saved = localStorage.getItem(DRAW_STORAGE_KEY)
    if (!saved) return { range: DEFAULT_RANGE, drawn: [] }
    const parsed = JSON.parse(saved)
    const { min, max } = parsed.range
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > MAX_NUMBER || min > max || !Array.isArray(parsed.drawn) || !parsed.drawn.every((number) => Number.isInteger(number) && number >= 1 && number <= MAX_NUMBER)) {
      throw new Error("Invalid saved draw")
    }
    return { range: { min, max }, drawn: [...new Set(parsed.drawn)] }
  } catch {
    return { range: DEFAULT_RANGE, drawn: [], error: "The saved draw could not be read. Check browser storage before continuing." }
  }
}

function randomFrom(numbers) {
  return numbers[Math.floor(Math.random() * numbers.length)]
}

function playTone(context, frequency, duration, start, volume, destination, waveform) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = waveform
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.015, duration / 4))
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

function announce(text, voice) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return
  try {
    const speech = new SpeechSynthesisUtterance(text)
    if (voice) speech.voice = voice
    speech.lang = voice?.lang || "en-US"
    speech.rate = 1.05
    speech.pitch = 1.08
    speech.volume = 1
    window.speechSynthesis.speak(speech)
  } catch { /* The draw works when speech is unavailable. */ }
}

function createDrawAudio(context, sound, duration) {
  const output = context.createGain()
  output.gain.value = 0.38
  output.connect(context.destination)
  const start = context.currentTime
  const seconds = duration / 1000
  const volume = sound.waveform === "square" ? 0.045 : 0.09
  for (let index = 0; index * sound.beat < seconds; index++) {
    const offset = index * sound.beat
    const note = sound.backing[index % sound.backing.length]
    const length = Math.min(sound.beat * 0.8, seconds - offset)
    playTone(context, note, length, start + offset, volume, output, sound.waveform)
  }
  return output
}

export default function GeneratePlayerPage() {
  const [drawState, setDrawState] = useState(readDrawState)
  const [minInput, setMinInput] = useState(() => String(drawState.range.min))
  const [maxInput, setMaxInput] = useState(() => String(drawState.range.max))
  const [error, setError] = useState(() => drawState.error || "")
  const [displayNumber, setDisplayNumber] = useState(null)
  const [status, setStatus] = useState("ready")
  const [soundOn, setSoundOn] = useState(true)
  const [voices, setVoices] = useState([])
  const { range, drawn } = drawState
  const drawnSet = new Set(drawn)
  const available = Array.from({ length: range.max - range.min + 1 }, (_, index) => range.min + index).filter((number) => !drawnSet.has(number))
  const timerRef = useRef(null)
  const audioRef = useRef(null)
  const drawAudioRef = useRef(null)
  const soundOnRef = useRef(true)
  const drawingRef = useRef(false)
  const preferredVoice = voices.find((voice) => /microsoft\s+mark\b/i.test(voice.name) && voice.lang.toLowerCase() === "en-us")
    || voices.find((voice) => voice.lang.toLowerCase() === "en-us")
    || voices.find((voice) => voice.default)
    || voices[0]

  useEffect(() => {
    if (!("speechSynthesis" in window)) return
    const updateVoices = () => setVoices(window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("en")))
    updateVoices()
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices)
    return () => window.speechSynthesis.removeEventListener("voiceschanged", updateVoices)
  }, [])

  useEffect(() => () => {
    window.clearTimeout(timerRef.current)
    if (drawAudioRef.current) drawAudioRef.current.disconnect()
    if (audioRef.current) audioRef.current.close().catch(() => {})
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
  }, [])

  const stopDrawAudio = () => {
    if (drawAudioRef.current) {
      drawAudioRef.current.disconnect()
      drawAudioRef.current = null
    }
  }

  const toggleSound = () => {
    const enabled = !soundOnRef.current
    soundOnRef.current = enabled
    setSoundOn(enabled)
    if (!enabled) {
      stopDrawAudio()
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    }
    if (audioRef.current) {
      const operation = enabled ? audioRef.current.resume() : audioRef.current.suspend()
      operation.catch(() => {})
    }
  }

  const saveDrawState = (nextState) => {
    try {
      localStorage.setItem(DRAW_STORAGE_KEY, JSON.stringify(nextState))
      setDrawState(nextState)
      setError("")
      return true
    } catch {
      setError("Could not save the draw in this browser. Please check browser storage and try again.")
      return false
    }
  }

  const applyRange = (event) => {
    event.preventDefault()
    const min = Number(minInput)
    const max = Number(maxInput)
    if (!minInput || !maxInput || !Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > MAX_NUMBER || min > max) {
      setError(`Enter whole numbers from 1 to ${MAX_NUMBER}; the start must not exceed the end.`)
      return
    }
    if (saveDrawState({ range: { min, max }, drawn })) {
      setDisplayNumber(null)
      setStatus("ready")
    }
  }

  const resetDraw = () => {
    if (window.confirm("Start a new round? This clears all previously drawn numbers in this browser.")) {
      if (saveDrawState({ range, drawn: [] })) {
        setDisplayNumber(null)
        setStatus("ready")
      }
    }
  }

  const startDraw = () => {
    if (drawingRef.current || !available.length || drawState.error) return
    drawingRef.current = true
    setError("")
    setStatus("drawing")

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const duration = reducedMotion ? 250 : DRAW_DURATION
    const sound = DRAW_SOUNDS[drawn.length % DRAW_SOUNDS.length]
    let context = null
    if (soundOnRef.current) {
      stopDrawAudio()
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
      if (!reducedMotion) announce(sound.intro, preferredVoice)
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext
        if (AudioContext) {
          context = audioRef.current || new AudioContext()
          audioRef.current = context
          if (context.state === "suspended") context.resume().catch(() => {})
          drawAudioRef.current = createDrawAudio(context, sound, duration)
        }
      } catch {
        context = null
      }
    }

    const start = performance.now()
    const result = randomFrom(available)

    const tick = () => {
      const elapsed = performance.now() - start
      if (elapsed >= duration) {
        const saved = saveDrawState({ range, drawn: [...drawn, result] })
        setDisplayNumber(saved ? result : null)
        setStatus(saved ? "complete" : "ready")
        drawingRef.current = false
        if (!saved) return
        if (soundOnRef.current) {
          if (context?.state === "running" && drawAudioRef.current) {
            try {
              const now = context.currentTime
              sound.reveal.forEach((note, index) => {
                const length = index === sound.reveal.length - 1 ? 0.32 : 0.15
                const volume = sound.waveform === "square" ? 0.1 : 0.18
                playTone(context, note, length, now + index * 0.11, volume, drawAudioRef.current, sound.waveform)
              })
            } catch { /* Audio is optional; the draw still completes. */ }
          }
          if ("speechSynthesis" in window) window.speechSynthesis.cancel()
          announce(sound.result(result), preferredVoice)
        }
        return
      }

      setDisplayNumber(randomFrom(available))
      if (soundOnRef.current && context?.state === "running" && drawAudioRef.current) {
        const note = sound.roll[Math.floor((elapsed / duration) * sound.roll.length)]
        try { playTone(context, note, 0.07, context.currentTime, 0.07, drawAudioRef.current, sound.waveform) } catch { /* Audio is optional. */ }
      }
      timerRef.current = window.setTimeout(tick, 65 + Math.floor((elapsed / duration) ** 2 * 190))
    }

    tick()
  }

  return (
    <main className="draw-page min-h-screen px-4 py-4 text-foreground sm:px-6 sm:py-5">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to teams
          </Link>
          <button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Turn sound off" : "Turn sound on"} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary">
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
            Sound {soundOn ? "on" : "off"}
          </button>
        </div>

        <section aria-labelledby="range-heading" className="mt-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="range-heading" className="text-lg font-bold text-foreground">Draw range</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Choose the first and last player numbers. Previously drawn numbers stay excluded.</p>
            </div>
            <div className="rounded-full border border-primary/30 px-3 py-1 text-sm font-semibold text-primary">{available.length} remaining</div>
          </div>
          <form onSubmit={applyRange} noValidate className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-28 flex-1">
              <label htmlFor="draw-min" className="mb-1 block text-sm font-semibold text-foreground">From</label>
              <input id="draw-min" type="number" min="1" max={MAX_NUMBER} step="1" value={minInput} onChange={(event) => setMinInput(event.target.value)} disabled={status === "drawing"} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
            </div>
            <div className="min-w-28 flex-1">
              <label htmlFor="draw-max" className="mb-1 block text-sm font-semibold text-foreground">To</label>
              <input id="draw-max" type="number" min="1" max={MAX_NUMBER} step="1" value={maxInput} onChange={(event) => setMaxInput(event.target.value)} disabled={status === "drawing"} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
            </div>
            <button type="submit" disabled={status === "drawing" || !!drawState.error} className="rounded-lg border border-primary px-5 py-2 text-sm font-bold text-primary transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50">Apply range</button>
          </form>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        </section>

        <section aria-labelledby="draw-stage-heading" className="draw-stage mt-4 overflow-hidden rounded-3xl border border-border bg-card text-center">
          <div className="draw-stage-top flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-muted-foreground sm:px-6">
            <span className="inline-flex items-center gap-2"><CircleDot className="h-4 w-4 text-primary" aria-hidden="true" /> TPL Auction</span>
            <h1 id="draw-stage-heading" className="text-primary">Player draw</h1>
          </div>

          <div className="draw-content">
            <div className={`draw-machine ${status === "drawing" ? "is-drawing" : ""} ${status === "complete" ? "is-complete" : ""}`} aria-hidden="true">
              <div className="draw-ring draw-ring-outer"></div>
              <div className="draw-ring draw-ring-inner"></div>
              <div className="draw-number-panel">
                <span className="draw-number-label">PLAYER NO.</span>
                <span className={`draw-number ${displayNumber >= 100 ? "draw-number-large" : ""}`}>{displayNumber === null ? "--" : String(displayNumber).padStart(2, "0")}</span>
                <span className="draw-number-status">{status === "drawing" ? "SELECTING" : status === "complete" ? "SELECTED" : "READY TO DRAW"}</span>
              </div>
            </div>
            <p className="sr-only" role="status" aria-live="polite">{status === "drawing" ? "Drawing a number" : status === "complete" ? `Selected number ${displayNumber}` : "Ready to draw"}</p>

            <div className="draw-controls">
              <div className="draw-actions">
                <button type="button" onClick={startDraw} disabled={status === "drawing" || !available.length || !!drawState.error} className="draw-button inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-black uppercase tracking-wider text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70">
                  {status === "drawing" ? <AudioLines className="h-4 w-4" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
                  {status === "drawing" ? "Drawing..." : !available.length ? "All numbers drawn" : status === "complete" ? "Draw again" : "Generate number"}
                </button>
                {status === "complete" && displayNumber !== null && (
                  <Link
                    to={`/playerDetails/${displayNumber}`}
                    className="inline-flex items-center justify-center rounded-xl border border-primary px-4 py-2.5 text-sm font-bold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    View player #{displayNumber}
                  </Link>
                )}
              </div>
              <p className="text-sm text-muted-foreground">Drawing from <span className="font-bold text-foreground">{range.min}–{range.max}</span> · No repeats in this round</p>
            </div>
          </div>
        </section>
        <section aria-labelledby="drawn-heading" className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="drawn-heading" className="text-lg font-bold text-foreground">Drawn numbers <span className="text-muted-foreground">({drawn.length})</span></h2>
              <p className="mt-1 text-sm text-muted-foreground">Saved in this browser, even after a refresh.</p>
            </div>
            <button type="button" onClick={resetDraw} disabled={!drawn.length || status === "drawing" || !!drawState.error} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary disabled:opacity-50">Start new round</button>
          </div>
          {drawn.length > 0 && <div className="mt-4 flex flex-wrap gap-2" aria-label="Previously drawn numbers">{drawn.map((number) => <span key={number} className="rounded-lg bg-background px-3 py-2 text-sm font-bold text-primary">{number}</span>)}</div>}
        </section>
      </div>
    </main>
  )
}
