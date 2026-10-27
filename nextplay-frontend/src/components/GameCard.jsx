export default function GameCard({ game }) {
    return (
        <div className="game-card">
            <img
            src={game.background_image ?? "/placeholder.svg"}
            alt={game.title}
            />
            <h3>{game.title}</h3>
            <p>{game.rating ?? "No game rating"}</p>
        </div>
    );
}