import { useState, useEffect } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';

export default function Home() {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        async function loadGames() {
            try {
                const response = await api.get('/games');
                setGames(response.data);
            } catch {
                setErrorMessage("Couldn't load games. Is the server running?")
            } finally {
                setLoading(false)
            }
            
        }
        loadGames();
    }, []);

        return (
        <>
            <header className="page-header">
                <h1>Top rated games</h1>
                <p>The highest-rated games on IGDB. Sign up to get picks matched to your taste.</p>
            </header>
            {loading ? (
                <p className="status-message">Loading games…</p>
            ) : errorMessage ? (
                <p className="status-message error">{errorMessage}</p>
            ) : (
                <div className="game-grid">
                    {games.map((game) => (<GameCard key={game.id} game={game}/>))}
                </div>
            )}
        </>
    );
}