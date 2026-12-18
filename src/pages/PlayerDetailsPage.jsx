"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import useSWR from "swr"
import { toast } from "sonner"
import PlayerSpotlight from "../components/PlayerSpotlight"
import TeamPurseBoard from "../components/TeamPurseBoard"
import AuctionResultDialog from "../components/AuctionResultDialog"
import "./PlayerDetailsPage.css"
import { API_BASE_URL, AUCTION_YEAR } from "../api"

async function fetchAuctionData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error("Unable to load auction data. Please try again.")
  const result = await response.json()
  if (!result.data) throw new Error("Unable to load auction data. Please try again.")
  return result
}

function findMalePlayerVoice(voices) {
  return voices.find((voice) => /^hi(?:-|$)/i.test(voice.lang) && /\b(?:Madhur|Hemant|male)\b/i.test(voice.name))
    || voices.find((voice) => /^en-IN$/i.test(voice.lang) && /\b(?:Prabhat|Ravi|male)\b/i.test(voice.name))
    || voices.find((voice) => /^en(?:-|$)/i.test(voice.lang) && /\b(?:Mark|David|Guy|male)\b/i.test(voice.name))
}

function speakAnnouncement(text, { language = "en-US", preferredVoice } = {}) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    const hindi = language === "hi-IN"
    const voice = preferredVoice
      || voices.find((item) => /microsoft\s+mark\b/i.test(item.name) && item.lang.toLowerCase() === "en-us")
      || voices.find((item) => item.lang.toLowerCase() === "en-us")
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang ?? language
    utterance.rate = hindi ? 0.95 : 1.05
    utterance.pitch = hindi ? 1 : 1.08
    utterance.volume = 1
    window.speechSynthesis.speak(utterance)
  } catch { /* The result remains visible when speech is unavailable. */ }
}

