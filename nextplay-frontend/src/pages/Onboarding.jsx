import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

const GENRES = [
    "Adventure", "Role-playing (RPG)", "Shooter", "Strategy", "Simulator",
    "Platform", "Puzzle", "Indie", "Fighting", "Racing",
    // shown after "Show more"
    "Sport", "Arcade", "Hack and slash/Beat 'em up", "Tactical",
    "Real Time Strategy (RTS)", "Turn-based strategy (TBS)", "Point-and-click",
    "Visual Novel", "MOBA", "Music", "Card & Board Game", "Quiz/Trivia", "Pinball",
];

const PLATFORMS = [
    "PC (Microsoft Windows)", "PlayStation 5", "Xbox Series X|S", "Nintendo Switch",
    "Nintendo Switch 2", "PlayStation 4", "Xbox One", "Mac", "iOS", "Android",
    // shown after "Show more"
    "Linux", "Meta Quest 3", "Meta Quest 2", "PlayStation VR2", "SteamVR",
    "PlayStation 3", "Xbox 360", "Wii U", "Wii", "Nintendo 3DS", "Nintendo DS",
    "PlayStation Vita", "PlayStation Portable", "PlayStation 2", "PlayStation",
    "Xbox", "Nintendo GameCube", "Nintendo 64", "Super Nintendo Entertainment System",
    "Nintendo Entertainment System", "Game Boy Advance", "Game Boy Color", "Game Boy",
    "Dreamcast", "Sega Saturn", "Sega Mega Drive/Genesis", "DOS", "Web browser", "Arcade",
];

export default function Onboarding() {
    const navigate = useNavigate();
    const [selectedGenres, setSelectedGenres] = useState([]);
    const [selectedPlatforms, setSelectedPlatforms] = useState([]);
    const [errorMessage, setErrorMessage] = useState("");
    const [step, setStep] = useState(1);
    const [showAllGenres,setShowAllGenres] = useState(false);
    const [showAllPlatforms, setShowAllPlatforms] = useState(false);
    const [submitting, setSubmitting] = useState(false)

    function toggleGenre(genre) {
        if(selectedGenres.includes(genre)) {
            setSelectedGenres(selectedGenres.filter((g) => g !== genre))
        } else {
            setSelectedGenres([...selectedGenres, genre])
        }
    }

    function togglePlatforms(platform) {
        if(selectedPlatforms.includes(platform)) {
            setSelectedPlatforms(selectedPlatforms.filter((p) => p !== platform))
        } else {
            setSelectedPlatforms([...selectedPlatforms, platform]);
        }
    }

    function handleNext() {
        if (selectedGenres.length === 0) {
            setErrorMessage("Pick at least one genre.");
            return;
        }
        setErrorMessage("");
        setStep(2);
    }
    
    function handleBack() {
        setErrorMessage("");
        setStep(1);
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if(selectedPlatforms.length === 0) {
            setErrorMessage("Pick at least one platform.");
            return;
        }
        setErrorMessage("");
        const body = {
            preferred_genres: selectedGenres,
            preferred_platforms: selectedPlatforms,
            mood_tags: []
        }
        setSubmitting(true)
        try {
            await api.post('/preferences', body)
            navigate('/recommendations')
        } catch {
            setErrorMessage("Couldn't save your preferences. Try again.")
        } finally {
            setSubmitting(false)
        }
    }

    useEffect(() => {
        async function loadPreferences() {
           try {
            const response = await api.get('/preferences');

            const savedGenres = response.data.preferred_genres || []
            const savedPlatforms = response.data.preferred_platforms || []
            setSelectedGenres(savedGenres)
            setSelectedPlatforms(savedPlatforms)

            if(savedGenres.some((g) => !GENRES.slice(0,10).includes(g))) {
                setShowAllGenres(true)
            }
            if(savedPlatforms.some((p) => !PLATFORMS.slice(0,10).includes(p))) {
                setShowAllPlatforms(true)
            }
           } catch {
            // New user nothing to load
           }
        }
        loadPreferences()
    }, []);

    const visibleGenres = showAllGenres ? GENRES : GENRES.slice(0,10)
    const visiblePlatforms = showAllPlatforms ? PLATFORMS: PLATFORMS.slice(0,10)

    return (
        <form className="onboarding" onSubmit={handleSubmit}>
            {step === 1 && (
                <>
                    <p className="step-label">Step 1 of 2</p>
                    <h1>Pick your favorite genres</h1>
    
                    <div className="chips">
                        {visibleGenres.map((genre) =>(
                            <label 
                            key={genre}
                            className={selectedGenres.includes(genre) ? "chip selected" : "chip"}
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedGenres.includes(genre)}
                                    onChange={() => toggleGenre(genre)}
                                />
                                {genre}
                            </label>
                        ))}
                    </div>

                        {!showAllGenres && (
                            <button
                                type="button"
                                className="link-button"
                                onClick={() => setShowAllGenres(true)}
                            >
                                Show More
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleNext}
                        >
                            Next
                        </button>
                </>
            )}
    
            {step === 2 && (
                <>
                    <p className="step-label">Step 2 of 2</p>
                    <h1>What do you play on?</h1>
    
                    <div className="chips">
                        {visiblePlatforms.map((platform) => (
                            <label
                                key={platform}
                                className={selectedPlatforms.includes(platform) ? "chip selected" : "chip"}
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedPlatforms.includes(platform)}
                                    onChange={() => togglePlatforms(platform)}

                                />
                                {platform}
                            </label>
                        ))}
                    </div>
    
                    {!showAllPlatforms && (
                        <button
                            type="button"
                            className="link-button"
                            onClick={() => setShowAllPlatforms(true)}
                        >
                            Show More
                        </button>
                    )}
    
                    <div className="step-buttons">
                        <button
                            type="button"
                            className="secondary"
                            onClick={handleBack}    
                        >
                            Back
                        </button>
                        <button 
                        type="submit"
                        disabled={submitting}
                        >
                        {submitting ? "Saving..." : "Save preferences"}
                        </button>
                    </div>
                </>
            )}
    
            {errorMessage && <p className="error">{errorMessage}</p>}
        </form>
    );
}