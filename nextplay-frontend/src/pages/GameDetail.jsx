import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/client';
import Gallery from '../components/Gallery.jsx';
import SimilarGames from '../components/SimilarGames';
import TagList from '../components/TagList';
import PlatformList from '../components/PlatformList';
import GameActions from '../components/GameActions';

export default function GameDetail() {
    const { id } = useParams();
    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        async function loadGame() {
            window.scrollTo(0, 0)
            setLoading(true)
            setErrorMessage("")
            try {
                const response = await api.get(`/games/${id}`)
                setGame(response.data)
            } catch (err) {
                if(err.response?.status === 404) {
                    setErrorMessage("Game not found.")
                } else {
                    setErrorMessage("Couldn't load this game. Try again.")
                }
            } finally {
                setLoading(false)
            }
            
        }
        loadGame();
    }, [id]);

    function goBack() {
        if(location.key === "default") {
            navigate('/')
        } else {
            navigate(-1)
        }
    }

    
    if(loading) {
        return <p className="status-message">Loading game...</p>
    }
    
    if(errorMessage) {
        return <p className="status-message error">{errorMessage}</p>
    }

    const backdrop = game.screenshots?.[0]

    return (
        <div className="detail">
            {backdrop && <div className="detail-backdrop" style={{ backgroundImage: `url(${backdrop})` }} />}

            <button type="button" className="back-button" onClick={goBack}>← Back</button>

            <header className="detail-hero">
                <img className="detail-cover" src={game.background_image ?? "/placeholder.svg"} alt={game.title} />
                <div>
                    <h1>{game.title}</h1>
                    <p className="detail-meta">{game.developer ?? "Unknown developer"}</p>
                    <div className="detail-scores">
                        {game.rating && (
                            <div className="detail-rating">
                                <strong>{game.rating}</strong>
                                <span>
                                    Players
                                    {game.rating_count && <small>{game.rating_count.toLocaleString()} ratings</small>}
                                </span>
                            </div>
                        )}
                        {game.critic_score && (
                            <div className="detail-rating critics">
                                <strong>{game.critic_score}</strong>
                                <span>Critics<small>average score</small></span>
                            </div>
                        )}
                    </div>
                    <GameActions gameId={game.id} />
                </div>
            </header>

            <div className="detail-body">
                <div>
                    <Gallery images={game.screenshots} title={game.title} />
                    {game.trailer_id && (
                        <>
                            <h2>Trailer</h2>
                            <iframe
                                className="trailer"
                                src={`https://www.youtube-nocookie.com/embed/${game.trailer_id}`}
                                title={`${game.title} trailer`}
                                allow="fullscreen; encrypted-media; picture-in-picture"
                                allowFullScreen
                            />
                        </>
                    )}
                    <h2>About this game</h2>
                    <p className="detail-summary">{game.summary ?? "No summary available."}</p>
                </div>

                <aside className="detail-side">
                    <dl className="detail-info">
                        {game.links?.length > 0 && (
                            <>
                                <dt>Where to buy</dt>
                                <dd className="store-links">
                                    {game.links.map((link) => (
                                        <a key={link.name} href={link.url} target="_blank" rel="noreferrer">{link.name}</a>
                                    ))}
                                </dd>
                            </>
                        )}
                        <dt>Publisher</dt>
                        <dd>{game.publisher ?? "Unknown"}</dd>
                        <dt>Released</dt>
                        <dd>
                            {game.released_date
                                ? new Date(`${game.released_date}T00:00`).toLocaleDateString("en-US", { dateStyle: "long" })
                                : "Unknown"}
                        </dd>
                        <dt>Platforms</dt>
                        <dd><PlatformList platforms={game.platforms} /></dd>
                        <dt>Genres</dt>
                        <dd><TagList items={game.genres} /></dd>
                        <dt>Themes</dt>
                        <dd><TagList items={game.themes} /></dd>
                        <dt>Game modes</dt>
                        <dd><TagList items={game.game_modes} /></dd>
                        <dt>Perspective</dt>
                        <dd><TagList items={game.perspectives} /></dd>
                    </dl>
                </aside>
            </div>

            <SimilarGames gameId={game.id} />
        </div>
    );
}