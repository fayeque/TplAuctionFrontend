import { useEffect, useRef, useState } from "react"
import { ArrowLeft, AudioLines, CircleDot, Sparkles, Volume2, VolumeX } from "lucide-react"
import { Link } from "react-router-dom"
import "./GeneratePlayerPage.css"

const DRAW_RANGE = { min: 1, max: 16 }
const DRAW_DURATION = 3200

function randomNumber({ min, max }) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function playTone(context, frequency, duration, start = context.currentTime) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = "sine"
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.06, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

export default function GeneratePlayerPage() {
  const [displayNumber, setDisplayNumber] = useState(null)
  const [status, setStatus] = useState("ready")
  const [soundOn, setSoundOn] = useState(true)
  const timerRef = useRef(null)
  const audioRef = useRef(null)
  const drawingRef = useRef(false)

  useEffect(() => () => {
    window.clearTimeout(timerRef.current)
    if (audioRef.current) audioRef.current.close().catch(() => {})
  }, [])

  const startDraw = () => {
    if (drawingRef.current) return
    drawingRef.current = true
    setStatus("drawing")

    let context = null
    if (soundOn) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext
        if (AudioContext) {
          context = audioRef.current || new AudioContext()
          audioRef.current = context
          if (context.state === "suspended") context.resume().catch(() => {})
        }
      } catch {
        context = null
      }
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const duration = reducedMotion ? 250 : DRAW_DURATION
    const start = performance.now()
    const result = randomNumber(DRAW_RANGE)

    const tick = () => {
      const elapsed = performance.now() - start
      if (elapsed >= duration) {
        setDisplayNumber(result)
        setStatus("complete")
        drawingRef.current = false
        if (context && context.state === "running") {
          try {
            const now = context.currentTime
            playTone(context, 523.25, 0.22, now)
            playTone(context, 659.25, 0.22, now + 0.12)
            playTone(context, 783.99, 0.4, now + 0.24)
          } catch { /* Audio is optional; the draw still completes. */ }
        }
        return
      }

      setDisplayNumber(randomNumber(DRAW_RANGE))
      if (context && context.state === "running") {
        try { playTone(context, 300 + Math.random() * 120, 0.05) } catch { /* Audio is optional. */ }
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
          <button type="button" onClick={() => setSoundOn((value) => !value)} aria-pressed={soundOn} aria-label={soundOn ? "Turn sound off" : "Turn sound on"} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary">
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
            Sound {soundOn ? "on" : "off"}
          </button>
        </div>

        <section className="draw-stage mt-7 overflow-hidden rounded-3xl border border-border bg-card text-center sm:mt-8">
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
                <span className="draw-number">{displayNumber === null ? "--" : String(displayNumber).padStart(2, "0")}</span>
                <span className="draw-number-status">{status === "drawing" ? "SELECTING" : status === "complete" ? "SELECTED" : "READY TO DRAW"}</span>
              </div>
            </div>
            <p className="sr-only" role="status" aria-live="polite">{status === "drawing" ? "Drawing a number" : status === "complete" ? `Selected number ${displayNumber}` : "Ready to draw"}</p>

            <button type="button" onClick={startDraw} disabled={status === "drawing"} className="draw-button mt-7 inline-flex min-w-56 items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-black uppercase tracking-wider text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70">
              {status === "drawing" ? <AudioLines className="h-5 w-5" aria-hidden="true" /> : <Sparkles className="h-5 w-5" aria-hidden="true" />}
              {status === "drawing" ? "Drawing..." : status === "complete" ? "Draw again" : "Generate number"}
            </button>
            <p className="mt-4 text-sm text-muted-foreground">Drawing from <span className="font-bold text-foreground">{DRAW_RANGE.min}–{DRAW_RANGE.max}</span> · Each draw is random</p>
          </div>
        </section>
      </div>
    </main>
  )
}
