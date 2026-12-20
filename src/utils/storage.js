// Small wrappers around localStorage. Browsers can refuse storage access (for example in
// private windows), so every call is wrapped and falls back quietly instead of crashing.

export function readStored(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not saving is fine; the app still works for this visit.
  }
}

export function removeStored(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do.
  }
}
