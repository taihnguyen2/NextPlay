import { Link } from 'react-router-dom'

const STATUS_LABELS = {
    played: "Played",
    backlog: "Backlog",
    not_interested: "Not interested",
};

export default function GameCard({ game, score, liked, status, onStatus, onLike, onUndo }) {
    return (
        <div className="game-card">
            <Link to={`/games/${game.id}`}>
                <img
                    src={game.background_image ?? "/placeholder.svg"}
                    alt={game.title}
                />
            </Link>
            {status && <span className="status-badge">{STATUS_LABELS[status]}</span>}
            {onLike && (
                <button
                    type="button"
                    className={liked ? "heart-button liked" : "heart-button"}
                    data-tooltip={liked ? "Unlike" : "Like"}
                    aria-label={liked ? "Unlike" : "Like"}
                    onClick={() => onLike(game.id, liked)}
                >
                    <svg viewBox="0 0 24 24">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                </button>
            )}
            <h3><Link to={`/games/${game.id}`}>{game.title}</Link></h3>

            {score !== undefined ? (
                <>
                    <div className="score-bar">
                        <div
                            className="score-bar-fill"
                            style={{ width: `${score}%` }}
                        ></div>
                    </div>
                    <p>{score}% match</p>
                </>
            ) : (
                <p>{game.rating ?? "No game rating"}</p>
            )}

            {onStatus && (
                <div className="card-actions">
                    <button
                        type="button"
                        className="icon-button"
                        data-tooltip="Played"
                        aria-label="Played"
                        onClick={() => onStatus(game.id, "played")}
                    >
                        <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>
                    </button>
                    <button
                        type="button"
                        className="icon-button"
                        data-tooltip="Add to backlog"
                        aria-label="Add to backlog"
                        onClick={() => onStatus(game.id, "backlog")}
                    >
                        <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
                    </button>
                    <button
                        type="button"
                        className="icon-button"
                        data-tooltip="Not interested"
                        aria-label="Not interested"
                        onClick={() => onStatus(game.id, "not_interested")}
                    >
                        <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                </div>
            )}

            {onUndo && status && (
                <button
                    type="button"
                    className="undo-button"
                    onClick={() => onUndo(game.id)}
                >
                    Undo
                </button>
            )}
        </div>
    );
}