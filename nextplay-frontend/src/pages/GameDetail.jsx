import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/client';
import TagList from '../components/TagList';
import PlatformList from '../components/PlatformList';
import GameActions from '../components/GameActions';

export default function GameDetail() {
    const { id } = useParams();
    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        async function loadGame() {
            try {
                const response = await api.get(`/games/${id}`)
                setGame(response.data)
            } catch (err) {
                if(err.response?.status === 404) {
                    setErrorMessage("Game not found.")
                } else {
                    setErrorMessage("Couldn't load this game. Try again.")
                }
            } finally {
                setLoading(false)
            }
            
        }
        loadGame();
    }, [id]);

    function goBack() {
        if(location.key === "default") {
            navigate('/')
        } else {
            navigate(-1)
        }
    }

    
    if(loading) {
        return <p className="status-message">Loading game...</p>
    }
    
    if(errorMessage) {
        return <p className="status-message error">{errorMessage}</p>
    }

    return (
        <div className="detail">
            <button type="button" className="back-button" onClick={goBack}>← Back</button>
            <img className="detail-cover" src={game.background_image ?? "/placeholder.svg"} alt={game.title} />
            <div>
                <h1>{game.title}</h1>
                <p className="detail-meta">
                    <GameActions gameId={game.id} />
                    {game.developer ?? "Unknown developer"}
                    {game.rating && ` · ${game.rating} / 10`}
                    {game.rating_count && ` (${game.rating_count.toLocaleString()} ratings)`}
                </p>
                <p className="detail-summary">{game.summary ?? "No summary available."}</p>
                <dl className="detail-info">
                    <dt>Platforms</dt>
                    <dd><PlatformList platforms={game.platforms} /></dd>
                    <dt>Genres</dt>
                    <dd><TagList items={game.genres} /></dd>
                    <dt>Themes</dt>
                    <dd><TagList items={game.themes} /></dd>
                    <dt>Game Modes</dt>
                    <dd><TagList items={game.game_modes} /></dd>
                    <dt>Released</dt>
                    <dd>
                        {game.released_date
                            ? new Date(`${game.released_date}T00:00`).toLocaleDateString("en-US", { dateStyle: "long" })
                            : "Unknown"}
                    </dd>
                </dl>
            </div>
            <div className="screenshots">
                {(game.screenshots ?? []).map((url) => <img key={url} src={url} alt={`${game.title} screenshot`} />)}
            </div>
        </div>
    );
}