import { useState } from "react"
import { Shuffle, User } from "lucide-react"

export default function GeneratePlayerPage() {
  const [player, setPlayer] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  const generatePlayer = async () => {
    setLoading(true)
    setMessage("")
    try {
      const response = await fetch("https://tplauctionbackend.onrender.com/api/player/summary/all")
      if (!response.ok) throw new Error("Unable to load players. Please try again.")
      const result = await response.json()
      if (!result.success || !Array.isArray(result.data)) throw new Error("Unable to load players. Please try again.")
      const available = result.data.filter((entry) => entry.soldPrice === "Yet to be sold")
      if (!available.length) {
        setPlayer(null)
        setMessage("No unsold players are available.")
        return
      }
      setPlayer(available[Math.floor(Math.random() * available.length)])
    } catch (error) {
      setPlayer(null)
      setMessage(error.message || "Unable to load players. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <Shuffle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-3xl font-bold text-amber-400">Generate Player</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">Randomly select an unsold player from the auction roster.</p>
        <button type="button" onClick={generatePlayer} disabled={loading} className="mt-6 rounded-lg bg-amber-500 px-6 py-3 font-bold text-slate-900 transition hover:bg-amber-400 disabled:opacity-50">
          {loading ? "Loading players..." : player ? "Generate another player" : "Generate player"}
        </button>
        <div aria-live="polite" className="mt-8">
          {message && <p className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-slate-200">{message}</p>}
          {player && (
            <article className="rounded-xl border border-slate-700 bg-slate-800/80 p-6">
              {player.pictureUrl ? (
                <img src={`https://tplauctionbackend.onrender.com${player.pictureUrl}`} alt={player.playerName} className="mx-auto h-28 w-28 rounded-full object-cover ring-2 ring-amber-500" />
              ) : (
                <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-slate-700 text-slate-300"><User className="h-12 w-12" aria-hidden="true" /></div>
              )}
              <h3 className="mt-4 text-2xl font-bold">{player.playerName}</h3>
              {player.age && <p className="mt-1 text-sm text-slate-300">{player.age} years old</p>}
              <p className="mt-3 text-sm font-semibold text-amber-400">Yet to be sold</p>
            </article>
          )}
        </div>
      </div>
    </main>
  )
}
