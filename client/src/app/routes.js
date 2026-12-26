import { useEffect, useState } from 'react';

// Screens are addressed by the part of the URL after "#", for example "#/groups/g-1".
// Using the hash keeps the back button working without any server setup.
//
//   path                   route name      params
//   /                      overview
//   /groups                groups
//   /groups/:id            group           { id }
//   /expenses              expenses
//   /expenses/new          expense-new     query: ?group=<groupId>
//   /expenses/:id/edit     expense-edit    { id }
//   /settle                settle          { rest }  (anything after /settle/, for sub-screens)
//   /activity              activity
//   /saved                 saved         (people and expenses saved in MongoDB)
//   /login, /register      login, register (signed-out screens)
//   /profile               profile         (full page on desktop; phones use the profile drawer)
const ROUTES = [
  ['overview', /^\/$/],
  ['groups', /^\/groups$/],
  ['group', /^\/groups\/([^/]+)$/, ['id']],
  ['expenses', /^\/expenses$/],
  ['expense-new', /^\/expenses\/new$/],
  ['expense-edit', /^\/expenses\/([^/]+)\/edit$/, ['id']],
  ['settle', /^\/settle(?:\/(.*))?$/, ['rest']],
  ['activity', /^\/activity$/],
  ['saved', /^\/saved$/],
  ['profile', /^\/profile$/],
  ['login', /^\/login$/],
  ['register', /^\/register$/],
];

export function parseLocation(hash) {
  const [rawPath, rawQuery = ''] = hash.replace(/^#/, '').split('?');
  const path = rawPath || '/';
  const query = Object.fromEntries(new URLSearchParams(rawQuery));
  for (const [name, pattern, paramNames = []] of ROUTES) {
    const match = path.match(pattern);
    if (match) {
      const params = Object.fromEntries(paramNames.map((key, index) => [key, match[index + 1] || '']));
      return { name, params, query, path };
    }
  }
  return { name: 'overview', params: {}, query: {}, path: '/' };
}

export const navigate = path => {
  window.location.hash = path;
};

// Goes back one step in the browser history, or to `fallback` when there is none.
export const goBack = (fallback = '/') => {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback);
};

export function useRoute() {
  const [route, setRoute] = useState(() => parseLocation(window.location.hash));
  useEffect(() => {
    const sync = () => setRoute(parseLocation(window.location.hash));
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return route;
}
