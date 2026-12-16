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
                <div className="game-grid">
                {recommendations.map((item) =>
                    <GameCard key={item.game.id} game={item.game} score={item.score} />
                )}
                </div>
            )}
        </>
    );
}