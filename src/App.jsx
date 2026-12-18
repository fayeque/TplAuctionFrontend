import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "sonner"
import Header from "./components/Header"
import HomePage from "./pages/HomePage"
import AddPlayerPage from "./pages/AddPlayerPage"
import UpdatePlayerPage from "./pages/UpdatePlayerPage"
import AddTeamPage from "./pages/AddTeamPage"
import PlayerDetailsPage from "./pages/PlayerDetailsPage"
import TeamDetailsPage from "./pages/TeamDetailsPage"
import AllPlayerPage from "./pages/AllPlayerPage"
import GeneratePlayerPage from "./pages/GeneratePlayerPage.jsx"

export default function App() {
  const isAdmin = localStorage.getItem("tplPasscode") === "abc123"

  return (
    <Router>
      <Toaster position="top-center" richColors />
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/addPlayer" element={<AddPlayerPage />} />
        <Route path="/updatePlayer" element={isAdmin ? <UpdatePlayerPage /> : <Navigate to="/" replace />} />
        <Route path="/addTeam" element={<AddTeamPage />} />
        <Route path="/playerDetails/:serialNo" element={<PlayerDetailsPage />} />
        <Route path="/team/:teamId" element={<TeamDetailsPage />} />
        <Route path="/players" element={<AllPlayerPage />} />
        <Route path="/generate-player" element={isAdmin ? <GeneratePlayerPage /> : <Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
