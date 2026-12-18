import { useEffect, useRef, useState } from "react"
import { Copy, Pencil, Search, Trash2, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import useSWR from "swr"
import { API_BASE_URL, AUCTION_YEAR, backendAssetUrl } from "../api"

const playerUrl = `${API_BASE_URL}/api/player`
const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"

async function request(url, options) {
  const response = await fetch(url, options)
  const result = await response.json().catch(() => null)
  if (!response.ok || (!Array.isArray(result?.data) && !result?.data?._id)) {
    throw new Error(result?.error || result?.message || "Player request failed. Please try again.")
  }
  return result.data
}

function PlayerPhoto({ player, className }) {
  const [failed, setFailed] = useState(false)
  const path = player.pictureUrl
  if (!path || failed) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 ${className}`}>
        <UserRound className="h-5 w-5" aria-hidden="true" />
      </span>
    )
  }
  const src = backendAssetUrl(path)
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`shrink-0 rounded-xl bg-slate-100 object-cover ${className}`} />
}

function PlayerEditor({ player, onSave, onClose, copyingTo2026 = false }) {
  const dialog = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    setError("")
    const fields = new FormData(event.currentTarget)
    const changes = {}

    for (const field of ["playerName", "serialNo", "role", "wicketKeeper", "age", "basePrice", "pictureUrl"]) {
      const input = fields.get(field)
      if (input === null) continue
      const value = input.trim()
      if (value === String(player[field] ?? "")) continue
      changes[field] = ["serialNo", "age", "basePrice"].includes(field)
        ? (value === "" ? null : Number(value))
        : (field === "pictureUrl" && value === "" ? null : value)
    }

    if (!copyingTo2026 && !Object.keys(changes).length) {
      onClose()
      return
    }

    setSaving(true)
    try {
      await onSave(player._id, changes)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="player-editor-title"
      onCancel={(event) => { event.preventDefault(); if (!saving) onClose() }}
      className="m-auto max-h-[90vh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <PlayerPhoto player={player} className="h-12 w-12" />
          <div className="min-w-0">
            <h2 id="player-editor-title" className="text-lg font-bold">
              {copyingTo2026 ? `Copy ${player.playerName} to 2026` : `Edit ${player.playerName}`}
            </h2>
            <p className="text-sm text-slate-600">
              {copyingTo2026 ? "The 2026 copy starts unsold." : `Year ${player.year ?? "Unassigned"} · Serial #${player.serialNo}`}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} disabled={saving} aria-label="Close editor" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-4 p-5 sm:p-6" aria-busy={saving}>
        <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
            <span>Player name</span>
            <input name="playerName" required defaultValue={player.playerName} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>{copyingTo2026 ? "2026 serial number" : "Serial number"}</span>
            <input name="serialNo" type="number" min="1" step="1" required defaultValue={player.serialNo} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Age</span>
            <input name="age" type="number" min="1" step="1" defaultValue={player.age ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Role</span>
            <select name="role" defaultValue={player.role ?? ""} className={inputClass}>
              <option value="" disabled>Select a role</option>
              <option value="Batsman">Batsman</option>
              <option value="Bowler">Bowler</option>
              <option value="Allrounder">Allrounder</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Wicket keeper</span>
            <select name="wicketKeeper" defaultValue={player.wicketKeeper ?? ""} className={inputClass}>
              <option value="" disabled>Select an option</option>
              <option value="True">Yes</option>
              <option value="False">No</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Base price</span>
            <input name="basePrice" type="number" min="0" step="any" defaultValue={player.basePrice ?? ""} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
            <span>Photo URL</span>
            <input name="pictureUrl" defaultValue={player.pictureUrl ?? ""} placeholder="https://… or /uploads/…" className={inputClass} />
          </label>
        </fieldset>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
            {copyingTo2026 ? (saving ? "Copying…" : "Copy to 2026") : (saving ? "Saving…" : "Save changes")}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default function UpdatePlayerPage() {
  const { data, error, isLoading, mutate } = useSWR(playerUrl, request)
  const [search, setSearch] = useState("")
  const [year, setYear] = useState(String(AUCTION_YEAR))
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [playerToCopy, setPlayerToCopy] = useState(null)
  const [deletingPlayerId, setDeletingPlayerId] = useState(null)

  const players = data ?? []
  const copiedPlayerIds = new Set(players.filter((player) => player.year === 2026).map((player) => player.rolloverSourceId))
  const loadingRoster = isLoading && !data
  const years = [...new Set([AUCTION_YEAR, ...players.map((player) => player.year).filter((value) => value != null)])]
    .sort((a, b) => b - a)
  const term = search.trim().toLowerCase()
  const visible = players.filter((player) => {
    const matchesYear = !year || (year === "unassigned" ? player.year == null : String(player.year) === year)
    return matchesYear && (!term || player.playerName?.toLowerCase().includes(term) || String(player.serialNo).includes(term))
  }).sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.serialNo - b.serialNo)

  async function save(playerId, updates) {
    const updated = await request(`${playerUrl}/${playerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    await mutate((current) => current?.map((player) => player._id === updated._id ? updated : player), { revalidate: false })
    setSelectedPlayer(null)
    toast.success("Player details updated")
  }

  async function copyTo2026(playerId, updates) {
    const copy = await request(`${playerUrl}/${playerId}/copy-to-2026`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    await mutate((current = []) => [...current.filter((entry) => entry._id !== copy._id), copy], { revalidate: false })
    setPlayerToCopy(null)
    toast.success(`${copy.playerName} is ready for the 2026 auction at #${copy.serialNo}`)
  }

  async function deleteFrom2026(player) {
    if (!window.confirm(`Delete ${player.playerName} (#${player.serialNo}) from the 2026 auction?`)) return

    setDeletingPlayerId(player._id)
    try {
      await request(`${playerUrl}/${player._id}`, { method: "DELETE" })
      await mutate((current = []) => current.filter((entry) => entry._id !== player._id), { revalidate: false })
      toast.success(`${player.playerName} was removed from the 2026 auction`)
    } catch (deleteError) {
      toast.error(deleteError.message)
    } finally {
      setDeletingPlayerId(null)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl space-y-5">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Update players</h1>
        <section aria-label="Player roster" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end sm:p-5">
            <label className="flex-1 space-y-1.5 text-sm font-medium text-slate-700">
              <span>Search players</span>
              <span className="relative block">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or serial number" className={`${inputClass} pl-9`} />
              </span>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:w-48">
              <span>Auction year</span>
              <select value={year} onChange={(event) => setYear(event.target.value)} className={inputClass}>
                <option value="">All years</option>
                {years.map((value) => <option key={value} value={value}>{value}</option>)}
                {players.some((player) => player.year == null) && <option value="unassigned">Unassigned</option>}
              </select>
            </label>
          </div>
          {loadingRoster && <p role="status" className="p-5 text-sm text-slate-600">Loading players…</p>}
          {error && (
            <div className="flex flex-wrap items-center gap-3 p-5 text-sm">
              <p role="alert" className="text-red-800">{error.message}</p>
              <button type="button" onClick={() => mutate()} className="font-semibold text-blue-700 underline">Try again</button>
            </div>
          )}
          {!loadingRoster && !error && !visible.length && <p role="status" className="p-5 text-sm text-slate-600">No players match your search.</p>}
          {visible.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    {["Player", "Serial no.", "Year", "Role", "Age", "Wicket keeper", "Base price", "Auction result", "Actions"].map((label) =>
                      <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{label}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((player) => (
                    <tr key={player._id} className="text-slate-700 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setSelectedPlayer(player)} aria-label={`Edit ${player.playerName}, year ${player.year ?? "unassigned"}, serial ${player.serialNo}`} className="flex items-center gap-2.5 whitespace-nowrap rounded-md text-left font-semibold text-blue-800 hover:underline">
                          <PlayerPhoto key={player.pictureUrl} player={player} className="h-9 w-9" />
                          {player.playerName}
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
                        </button>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{player.serialNo}</td>
                      <td className="px-4 py-3 tabular-nums">{player.year ?? "Unassigned"}</td>
                      <td className="px-4 py-3">{player.role ?? "—"}</td>
                      <td className="px-4 py-3 tabular-nums">{player.age ?? "—"}</td>
                      <td className="px-4 py-3">{({ True: "Yes", False: "No" })[player.wicketKeeper] ?? "—"}</td>
                      <td className="px-4 py-3 tabular-nums">{player.basePrice ?? "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {player.soldTo?.teamName
                          ? `${player.soldTo.teamName} · ${player.soldPrice ?? 0}`
                          : (player.soldPrice > 0 ? `Sold for ${player.soldPrice}` : "Unsold")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {player.year !== 2026 && (
                          copiedPlayerIds.has(player._id) ? (
                            <span className="text-sm text-slate-500">Copied to 2026</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPlayerToCopy(player)}
                              aria-label={`Copy ${player.playerName}, serial ${player.serialNo}, to 2026`}
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                            >
                              <Copy aria-hidden="true" className="h-4 w-4" />
                              Copy to 2026
                            </button>
                          )
                        )}
                        {player.year === 2026 && player.soldTo == null && (player.soldPrice == null || player.soldPrice === 0) && (
                          <button
                            type="button"
                            onClick={() => deleteFrom2026(player)}
                            disabled={deletingPlayerId !== null}
                            aria-label={`Delete ${player.playerName}, serial ${player.serialNo}, from 2026`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-2.5 py-1.5 font-medium text-red-800 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                            {deletingPlayerId === player._id ? "Deleting…" : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      {selectedPlayer && <PlayerEditor key={selectedPlayer._id} player={selectedPlayer} onSave={save} onClose={() => setSelectedPlayer(null)} />}
      {playerToCopy && <PlayerEditor key={playerToCopy._id} player={playerToCopy} onSave={copyTo2026} onClose={() => setPlayerToCopy(null)} copyingTo2026 />}
    </main>
  )
}
