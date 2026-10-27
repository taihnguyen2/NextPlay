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
            <h1>
                <div className="game-grid">
                {games.map((game) => (<GameCard key={game.id} game={game}/>))}
                </div>
            </h1>
        </>
    );
}