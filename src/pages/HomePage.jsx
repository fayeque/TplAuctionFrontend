"use client"

import { useState, useEffect } from "react"
import { ArrowUpRight, Shield, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Link } from "react-router-dom"
import { API_BASE_URL, AUCTION_YEAR, backendAssetUrl } from "../api"
import "./HomePage.css"

const formatAmount = new Intl.NumberFormat("en-IN")

export default function HomePage() {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        setLoading(true)
        const response = await fetch(`${API_BASE_URL}/api/team/all?year=${AUCTION_YEAR}`)

        if (!response.ok) {
          throw new Error("Failed to fetch teams")
        }

        const data = await response.json()
        setTeams(data.data)
      } catch (error) {
        console.error("Error fetching teams:", error)
        toast.error("Failed to load teams. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchTeams()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" aria-hidden="true"></div>
          <p role="status" className="text-muted-foreground font-semibold">Loading teams...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-4">
          <h2 className="text-2xl font-bold tracking-tight lg:text-3xl">Teams</h2>
        </div>

        {teams.length === 0 ? (
          <div className="text-center py-12">
            <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" aria-hidden="true" />
            <p className="text-muted-foreground">No teams found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {teams.map((team) => {
              const pursePercent = team.purseAmount > 0
                ? Math.max(0, Math.min(100, (team.availablePurse / team.purseAmount) * 100))
                : 0

              return (
                <article
                  key={team._id}
                  className="team-dashboard-card relative isolate overflow-hidden rounded-xl border border-slate-700/80 transition-colors hover:border-primary/60 focus-within:border-primary"
                >
                  {team.teamLogo && (
                    <img
                      src={backendAssetUrl(team.teamLogo)}
                      alt=""
                      aria-hidden="true"
                      className="team-logo-watermark"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true }}
                    />
                  )}
                  <div className="relative flex h-full flex-col p-3 sm:p-5">
                    <div className="mb-4">
                      <h3 className="break-words text-base font-bold leading-tight text-white sm:text-lg">{team.teamName}</h3>
                      <p className="mt-1 break-words text-xs text-slate-300">{team.ownerName}</p>
                    </div>
                    <dl className="mt-auto">
                      <div>
                        <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                          <Wallet className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" /> Available Purse
                        </dt>
                        <dd className="mt-1 text-xl font-bold tabular-nums tracking-tight text-primary sm:text-2xl">
                          {formatAmount.format(team.availablePurse)}
                          <span className="my-3 block h-1 overflow-hidden rounded-full bg-slate-600/75" aria-hidden="true">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${pursePercent}%` }} />
                          </span>
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <dt className="text-xs text-slate-300">Total Purse</dt>
                          <dd className="font-semibold tabular-nums text-white">{formatAmount.format(team.purseAmount)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-300">Players Bought</dt>
                          <dd className="font-semibold tabular-nums text-white">{team.totalPlayersBought ?? 0}</dd>
                        </div>
                      </div>
                    </dl>
                    <Link
                      to={`/team/${team._id}`}
                      aria-label={`View players for ${team.teamName}`}
                      className="mt-4 flex items-center justify-between gap-2 rounded-md border border-amber-400/25 bg-slate-950/70 px-2.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      View Players
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
