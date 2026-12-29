import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import GameCard from '../components/GameCard';
import { useAuth } from '../context/AuthContext'
import FilterBar from '../components/FilterBar';
import Toast from '../components/Toast';
import useDebounce from '../hooks/useDebounce';
import usePageSize from '../hooks/usePageSize';
import useSavedState from '../hooks/useSavedState';
import useListMemory from '../hooks/useListMemory';

const STATUS_MESSAGES = {
    played: (title) => `Marked ${title} as played`,
    backlog: (title) => `Added ${title} to your backlog`,
    not_interested: (title) => `${title} won't be recommended again`,
};

export default function Recommendations() {
    const navigate = useNavigate();
    const { saved, remember } = useListMemory('recs');
    const [recommendations, setRecommendations] = useState(saved?.recommendations ?? []);
    const [loading, setLoading] = useState(!saved);
    const [errorMessage, setErrorMessage] = useState("");
    const { logout } = useAuth()
    const [actionError, setActionError] = useState("")
    const [hasMore, setHasMore] = useState(saved?.hasMore ?? true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [genre, setGenre] = useSavedState("recs-genre", "");
    const [platform, setPlatform] = useSavedState("recs-platform", "");
    const listVersion = useRef(0);
    const [search, setSearch] = useSavedState("recs-search", "");
    const debouncedSearch = useDebounce(search.trim(), 300)
    const [toast, setToast] = useState(null);
    const closeToast = useCallback(() => setToast(null), []);
    const [pageSize, setPageSize] = usePageSize();
    const [mood, setMood] = useSavedState("recs-mood", "")


    const filters = JSON.stringify([genre, platform, debouncedSearch, pageSize, mood, refreshKey]);
    const loadedFilters = useRef(saved ? filters : null);

    useEffect(() => {
        remember(loading ? null : { recommendations, hasMore })
    }, [remember, loading, recommendations, hasMore]);

    useEffect(() => {
        if (loadedFilters.current === filters) return
        loadedFilters.current = null
        let ignore = false;
        listVersion.current += 1;

        async function loadRecommendations() {
            setLoading(true)
            setHasMore(true)
            setErrorMessage("")
            setLoadMoreError("")

            try {
                const response = await api.get('/recommendations', {
                    params: {limit: pageSize, offset: 0, genre, platform, search: debouncedSearch, mood}
                })
                if(ignore) {
                    return
                }
                setRecommendations(response.data)
                loadedFilters.current = filters
                if(response.data.length < pageSize) {
                    setHasMore(false)
                }
            } catch (err) {
                if(!ignore) {
                    if(err.response?.status === 400) {
                        navigate('/onboarding')
                    } else if(err.response?.status === 401) {
                        logout()
                    } else {
                        setErrorMessage("Couldn't load games. Is the server running?")
                    }
                }
            } finally {
                if(!ignore) {
                    setLoading(false)
                }
            }
        }
        loadRecommendations();

        return () => {
            ignore = true;
        }
    }, [navigate, logout, refreshKey, genre, platform, debouncedSearch, pageSize, mood, filters]);

    async function loadMore() {
        const version = listVersion.current
        setLoadingMore(true)

        try {
            setLoadMoreError("")
            const offset = recommendations.length
            const response = await api.get('/recommendations', {
                params: {limit: pageSize, offset, genre, platform, search: debouncedSearch, mood}
            })
            if(version !== listVersion.current) {
                return
            }
            setRecommendations((current) => {
                const existingIds = new Set(current.map((item) => item.game.id))
                const newItems = response.data.filter((item) => !existingIds.has(item.game.id))
                return [...current, ...newItems]
            })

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

    async function handleStatus(gameId, status) {
        const title = recommendations.find((item) => item.game.id === gameId)?.game.title ?? "Game"
        try {
            setActionError("")
            await api.post(`/games/${gameId}/status`, { status })

            if(status === "played" || status === "not_interested") {
                setRecommendations((current) => current.filter((item) => item.game.id !== gameId))
            } else {
                setRecommendations((current) => current.map((item) => item.game.id === gameId ? {...item, status} : item))
            }
            setToast({ text: STATUS_MESSAGES[status](title) })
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

            setRecommendations((current) => current.map((item) => item.game.id === gameId ? {...item, liked: !liked} : item))
        } catch {
            setActionError("Couldn't update that. Try again.")
        }
    }

    function handleRefresh() {
        setRefreshKey((k) => k + 1)
    }

    const needsRefresh = recommendations.some((item) => item.liked)

    return (
        <>
            <header className="page-header">
                <h1>Recommended for you</h1>
                <p>Ranked by how well each game matches your genres, platforms, and rating.</p>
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
                mood={mood}
                onMoodChange={setMood}
            />
            {loading ? (
                <p className="status-message">Loading games...</p>
            ) : errorMessage ? (
                <p className="status-message error">{errorMessage}</p>
            ) : (
                <>
                    {actionError && <p className="status-message error">{actionError}</p>}
                    {needsRefresh && (
                        <div className="refresh-banner">
                            <span>Your likes changed your picks.</span>
                            <button type="button" onClick={handleRefresh}>Update recommendations</button>
                        </div>
                    )}
                    {recommendations.length === 0 && !hasMore && <p className="status-message">No games match those filters.</p>}
                    <div className="game-grid">
                    {recommendations.map((item) =>
                        <GameCard 
                        key={item.game.id} 
                        game={item.game} 
                        score={item.score} 
                        liked={item.liked}
                        status={item.status}
                        onStatus={handleStatus}
                        onLike={handleLike}
                        />
                    )}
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
            <Toast toast={toast} onClose={closeToast} />
        </>
    );
}