import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { GENRES, PLATFORMS } from '../constants'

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