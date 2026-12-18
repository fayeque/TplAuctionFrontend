import { UserRound, Volume2 } from "lucide-react"
import { AUCTION_YEAR, backendAssetUrl } from "../api"

export default function PlayerSpotlight({
  player, serialNo, teams, canAssignPlayer, soldPrice, setSoldPrice, selectedTeamId,
  setSelectedTeamId, submitting, isEditingSale, onEditSale, onCancelEdit, onSold, onUnsold, onReadName,
}) {
  const isSold = Boolean(player.soldTo)
  const soldTeam = teams.find((team) => String(team._id || team.id) === String(player.soldTo))
  const wicketKeeper = player.wicketKeeper === true || String(player.wicketKeeper).toLowerCase() === "true"
  const previousSale = player.previousYearSale
  const previousSaleDetails = previousSale && [
    previousSale.teamName,
    (previousSale.teamName || previousSale.soldPrice > 0) && previousSale.soldPrice != null
      ? `₹ ${Number(previousSale.soldPrice).toLocaleString("en-IN")}`
      : null,
  ].filter(Boolean).join(" · ")
  const previousSaleLabel = previousSale === undefined ? "History unavailable"
    : previousSale === null ? "NA"
      : previousSaleDetails || "Unsold"

  return (
    <section className="player-stage" aria-label="Player presentation">
      <div className="player-stage-header">
        <div className="player-stage-number">
          <span>Player #{String(player.serialNo || serialNo).padStart(2, "0")}</span>
          {onReadName && (
            <button type="button" className="player-read-name" onClick={onReadName} aria-label="Read player name aloud" title="Read player name aloud">
              <Volume2 size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <span className="player-stage-live"><span aria-hidden="true" />{isSold ? "Sold" : "On the block"}</span>
      </div>
      <div className="player-stage-content">
        <div className="player-portrait">
          {player.pictureUrl ? (
            <img src={backendAssetUrl(player.pictureUrl)} alt={player.playerName} />
          ) : (
            <div className="player-portrait-empty"><UserRound size={72} aria-hidden="true" /><span>No photo available</span></div>
          )}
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
            <p className="player-previous-sale">
              <b>{previousSale?.year ?? AUCTION_YEAR - 1} auction</b> · {previousSaleLabel}
            </p>
          </div>
          {isSold && (
            <p className="player-sold-notice">
              {soldTeam ? `Sold to ${soldTeam.teamName}` : "Sold"} · ₹ {Number(player.soldPrice ?? 0).toLocaleString("en-IN")}
            </p>
          )}
          {canAssignPlayer && isSold && !isEditingSale && (
            <div className="player-actions">
              <button type="button" className="player-sold-button" onClick={onEditSale} disabled={submitting}>Edit sale</button>
              <button type="button" className="player-unsold-button" onClick={onUnsold} disabled={submitting}>Mark unsold</button>
            </div>
          )}
          {canAssignPlayer && (!isSold || isEditingSale) && (
            <form onSubmit={onSold} className="player-auction-form">
              <div className="player-form-fields">
                <div><label htmlFor="auction-team">Sold to team</label><select id="auction-team" value={selectedTeamId} onChange={(event) => setSelectedTeamId(event.target.value)} required disabled={submitting}><option value="">Select a team</option>{teams.map((team) => <option key={team._id || team.id} value={team._id || team.id}>{team.teamName}</option>)}</select></div>
                <div><label htmlFor="auction-price">Sold amount (₹)</label><input id="auction-price" type="number" min="0" step="0.01" value={soldPrice} onChange={(event) => setSoldPrice(event.target.value)} placeholder="Enter amount" required disabled={submitting} /></div>
              </div>
              <div className="player-actions">
                <button type="submit" className="player-sold-button" disabled={submitting}>
                  {submitting ? "Saving…" : isEditingSale ? "Save sale" : "Sold"}
                </button>
                {isEditingSale
                  ? <button type="button" className="player-unsold-button" onClick={onCancelEdit} disabled={submitting}>Cancel</button>
                  : <button type="button" className="player-unsold-button" onClick={onUnsold} disabled={submitting}>Unsold</button>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
