import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import GameCard from '../components/GameCard';

export default function Recommendations() {
    const navigate = useNavigate();
    const [recommendations, setRecommendations] = useState([]);
    
    useEffect(() => {
        async function loadRecommendations() {
            try {
                const response = await api.get('/recommendations?limit=30')
                setRecommendations(response.data)
            } catch (err) {
                if(err.response?.status === 400) {
                    navigate('/onboarding')
                }
            }
        }
        loadRecommendations();
    }, [navigate]);

    return (
        <>
            <header className="page-header">
                <h1>Recommended for you</h1>
                <p>Ranked by how well each game matches your genres, platforms, and rating.</p>
            </header>
            <div className="game-grid">
                {recommendations.map((item) =>
                    <GameCard key={item.game.id} game={item.game} score={item.score} />
                )}
            </div>
        </>
    );
}