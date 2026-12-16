import { useState, useEffect } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';

export default function Home() {
    const [games, setGames] = useState([]);

    useEffect(() => {
        async function loadGames() {
            const response = await api.get('/games');
            setGames(response.data);
        }
        loadGames();
    }, []);

    return (
        <>
            <header className="page-header">
                <h1>Top rated games</h1>
                <p>The highest-rated games on IGDB. Sign up to get picks matched to your taste.</p>
            </header>
            <div className="game-grid">
                {games.map((game) => (<GameCard key={game.id} game={game}/>))}
            </div>
        </>
    );
}