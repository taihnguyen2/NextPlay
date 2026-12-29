import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { forgetList } from '../hooks/useListMemory';

const STATUS_BUTTONS = [
    { id: "played", label: "Played" },
    { id: "backlog", label: "Backlog" },
    { id: "not_interested", label: "Not interested" },
];

export default function GameActions({ gameId }) {
    const { token, logout } = useAuth();
    const [status, setStatus] = useState(null);
    const [liked, setLiked] = useState(false);
    const [actionError, setActionError] = useState("");

    useEffect(() => {
        async function loadMyGame() {
            try {
                const response = await api.get(`/me/games/${gameId}`)
                setStatus(response.data.status)
                setLiked(response.data.liked)
            } catch (err) {
                if (err.response?.status === 401) logout()
            }
        }
        if (token) loadMyGame();
    }, [gameId, token, logout]);

    async function handleStatus(newStatus) {
        try {
            setActionError("")
            if (status === newStatus) {
                await api.delete(`/games/${gameId}/status`)
                setStatus(null)
                forgetList('recs')
            } else {
                await api.post(`/games/${gameId}/status`, { status: newStatus })
                setStatus(newStatus)
                forgetList('recs')
            }
        } catch {
            setActionError("Couldn't save that. Try again.")
        }
    }

    async function handleLike() {
        try {
            setActionError("")
            if(liked) {
                await api.delete(`/games/${gameId}/like`)
                setLiked(false)
                forgetList('recs')
            } else {
                await api.post(`/games/${gameId}/like`)
                setLiked(true)
                forgetList('recs')
            }
        } catch {
            setActionError("Couldn't save that. Try again.")
        }
    }

    if (!token) {
        return <p className="detail-meta"><Link to="/login">Log in</Link> to save this game.</p>
    }

    return (
        <>
            <div className="game-actions">
                <button type="button" className={liked ? "active" : ""} aria-pressed={liked} onClick={handleLike}>
                    {liked ? <FaHeart /> : <FaRegHeart />} {liked ? "Hearted" : "Heart"}
                </button>
                {STATUS_BUTTONS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={item.id === status ? "active" : ""}
                        onClick={() => handleStatus(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            {actionError && <p className="error">{actionError}</p>}
        </>
    );
}