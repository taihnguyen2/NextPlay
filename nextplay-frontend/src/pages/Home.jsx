import { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';
import FilterBar from '../components/FilterBar';
import useDebounce from '../hooks/useDebounce';
import usePageSize from '../hooks/usePageSize';
import useSavedState from '../hooks/useSavedState';

export default function Home() {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState("");
    const [genre, setGenre] = useSavedState("home-genre", "");
    const [platform, setPlatform] = useSavedState("home-platform", "");
    const listVersion = useRef(0);
    const [search, setSearch] = useSavedState("home-search", "");
    const debouncedSearch = useDebounce(search.trim(), 300)
    const [pageSize, setPageSize] = usePageSize()


    useEffect(() => {
        let ignore = false;
        listVersion.current += 1;

        async function loadGames() {
            setLoading(true)
            setHasMore(true)
            setErrorMessage("")
            setLoadMoreError("")
            try {
                const response = await api.get('/games', {
                    params: { limit: pageSize, offset: 0, genre, platform, search: debouncedSearch }
                });
                if(ignore) {
                    return
                }
                setGames(response.data)
                if(response.data.length < pageSize) {
                    setHasMore(false)
                }
            } catch {
                if(!ignore) {
                    setErrorMessage("Couldn't load games. Is the server running?")
                }
                
            } finally {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }
        loadGames();

        return () => {
            ignore = true
        };
    }, [genre, platform, debouncedSearch, pageSize]);

    async function loadMore() {
        const version = listVersion.current;
        setLoadingMore(true)

        try {
            setLoadMoreError("")
            const response = await api.get('/games', {
                params: {limit: pageSize, offset: games.length, genre, platform, search: debouncedSearch}
            })
            if(version !== listVersion.current) {
                return
            }
            setGames((current) => [...current, ...response.data])
            if(response.data.length < pageSize) {
                setHasMore(false)
            }
        } catch {
            if(version === listVersion.current) {
                setLoadMoreError("Couldn't load more games. Try again.")
            }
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
            <FilterBar
                genre={genre}
                platform={platform}
                onGenreChange={setGenre}
                onPlatformChange={setPlatform}
                search={search}
                onSearchChange={setSearch}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
            />
            {loading ? (
                <p className="status-message">Loading games…</p>
            ) : errorMessage ? (
                <p className="status-message error">{errorMessage}</p>
            ) : (
                <>
                    {games.length === 0 && <p className="status-message">No games match those filters.</p>}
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