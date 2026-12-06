import { useEffect, useState } from "react"
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "sonner"
import Header from "./components/Header"
import HomePage from "./pages/HomePage"
import AddPlayerPage from "./pages/AddPlayerPage"
import AddTeamPage from "./pages/AddTeamPage"
import PlayerDetailsPage from "./pages/PlayerDetailsPage"
import TeamDetailsPage from "./pages/TeamDetailsPage"
import AllPlayerPage from "./pages/AllPlayerPage"
import GeneratePlayerPage from "./pages/GeneratePlayerPage"

function hasAdminCode() {
  try {
    return localStorage.getItem("tplPasscode")?.toUpperCase() === "ABC123"
  } catch {
    return false
  }
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(hasAdminCode)

  useEffect(() => {
    const syncAdmin = (event) => {
      if (event.key === "tplPasscode" || event.key === null) setIsAdmin(hasAdminCode())
    }
    window.addEventListener("storage", syncAdmin)
    return () => window.removeEventListener("storage", syncAdmin)
  }, [])

  const loginAdmin = (code) => {
    if (code.trim() !== "ABC123") return false
    try {
      localStorage.setItem("tplPasscode", "ABC123")
      setIsAdmin(true)
      return true
    } catch {
      return false
    }
  }

  const logoutAdmin = () => {
    try {
      localStorage.removeItem("tplPasscode")
    } catch {
      // Keep the current UI locked if browser storage is unavailable.
    }
    setIsAdmin(false)
  }

  return (
    <Router>
      <Toaster position="top-center" richColors />
      <Header isAdmin={isAdmin} onAdminLogin={loginAdmin} onAdminLogout={logoutAdmin} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/addPlayer" element={<AddPlayerPage />} />
        <Route path="/addTeam" element={<AddTeamPage />} />
        <Route path="/playerDetails/:serialNo" element={<PlayerDetailsPage />} />
        <Route path="/team/:teamId" element={<TeamDetailsPage />} />
        <Route path="/players" element={<AllPlayerPage />} />
        <Route path="/generate-player" element={isAdmin ? <GeneratePlayerPage /> : <Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
