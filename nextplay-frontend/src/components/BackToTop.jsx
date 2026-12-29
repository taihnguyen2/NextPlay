import { useEffect, useState } from 'react';
import { FaArrowUp } from 'react-icons/fa';

const SHOW_AFTER = 600;

export default function BackToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => setVisible(window.scrollY > SHOW_AFTER);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const goToTop = () => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    if (!visible) return null;

    return (
        <button type="button" className="back-to-top" onClick={goToTop} aria-label="Back to top">
            <FaArrowUp />
        </button>
    );
}