export default function PlayerDetailsPage() {
  const { serialNo } = useParams()
  const playerMenuRef = useRef(null)
  const pendingVoiceRef = useRef(null)
  const { data: playerResponse, error: playerError, isLoading: playerLoading, mutate: refreshPlayer } = useSWR(`${API_BASE_URL}/api/player/${serialNo}?year=${AUCTION_YEAR}`, fetchAuctionData)
  const player = playerResponse?.data
  const teamListUrl = player
    ? `${API_BASE_URL}/api/team/all${player.year == null ? "" : `?year=${player.year}`}`
    : null
  const { data: teamsResponse, error: teamsError, isLoading: teamsLoading, mutate: refreshTeams } = useSWR(teamListUrl, fetchAuctionData)
  const [soldPrice, setSoldPrice] = useState("")
  const [selectedTeamId, setSelectedTeamId] = useState("")
  const [editingPlayerId, setEditingPlayerId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const teams = Array.isArray(teamsResponse?.data)
    ? teamsResponse.data.filter((team) => (team.year ?? null) === (player?.year ?? null))
    : []
  const canAssignPlayer = typeof window !== "undefined" && localStorage.getItem("tplPasscode") === "abc123"

  const isEditingSale = Boolean(player?.soldTo) && editingPlayerId === player._id
  const isLoading = (playerLoading && !playerResponse) || (teamsLoading && !teamsResponse)
  const hasLoadError = Boolean((!playerResponse && playerError) || (!teamsResponse && teamsError) || !player)
  const playerName = player?.playerName
  const canReadName = typeof window !== "undefined"
    && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window

  const cancelPendingVoice = useCallback(() => {
    pendingVoiceRef.current?.()
    pendingVoiceRef.current = null
  }, [])

  const readPlayerName = useCallback((manual = false) => {
    if (!playerName || !canReadName) return
    cancelPendingVoice()

    const speech = window.speechSynthesis
    const announceName = (preferredVoice) => speakAnnouncement(playerName, {
      language: "hi-IN", preferredVoice,
    })
    const voice = findMalePlayerVoice(speech.getVoices())
    if (voice) {
      announceName(voice)
      return
    }

    const onVoicesChanged = () => {
      const availableVoice = findMalePlayerVoice(speech.getVoices())
      if (availableVoice) {
        cancelPendingVoice()
        announceName(availableVoice)
      }
    }
    const timer = window.setTimeout(() => {
      cancelPendingVoice()
      if (manual) toast.error("No supported male voice is available in this browser.")
    }, 800)
    speech.addEventListener("voiceschanged", onVoicesChanged)
    pendingVoiceRef.current = () => {
      window.clearTimeout(timer)
      speech.removeEventListener("voiceschanged", onVoicesChanged)
    }
  }, [playerName, canReadName, cancelPendingVoice])

  useEffect(() => {
    if (isLoading || hasLoadError) return

    const frame = window.requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      playerMenuRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "instant" : "smooth" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [serialNo, isLoading, hasLoadError])

  useEffect(() => {
    if (isLoading || hasLoadError || !playerName || !canReadName) return

    const frame = window.requestAnimationFrame(() => readPlayerName())
    return () => {
      window.cancelAnimationFrame(frame)
      window.speechSynthesis.cancel()
      cancelPendingVoice()
    }
  }, [serialNo, isLoading, hasLoadError, playerName, canReadName, readPlayerName, cancelPendingVoice])

  function clearSaleForm() {
    setEditingPlayerId(null)
    setSoldPrice("")
    setSelectedTeamId("")
  }

  function editSale() {
    setSelectedTeamId(String(player.soldTo))
    setSoldPrice(String(player.soldPrice ?? ""))
    setEditingPlayerId(player._id)
  }

  async function saveSale(teamId, price) {
    const correction = Boolean(player.soldTo)
    const path = correction ? `${player._id}/sale` : "assign"
    setSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/player/${path}`, {
        method: correction ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player._id, teamId, soldPrice: price, year: player.year ?? undefined }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || result.message || "Failed to update the player sale")

      const { player: updatedPlayer, teams: updatedTeams } = result.data
      const teamsById = new Map(updatedTeams.map((team) => [String(team._id), team]))
      await Promise.all([
        refreshPlayer({ ...playerResponse, data: { ...player, ...updatedPlayer } }, { revalidate: false }),
        refreshTeams((current) => ({
          ...current,
          data: (current?.data ?? teams).map((team) => teamsById.get(String(team._id)) ?? team),
        }), { revalidate: false }),
      ])
      clearSaleForm()

      if (teamId === null) {
        setResult({ type: "unsold", persisted: true })
        toast.success("Player marked unsold and team purse updated")
      } else if (correction) {
        toast.success("Sale and team purses updated")
      } else {
        const teamName = teamsById.get(teamId).teamName
        setResult({ type: "sold", teamName, price: updatedPlayer.soldPrice })
        cancelPendingVoice()
        speakAnnouncement(`Congratulations! ${player.playerName} is sold to ${teamName} for ${updatedPlayer.soldPrice.toLocaleString("en-IN")} rupees!`)
        toast.success("Player successfully assigned!")
      }
    } catch (error) {
      toast.error(error.message || "Failed to update the player sale")
    } finally {
      setSubmitting(false)
    }
  }

  function handleSold(event) {
    event.preventDefault()
    const price = Number(soldPrice)
    if (!selectedTeamId || !soldPrice.trim() || !Number.isFinite(price) || price < 0) {
      toast.error("Select a team and enter a valid sold amount.")
      return
    }
    void saveSale(selectedTeamId, price)
  }

  function handleUnsold() {
    if (!player.soldTo) {
      setResult({ type: "unsold" })
    } else if (window.confirm(`Mark ${player.playerName} unsold and refund the team purse?`)) {
      void saveSale(null, 0)
    }
  }

  if (isLoading) {
    return <main className="player-page-status" role="status">Loading player details...</main>
  }
  if (hasLoadError) {
    return <main className="player-page-status" role="alert">Unable to load player details. Please try again.</main>
  }

  return (
    <main className="player-page">
      <div className="player-page-inner">
        <div ref={playerMenuRef} className="player-page-top">
          <Link to={canAssignPlayer ? "/generate-player" : "/"} className="player-back-link">
            {canAssignPlayer ? "← Back to draw" : "← Back to teams"}
          </Link>
          <span>Live auction / Player #{player.serialNo || serialNo}</span>
        </div>
        <div className="player-auction-layout">
          <PlayerSpotlight
            player={player} serialNo={serialNo} teams={teams} canAssignPlayer={canAssignPlayer}
            soldPrice={soldPrice} setSoldPrice={setSoldPrice} selectedTeamId={selectedTeamId}
            setSelectedTeamId={setSelectedTeamId} submitting={submitting}
            isEditingSale={isEditingSale} onEditSale={editSale} onCancelEdit={clearSaleForm}
            onSold={handleSold} onUnsold={handleUnsold}
            onReadName={canReadName && playerName ? () => readPlayerName(true) : undefined}
          />
          <TeamPurseBoard teams={teams} />
        </div>
      </div>
      {result && <AuctionResultDialog result={result} playerName={player.playerName} serialNo={player.serialNo || serialNo} onClose={() => setResult(null)} />}
    </main>
  )
}
