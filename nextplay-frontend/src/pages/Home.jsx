import { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';
import FilterBar from '../components/FilterBar';
import useDebounce from '../hooks/useDebounce';
import usePageSize from '../hooks/usePageSize';
import useSavedState from '../hooks/useSavedState';
import useListMemory from '../hooks/useListMemory';
import { useAuth } from '../context/AuthContext';

export default function Home() {
    const { token } = useAuth()
    const { saved, remember } = useListMemory('home');
    const [games, setGames] = useState(saved?.games ?? []);
    const [loading, setLoading] = useState(!saved);
    const [errorMessage, setErrorMessage] = useState("");
    const [hasMore, setHasMore] = useState(saved?.hasMore ?? true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState("");
    const [genre, setGenre] = useSavedState("home-genre", "");
    const [platform, setPlatform] = useSavedState("home-platform", "");
    const listVersion = useRef(0);
    const [search, setSearch] = useSavedState("home-search", "");
    const debouncedSearch = useDebounce(search.trim(), 300)
    const [pageSize, setPageSize] = usePageSize()
    const [sort, setSort] = useSavedState("home-sort", "rating");
    const [seed] = useState(() => saved?.seed ?? Math.floor(Math.random() * 1000000))
    const filters = JSON.stringify([genre, platform, debouncedSearch, pageSize, sort]);
    const loadedFilters = useRef(saved ? filters : null);

    useEffect(() => {
        remember(loading ? null : { games, hasMore, seed })
    }, [remember, loading, games, hasMore, seed]);


    useEffect(() => {
        if (loadedFilters.current === filters) return
        loadedFilters.current = null
        let ignore = false;
        listVersion.current += 1;

        async function loadGames() {
            setLoading(true)
            setHasMore(true)
            setErrorMessage("")
            setLoadMoreError("")
            try {
                const response = await api.get('/games', {
                    params: { limit: pageSize, offset: 0, genre, platform, search: debouncedSearch, sort, seed }
                });
                if(ignore) {
                    return
                }
                setGames(response.data)
                loadedFilters.current = filters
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
    }, [genre, platform, debouncedSearch, pageSize, sort, seed, filters]);

    async function loadMore() {
        const version = listVersion.current;
        setLoadingMore(true)

        try {
            setLoadMoreError("")
            const response = await api.get('/games', {
                params: {limit: pageSize, offset: games.length, genre, platform, search: debouncedSearch, sort, seed}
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
                <h1>Browse games</h1>
                <p>
                    {token ? 
                    "Search, filter, and sort to find your next game."
                    : "Find your next game, or sign up to get picks matched to your taste."}
                </p>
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
                sort={sort}
                onSortChange={setSort}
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