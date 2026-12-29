import { useState, useRef, useCallback, useLayoutEffect } from 'react';
import { useNavigationType } from 'react-router-dom';

const memory = {};

export function forgetList(name) {
    delete memory[name];
}

export default function useListMemory(name) {
    const cameBack = useNavigationType() === 'POP';
    const [saved] = useState(() => (cameBack ? memory[name] : undefined));
    const latest = useRef(null);
    const remember = useCallback((list) => { latest.current = list }, []);

    useLayoutEffect(() => {
        if (saved) window.scrollTo(0, saved.scrollY)
        return () => {
            if (latest.current) memory[name] = { ...latest.current, scrollY: window.scrollY }
        };
    }, [name, saved]);

    return { saved, remember };
}
