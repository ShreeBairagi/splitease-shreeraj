import { useEffect, useState } from 'react';

const QUERY = '(min-width: 900px)';

// True on desktop-width screens. Group Details puts its heading in the app header on mobile
// and in the page on desktop, so it needs to know which one to draw.
export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(QUERY);
    const update = () => setIsDesktop(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return isDesktop;
}
