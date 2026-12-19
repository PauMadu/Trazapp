import { useEffect, useState } from 'react';

/** true en pantallas de móvil (< 640 px). */
export function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const m = matchMedia('(max-width: 639px)');
    const f = () => setNarrow(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return narrow;
}
