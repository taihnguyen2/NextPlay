import { useState, useEffect } from 'react';
import api from '../api/client';
import GameCard from './GameCard';

export default function SimilarGames({ gameId }) {
    const [games, setGames] = useState([]);

    useEffect(() => {
        async function loadSimilar() {
            try {
                const response = await api.get(`/games/${gameId}/similar`)
                setGames(response.data)
            } catch {
                setGames([])
            }
        }
        loadSimilar();
    }, [gameId]);

    if(games.length === 0) {
        return null
    }

    return (
        <section className="similar-games">
            <h2>Similar games</h2>
            <div className="game-grid">
                {/* e. one GameCard for each game, like Home */}
                {games.map((game) => (
                    <GameCard key={game.id} game={game} />
                ))}
            </div>
        </section>
    );
}