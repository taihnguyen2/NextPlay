import { useState } from 'react';

export const PAGE_SIZES = [24, 48, 96];

export default function usePageSize() {
    const [pageSize, setPageSize] = useState(() => {
        const saved = Number(localStorage.getItem('pageSize'));
        if(PAGE_SIZES.includes(saved)) {
            return saved;
        } else {
            return 24;
        }
    });

    function changePageSize(size) {
        localStorage.setItem('pageSize', size)
        setPageSize(size)
    }

    return [pageSize, changePageSize];
}