import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/client';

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
                    {game.developer ?? "Unknown developer"}
                    {game.rating && ` · ${game.rating} / 10`}
                </p>
                <p className="detail-summary">{game.summary ?? "No summary available."}</p>
            </div>
            <div className="screenshots">
                {(game.screenshots ?? []).map((url) => <img key={url} src={url} alt={`${game.title} screenshot`} />)}
            </div>
        </div>
    );
}