import { useState, useEffect } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';

const PAGE_SIZE = 20;

export default function Home() {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [hasMore, setHasMore] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [loadMoreError, setLoadMoreError] = useState("")

    useEffect(() => {
        async function loadGames() {
            try {
                const response = await api.get(`/games?limit=${PAGE_SIZE}&offset=0`);
                setGames(response.data);
                if(response.data.length < PAGE_SIZE) {
                    setHasMore(false)
                }
            } catch {
                setErrorMessage("Couldn't load games. Is the server running?")
            } finally {
                setLoading(false)
            }
        }
        loadGames();
    }, []);

    async function loadMore() {
        setLoadingMore(true)
        try {
            setLoadMoreError("")
            const response = await api.get(`/games?limit=${PAGE_SIZE}&offset=${games.length}`)
            setGames([...games, ...response.data])
            if(response.data.length < PAGE_SIZE) {
                setHasMore(false)
            }
        } catch {
            setLoadMoreError("Couldn't load more games. Try again.")
        } finally {
            setLoadingMore(false)
        }
    }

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
                <>
                    <div className="game-grid">
                        {games.map((game) => (<GameCard key={game.id} game={game}/>))}
                    </div>
                    {loadMoreError && <p className="status-message error">{loadMoreError}</p>}
                    {hasMore && (
                        <button
                            type="button"
                            className="load-more"
                            disabled={loadingMore}
                            onClick={loadMore}
                        >
                            {loadingMore ? "Loading..." : "Load more"}
                        </button>
                    )}
                </>
            )}
        </>
    );
}