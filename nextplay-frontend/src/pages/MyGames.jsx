import { useState, useEffect } from 'react';
import api from '../api/client';
import GameCard from '../components/GameCard';
import { useAuth } from '../context/AuthContext';

const TABS = [
    { id: "all", label: "All" },
    { id: "played", label: "Played" },
    { id: "backlog", label: "Backlog" },
    { id: "hearted", label: "Hearted" },
    { id: "not_interested", label: "Not interested" },
];

export default function MyGames() {
    const { logout } = useAuth();
    const [items, setItems] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [actionError, setActionError] = useState("");

    useEffect(() => {
        async function loadMyGames() {
            try {
                const response = await api.get("/me/games")
                setItems(response.data)
            } catch (err) {
                if(err.response?.status === 401) {
                    logout()
                } else {
                    setErrorMessage("Couldn't load your games. Try again.")
                }
            } finally {
                setLoading(false)
            }
            
        }
        loadMyGames();
    }, [logout]);

    async function handleUndo(gameId) {
        try {
            setActionError("")
            await api.delete(`/games/${gameId}/status`)

            setItems((current) => current
                .map((item) => item.game.id === gameId ? { ...item, status: null } : item)
                .filter((item) => item.status || item.liked)
            )
        } catch {
            setActionError("Couldn't undo that. Try again.")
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
            setItems((current) => current.map((item) => 
                item.game.id === gameId ? {...item, liked: !liked} : item).filter((item) => item.status || item.liked))
        } catch {
            setActionError("Couldn't update that. Try again.")
        }
    }

    const visibleItems = items.filter((item) => {
        switch (activeTab) {
            case "all":
                return true
            case "hearted":
                return item.liked
            default:
                return item.status === activeTab
        }
    });

    return (
        <>
            <header className="page-header">
                <h1>My games</h1>
                <p>Everything you've played, saved, hearted, or skipped.</p>
            </header>

            <div className="tabs">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        className={tab.id === activeTab ? "active" : ""}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {loading ? (
                 <p className="status-message">Loading games…</p>
            ) : errorMessage ? (
                <p className="status-message error">{errorMessage}</p>
            ) : (
                <>
                    {actionError && <p className="status-message error">{actionError}</p>}
                    {visibleItems.length === 0 && <p className="status-message">Nothing here yet.</p>}
                    <div className="game-grid">
                        {visibleItems.map((item) => (
                            <GameCard 
                            key={item.game.id} 
                            game={item.game}
                            status={item.status}
                            liked={item.liked}
                            onUndo={handleUndo}
                            onLike={handleLike}
                            />
                        ))}
                    </div>
                </>
            )}
        </>
    );
}