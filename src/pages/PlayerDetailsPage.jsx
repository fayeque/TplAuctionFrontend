"use client"

import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import useSWR from "swr"
import { toast } from "sonner"
import PlayerSpotlight from "../components/PlayerSpotlight"
import TeamPurseBoard from "../components/TeamPurseBoard"
import AuctionResultDialog from "../components/AuctionResultDialog"
import "./PlayerDetailsPage.css"

// API base URL - change to your backend
const API_BASE_URL = "https://tplauctionbackend.onrender.com"

async function fetchAuctionData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error("Unable to load auction data. Please try again.")
  const result = await response.json()
  if (!result.data) throw new Error("Unable to load auction data. Please try again.")
  return result
}

function speakAnnouncement(text) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    const voice = voices.find((item) => /microsoft\s+mark\b/i.test(item.name) && item.lang.toLowerCase() === "en-us")
      || voices.find((item) => item.lang.toLowerCase() === "en-us")
    if (voice) utterance.voice = voice
    utterance.lang = "en-US"
    utterance.rate = 1.05
    utterance.pitch = 1.08
    utterance.volume = 1
    window.speechSynthesis.speak(utterance)
  } catch { /* The result remains visible when speech is unavailable. */ }
}

export default function PlayerDetailsPage() {
  const { serialNo } = useParams()
  const { data: playerResponse, error: playerError, isLoading: playerLoading, mutate: refreshPlayer } = useSWR(`${API_BASE_URL}/api/player/${serialNo}`, fetchAuctionData)
  const { data: teamsResponse, error: teamsError, isLoading: teamsLoading, mutate: refreshTeams } = useSWR(`${API_BASE_URL}/api/team/all`, fetchAuctionData)
  const [soldPrice, setSoldPrice] = useState("")
  const [selectedTeamId, setSelectedTeamId] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const player = playerResponse?.data
  const teams = Array.isArray(teamsResponse?.data) ? teamsResponse.data : []
  const canAssignPlayer = typeof window !== "undefined" && localStorage.getItem("tplPasscode") === "abc123"

  const handleSold = async (event) => {
    event.preventDefault()
    const selectedTeam = teams.find((team) => String(team._id || team.id) === selectedTeamId)
    const price = Number(soldPrice)
    if (!selectedTeam || !Number.isFinite(price) || price <= 0) {
      toast.error("Select a team and enter a valid sold amount.")
      return
    }
    setSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/player/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player._id, teamId: selectedTeamId, soldPrice: price }),
      })
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || "Failed to assign player")
      }
      setResult({ type: "sold", teamName: selectedTeam.teamName, price })
      speakAnnouncement(`Congratulations! ${player.playerName} is sold to ${selectedTeam.teamName} for ${price.toLocaleString("en-IN")} rupees!`)
      toast.success("Player successfully assigned!")
      setSoldPrice("")
      setSelectedTeamId("")
      await refreshPlayer({ ...playerResponse, data: { ...player, soldTo: selectedTeamId, soldPrice: price } }, { revalidate: false })
      try {
        await Promise.all([refreshPlayer(), refreshTeams()])
      } catch {
        toast.error("Player was sold, but the latest auction data could not be refreshed.")
      }
    } catch (error) {
      toast.error(error.message || "Failed to assign player")
    } finally {
      setSubmitting(false)
    }
  }

  if ((playerLoading && !playerResponse) || (teamsLoading && !teamsResponse)) {
    return <main className="player-page-status" role="status">Loading player details...</main>
  }
  if ((!playerResponse && playerError) || (!teamsResponse && teamsError) || !player) {
    return <main className="player-page-status" role="alert">Unable to load player details. Please try again.</main>
  }

  return (
    <main className="player-page">
      <div className="player-page-inner">
        <div className="player-page-top"><Link to={canAssignPlayer ? "/generate-player" : "/"} className="player-back-link">{canAssignPlayer ? "← Back to draw" : "← Back to teams"}</Link><span>Live auction / Player #{player.serialNo || serialNo}</span></div>
        <PlayerSpotlight player={player} serialNo={serialNo} teams={teams} apiBaseUrl={API_BASE_URL} canAssignPlayer={canAssignPlayer} soldPrice={soldPrice} setSoldPrice={setSoldPrice} selectedTeamId={selectedTeamId} setSelectedTeamId={setSelectedTeamId} submitting={submitting} onSold={handleSold} onUnsold={() => setResult({ type: "unsold" })} />
        <TeamPurseBoard teams={teams} />
      </div>
      {result && <AuctionResultDialog result={result} playerName={player.playerName} serialNo={player.serialNo || serialNo} onClose={() => setResult(null)} />}
    </main>
  )
}
