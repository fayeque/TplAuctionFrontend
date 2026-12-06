import { useEffect, useRef, useState } from "react"
import { ArrowLeft, AudioLines, CircleDot, Sparkles, Volume2, VolumeX } from "lucide-react"
import { Link } from "react-router-dom"
import "./GeneratePlayerPage.css"

const DEFAULT_RANGE = { min: 1, max: 16 }
const DRAW_STORAGE_KEY = "tplPlayerDraw"
const DRAW_DURATION = 3200
const MAX_NUMBER = 9999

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

function playTone(context, frequency, duration, start = context.currentTime, volume = 0.18, destination = context.destination) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = "triangle"
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

function announce(text, voice, onEnd) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return
  try {
    const speech = new SpeechSynthesisUtterance(text)
    if (voice) speech.voice = voice
    speech.lang = voice?.lang || "en-US"
    speech.rate = 1.05
    speech.pitch = 1.08
    speech.volume = 1
    speech.onend = onEnd || null
    speech.onerror = onEnd || null
    window.speechSynthesis.speak(speech)
  } catch { /* The draw works when speech is unavailable. */ }
}

function createBackgroundMusic(context) {
  const output = context.createGain()
  output.gain.value = 0.32
  output.connect(context.destination)
  const notes = [220, 277.18, 329.63, 440, 329.63, 277.18, 246.94, 329.63]
  const start = context.currentTime
  for (let index = 0; index < 28; index += 1) {
    playTone(context, notes[index % notes.length], 0.24, start + index * 0.28, 0.1, output)
    if (index % 4 === 0) playTone(context, 110, 0.35, start + index * 0.28, 0.12, output)
  }
  output.gain.setValueAtTime(0.32, start + 7.4)
  output.gain.exponentialRampToValueAtTime(0.0001, start + 7.9)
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
  const [voiceId, setVoiceId] = useState("")
  const { range, drawn } = drawState
  const drawnSet = new Set(drawn)
  const available = Array.from({ length: range.max - range.min + 1 }, (_, index) => range.min + index).filter((number) => !drawnSet.has(number))
  const timerRef = useRef(null)
  const audioRef = useRef(null)
  const musicRef = useRef(null)
  const soundOnRef = useRef(true)
  const drawingRef = useRef(false)
  const preferredVoice = voices.find((voice) => voice.voiceURI === voiceId)
    || voices.find((voice) => /natural|neural|enhanced|premium/i.test(voice.name))
    || voices.find((voice) => /google/i.test(voice.name))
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
    if (musicRef.current) musicRef.current.disconnect()
    if (audioRef.current) audioRef.current.close().catch(() => {})
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
  }, [])

  const stopMusic = () => {
    if (musicRef.current) {
      musicRef.current.disconnect()
      musicRef.current = null
    }
  }

  const previewVoice = () => {
    if (!soundOnRef.current || !("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    announce("Get ready for the next player selection!", preferredVoice)
  }

  const toggleSound = () => {
    const enabled = !soundOnRef.current
    soundOnRef.current = enabled
    setSoundOn(enabled)
    if (!enabled) {
      stopMusic()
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

    let context = null
    if (soundOnRef.current) {
      stopMusic()
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
      announce("New player selection starts! Get ready!", preferredVoice)
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext
        if (AudioContext) {
          context = audioRef.current || new AudioContext()
          audioRef.current = context
          if (context.state === "suspended") context.resume().catch(() => {})
          musicRef.current = createBackgroundMusic(context)
        }
      } catch {
        context = null
      }
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const duration = reducedMotion ? 250 : DRAW_DURATION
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
          if (context && context.state === "running") {
            try {
              const now = context.currentTime
              playTone(context, 523.25, 0.22, now, 0.22)
              playTone(context, 659.25, 0.22, now + 0.12, 0.22)
              playTone(context, 783.99, 0.4, now + 0.24, 0.22)
            } catch { /* Audio is optional; the draw still completes. */ }
          }
          const currentMusic = musicRef.current
          announce(`Let's begin the auction for player number ${result}!`, preferredVoice, () => {
            if (musicRef.current === currentMusic) stopMusic()
          })
        }
        return
      }

      setDisplayNumber(randomFrom(available))
      if (soundOnRef.current && context && context.state === "running") {
        try { playTone(context, 440 + (elapsed / duration) * 220, 0.08, context.currentTime, 0.07) } catch { /* Audio is optional. */ }
      }
      timerRef.current = window.setTimeout(tick, 65 + Math.floor((elapsed / duration) ** 2 * 190))
    }

    tick()
  }

  return (
    <main className="draw-page min-h-screen px-4 py-8 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to teams
          </Link>
          <button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Turn sound off" : "Turn sound on"} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary">
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
            Sound {soundOn ? "on" : "off"}
          </button>
        </div>

        <section aria-labelledby="announcer-heading" className="mt-7 rounded-2xl border border-border bg-card p-5 sm:mt-8 sm:p-6">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-48 flex-1">
              <label id="announcer-heading" htmlFor="announcer-voice" className="mb-1 block text-sm font-semibold text-foreground">Announcer voice</label>
              <select id="announcer-voice" value={voiceId} onChange={(event) => setVoiceId(event.target.value)} disabled={status === "drawing" || !voices.length} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60">
                <option value="">Automatic voice</option>
                {voices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}
              </select>
            </div>
            <button type="button" onClick={previewVoice} disabled={!soundOn || status === "drawing" || !("speechSynthesis" in window)} className="rounded-lg border border-primary px-5 py-2 text-sm font-bold text-primary transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50">Preview voice</button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Choose from the English voices available on this device. Music plays during the draw.</p>
        </section>

        <section aria-labelledby="range-heading" className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="range-heading" className="text-lg font-bold text-foreground">Draw range</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Choose the first and last player numbers. Previously drawn numbers stay excluded.</p>
            </div>
            <div className="rounded-full border border-primary/30 px-3 py-1 text-sm font-semibold text-primary">{available.length} remaining</div>
          </div>
          <form onSubmit={applyRange} noValidate className="mt-5 flex flex-wrap items-end gap-3">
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

        <section className="draw-stage mt-5 overflow-hidden rounded-3xl border border-border bg-card text-center">
          <div className="draw-stage-top flex items-center justify-between gap-3 border-b border-border px-5 py-4 text-xs font-bold uppercase tracking-widest text-muted-foreground sm:px-8">
            <span className="inline-flex items-center gap-2"><CircleDot className="h-4 w-4 text-primary" aria-hidden="true" /> TPL Auction</span>
            <span className="text-primary">The player draw</span>
          </div>

          <div className="draw-content px-4 pb-9 pt-7 sm:px-8 sm:pb-12 sm:pt-9">
            <p className="draw-eyebrow text-xs font-bold uppercase tracking-widest text-primary">The next number is yours</p>
            <h1 className="mt-3 text-balance text-3xl font-black tracking-tight text-foreground sm:text-4xl">Let the draw begin.</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">One click. One number. Let&apos;s see who&apos;s up next.</p>

            <div className={`draw-machine mx-auto mt-7 ${status === "drawing" ? "is-drawing" : ""} ${status === "complete" ? "is-complete" : ""}`} aria-hidden="true">
              <div className="draw-ring draw-ring-outer"></div>
              <div className="draw-ring draw-ring-inner"></div>
              <div className="draw-number-panel">
                <span className="draw-number-label">PLAYER NO.</span>
                <span className={`draw-number ${displayNumber >= 100 ? "draw-number-large" : ""}`}>{displayNumber === null ? "--" : String(displayNumber).padStart(2, "0")}</span>
                <span className="draw-number-status">{status === "drawing" ? "SELECTING" : status === "complete" ? "SELECTED" : "READY TO DRAW"}</span>
              </div>
            </div>
            <p className="sr-only" role="status" aria-live="polite">{status === "drawing" ? "Drawing a number" : status === "complete" ? `Selected number ${displayNumber}` : "Ready to draw"}</p>

            <button type="button" onClick={startDraw} disabled={status === "drawing" || !available.length || !!drawState.error} className="draw-button mt-7 inline-flex min-w-56 items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-black uppercase tracking-wider text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70">
              {status === "drawing" ? <AudioLines className="h-5 w-5" aria-hidden="true" /> : <Sparkles className="h-5 w-5" aria-hidden="true" />}
              {status === "drawing" ? "Drawing..." : !available.length ? "All numbers drawn" : status === "complete" ? "Draw again" : "Generate number"}
            </button>
            {status === "complete" && displayNumber !== null && (
              <div className="mt-4">
                <Link
                  to={`/playerDetails/${displayNumber}`}
                  className="inline-flex min-w-56 items-center justify-center rounded-xl border border-primary px-8 py-3 text-sm font-bold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  View player #{displayNumber}
                </Link>
              </div>
            )}
            <p className="mt-4 text-sm text-muted-foreground">Drawing from <span className="font-bold text-foreground">{range.min}–{range.max}</span> · No repeats in this round</p>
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
