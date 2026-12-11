import { useLayoutEffect } from 'react';

export function useKraftTheme() {
  useLayoutEffect(() => {
    document.documentElement.classList.add('theme-kraft');
    return () => document.documentElement.classList.remove('theme-kraft');
  }, []);
}
