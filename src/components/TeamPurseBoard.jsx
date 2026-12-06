export default function TeamPurseBoard({ teams }) {
  return (
    <section className="team-board" aria-labelledby="team-board-heading">
      <div className="team-board-heading"><h2 id="team-board-heading">Team purses</h2><p>Players bought &amp; amount remaining</p></div>
      {teams.length === 0 ? <p className="team-board-empty">No teams available.</p> : (
        <div className="team-board-grid">
          {teams.map((team) => (
            <article className="team-purse" key={team._id || team.id}>
              <h3>{team.teamName}</h3>
              <div className="team-purse-stats"><span>Players bought <strong>{team.totalPlayersBought ?? 0}</strong></span><span>Remaining <strong>₹ {team.availablePurse != null ? Number(team.availablePurse).toLocaleString("en-IN") : "—"}</strong></span></div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
