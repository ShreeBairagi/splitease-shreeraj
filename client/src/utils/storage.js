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

// Same idea for sessionStorage, which is forgotten when the tab is closed. The signed-in user
// lives there so that every new visit starts on the login page.
export function readSession(key, fallback = '') {
  try {
    return sessionStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Not saving is fine; the app still works for this visit.
  }
}

export function removeSession(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Nothing to do.
  }
}
