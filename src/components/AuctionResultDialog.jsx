import { useEffect, useRef } from "react"

export default function AuctionResultDialog({ result, playerName, serialNo, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])

  const isSold = result.type === "sold"
  return (
    <dialog ref={dialogRef} className={`auction-result-dialog ${isSold ? "auction-result-sold" : "auction-result-unsold"}`} aria-labelledby="auction-result-title" aria-describedby="auction-result-description" onCancel={(event) => { event.preventDefault(); onClose() }}>
      <div className="auction-result-content">
        <p className="auction-result-kicker">TPL Auction · Player no. {serialNo}</p>
        <h2 id="auction-result-title" className="auction-result-title">{isSold ? "Sold" : "Unsold"}</h2>
        <p className="auction-result-team">{isSold ? `To ${result.teamName}` : playerName}</p>
        {isSold && <p className="auction-result-price">₹ {result.price.toLocaleString("en-IN")}</p>}
        <p id="auction-result-description" className="auction-result-description">
          {isSold ? `${playerName} has been sold to ${result.teamName}.`
            : result.persisted ? `${playerName} is back in the auction as unsold.` : "Unsold announcement for the current draw."}
        </p>
        <button type="button" className="auction-result-close" onClick={onClose}>Back to player</button>
      </div>
    </dialog>
  )
}
