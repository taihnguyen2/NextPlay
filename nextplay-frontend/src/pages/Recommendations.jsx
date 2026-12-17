import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import GameCard from '../components/GameCard';
import { useAuth } from '../context/AuthContext'

export default function Recommendations() {
    const navigate = useNavigate();
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const { logout } = useAuth()
    const [actionError, setActionError] = useState("")

    useEffect(() => {
        async function loadRecommendations() {
            try {
                const response = await api.get('/recommendations?limit=30')
                setRecommendations(response.data)
            } catch (err) {
                if(err.response?.status === 400) {
                    navigate('/onboarding')
                } else if(err.response?.status === 401) {
                    logout()
                } else {
                    setErrorMessage("Couldn't load games. Is the server running?")
                }
            } finally {
                setLoading(false)
            }
        }
        loadRecommendations();
    }, [navigate, logout]);

    async function handleStatus(gameId, status) {
        try {
            setActionError("")
            const body = {
                status: status
            }
            await api.post(`/games/${gameId}/status`, body)

            if(status === "played" || status === "not_interested") {
                const newRec = recommendations.filter((item) => item.game.id !== gameId)
                setRecommendations(newRec)
            }
        } catch {
            setActionError("Couldn't save that. Try again.")
        }
    }

    async function handleLike(gameId, liked) {
        try {
            setActionError("")
            if(liked) {
                await api.delete(`/games/${gameId}/like`)
            } else {
                await api.post(`/games/${gameId}/like`)
            }

            setRecommendations(recommendations.map((item) => item.game.id === gameId ? {...item, liked:!liked} : item))
        } catch {
            setActionError("Couldn't update that. Try again.")
        }
    }

    return (
        <>
            <header className="page-header">
                <h1>Recommended for you</h1>
                <p>Ranked by how well each game matches your genres, platforms, and rating.</p>
            </header>
            {loading ? (
                <p className="status-message">Loading games...</p>
            ) : errorMessage ? (
                <p className="status-message error">{errorMessage}</p>
            ) : (
                <>
                    {actionError && <p className="status-message error">{actionError}</p>}
                    <div className="game-grid">
                    {recommendations.map((item) =>
                        <GameCard 
                        key={item.game.id} 
                        game={item.game} 
                        score={item.score} 
                        liked={item.liked}
                        onStatus={handleStatus}
                        onLike={handleLike}
                        />
                    )}
                    </div>
                </>
            )}
        </>
    );
}