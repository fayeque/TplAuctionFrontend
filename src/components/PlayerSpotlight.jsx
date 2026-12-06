import { UserRound } from "lucide-react"

export default function PlayerSpotlight({ player, serialNo, teams, apiBaseUrl, canAssignPlayer, soldPrice, setSoldPrice, selectedTeamId, setSelectedTeamId, submitting, onSold, onUnsold }) {
  const isSold = Boolean(player.soldTo)
  const wicketKeeper = player.wicketKeeper === true || String(player.wicketKeeper).toLowerCase() === "true"

  return (
    <section className="player-stage" aria-label="Player presentation">
      <div className="player-stage-header">
        <span>Player presentation / TPL auction</span>
        <span className="player-stage-live"><span aria-hidden="true" />{isSold ? "Sold" : "On the block"}</span>
      </div>
      <div className="player-stage-content">
        <div className="player-portrait">
          {player.pictureUrl ? (
            <img src={`${apiBaseUrl}${player.pictureUrl}`} alt={player.playerName} />
          ) : (
            <div className="player-portrait-empty"><UserRound size={72} aria-hidden="true" /><span>No photo available</span></div>
          )}
          <div className="player-portrait-label"><strong>{String(player.serialNo || serialNo).padStart(2, "0")}</strong><span>Player number<br /><small>Up for auction</small></span></div>
        </div>
        <div className="player-info">
          <div className="player-intro">
            <div className="player-eyebrow">Player reveal</div>
            <h1>{player.playerName}</h1>
            <div className="player-role">{player.role || "Player"}{wicketKeeper ? " / Wicketkeeper" : ""}</div>
          </div>
          <div className="player-stats">
            <div><span>Base price</span><strong>₹ {player.basePrice != null ? Number(player.basePrice).toLocaleString("en-IN") : "—"}</strong></div>
            <div><span>Age</span><strong>{player.age ? `${player.age} years` : "—"}</strong></div>
          </div>
          {isSold && <p className="player-sold-notice">This player has already been sold.</p>}
          {canAssignPlayer && (
            <form onSubmit={onSold} className="player-auction-form">
              <div className="player-form-fields">
                <div><label htmlFor="auction-team">Sold to team</label><select id="auction-team" value={selectedTeamId} onChange={(event) => setSelectedTeamId(event.target.value)} required disabled={submitting || isSold}><option value="">Select a team</option>{teams.map((team) => <option key={team._id || team.id} value={team._id || team.id}>{team.teamName}</option>)}</select></div>
                <div><label htmlFor="auction-price">Sold amount (₹)</label><input id="auction-price" type="number" min="0.01" step="0.01" value={soldPrice} onChange={(event) => setSoldPrice(event.target.value)} placeholder="Enter amount" required disabled={submitting || isSold} /></div>
              </div>
              <div className="player-actions"><button type="submit" className="player-sold-button" disabled={submitting || isSold}>{submitting ? "Saving..." : "Sold"}</button><button type="button" className="player-unsold-button" onClick={onUnsold} disabled={submitting || isSold}>Unsold</button></div>
              <p className="player-form-note">Unsold displays an announcement only; it does not update the auction record.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
