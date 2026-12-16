export default function GameCard({ game, score}) {
    return (
        <div className="game-card">
            <img
            src={game.background_image ?? "/placeholder.svg"}
            alt={game.title}
            />
            <h3>{game.title}</h3>

            {score !== undefined ? (
                <>
                    <div className="score-bar">
                        <div 
                        className="score-bar-fill"
                        style={{ width: `${score}%` }}>
                        </div>
                    </div>
                    <p>{score}% match</p>
                </>
            ) : (
                <p>{game.rating ?? "No game rating"}</p>
            )}
        </div>
    );
}