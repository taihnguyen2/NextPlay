import { useState } from 'react';

export default function useSavedState(key, defaultValue) {
    const [value, setValue] = useState(() => {
        return sessionStorage.getItem(key) ?? defaultValue;
    });

    function changeValue(newValue) {
        sessionStorage.setItem(key, newValue);
        setValue(newValue);
    }

    return [value, changeValue];
}