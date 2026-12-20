import { useEffect, useState } from 'react';
import { readStored, writeStored } from '../utils/storage.js';

const THEME_KEY = 'spliteasy.theme';

// Dark is the default. The chosen theme is remembered between visits.
export function useTheme() {
  const [dark, setDark] = useState(() => readStored(THEME_KEY, 'dark') !== 'light');

  useEffect(() => {
    document.body.classList.toggle('light', !dark);
    writeStored(THEME_KEY, dark ? 'dark' : 'light');
  }, [dark]);

  return [dark, setDark];
}
