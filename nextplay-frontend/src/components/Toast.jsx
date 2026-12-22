import { useEffect } from 'react';

export default function Toast({ toast, onClose }) {
    useEffect(() => {
        if (!toast) return
        const timer = setTimeout(onClose, 3000)
        return () => clearTimeout(timer)
    }, [toast, onClose]);

    return (
        <div className="toast-area" role="status">
            {toast && <div className="toast">{toast.text}</div>}
        </div>
    );
}
