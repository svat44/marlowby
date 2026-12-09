import { useEffect } from 'react';
const DEFAULT_TITLE = 'Marlowby: Explore Your City, One Box at a Time';
export function usePageTitle(title: string) {
    useEffect(() => {
        document.title = `${title} · Marlowby`;
        window.scrollTo(0, 0);
        return () => {
            document.title = DEFAULT_TITLE;
        };
    }, [title]);
}
