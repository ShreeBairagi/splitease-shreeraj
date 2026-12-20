// The one place that talks HTTP. Feature service files (groups.js, expenses.js, ...) use it.
// When the real Express + MongoDB backend replaces the mock, only this file (base URL,
// auth headers) and the feature service files need to change.

export async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  // Read as text first so an HTML error page (for example from the host) gives a clear message.
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    const preview = text.replace(/\s+/g, ' ').slice(0, 180);
    throw new Error(`API returned a non-JSON response (HTTP ${response.status}). ${preview || 'Empty response'}`);
  }
  if (!response.ok) throw new Error(data.error || `The request could not be completed (HTTP ${response.status}).`);
  return data;
}
