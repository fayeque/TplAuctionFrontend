export default function TeamPurseBoard({ teams }) {
  return (
    <section className="team-board" aria-labelledby="team-board-heading">
      <div className="team-board-heading">
        <h2 id="team-board-heading">Team purses</h2>
        <p>Players bought &amp; amount remaining</p>
      </div>
      {teams.length === 0 ? <p className="team-board-empty">No teams available.</p> : (
        <div className="team-board-grid">
          {teams.map((team) => (
            <article key={team._id || team.id} className="team-purse">
              <h3>{team.teamName}</h3>
              <dl className="team-purse-stats">
                <div><dt>Players bought</dt><dd>{team.totalPlayersBought ?? 0}</dd></div>
                <div>
                  <dt>Remaining</dt>
                  <dd className="team-purse-balance">
                    {team.availablePurse == null ? "—" : `₹ ${Number(team.availablePurse).toLocaleString("en-IN")}`}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
