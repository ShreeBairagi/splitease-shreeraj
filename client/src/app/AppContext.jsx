import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getGroupBalances } from '../../../shared/balances.js';
import { stateApi } from '../services/state.js';
import { useTheme } from '../hooks/useTheme.js';
import { readSession, readStored, removeSession, writeSession, writeStored } from '../utils/storage.js';
import { goBack, navigate, useRoute } from './routes.js';

const AppContext = createContext(null);
// The signed-in user is kept for this browser tab only, so a new visit starts at the login page.
const USER_KEY = 'spliteasy.session-user';

// Holds ONE copy of the server data (`data`) and reloads it after every change, so every screen
// always shows what the server has saved. Screens read everything through `useApp()`.
//
//   data           { users, groups, expenses, settlements, activity, ... } exactly as the API sends it
//   me             the signed-in user (or null)
//   groups         groups the signed-in user belongs to
//   usersById      { [userId]: user }
//   route          { name, params, query }  (see routes.js)
//   navigate/goBack
//   run(action)    runs an API call, reloads the data, shows any error in `notice`
//   groupBalances(group)  -> { netBalances, transfers } worked out from expenses and settlements
//   signIn(user) / signOut()
//   profileOpen / setProfileOpen    the profile drawer
//   dark / setDark                  theme
export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [userId, setUserId] = useState(() => readSession(USER_KEY));
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dark, setDark] = useTheme();
  const route = useRoute();

  const refresh = useCallback(async () => setData(await stateApi.load()), []);
  useEffect(() => {
    refresh().catch(error => setNotice(error.message));
  }, [refresh]);

  // Runs an API call and reloads the data afterwards. Returns the call's result, or
  // undefined when it failed (the error text is then shown through `notice`).
  const run = useCallback(
    async action => {
      setBusy(true);
      setNotice('');
      try {
        const result = await action();
        await refresh();
        return result ?? true;
      } catch (error) {
        setNotice(error.message);
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  const signIn = useCallback(user => {
    writeSession(USER_KEY, user.id);
    setUserId(user.id);
    setNotice('');
    setProfileOpen(false);
    navigate('/');
  }, []);

  const signOut = useCallback(() => {
    removeSession(USER_KEY);
    setUserId('');
    setProfileOpen(false);
    navigate('/');
  }, []);

  const value = useMemo(() => {
    const users = data?.users || [];
    const usersById = Object.fromEntries(users.map(user => [user.id, user]));
    const me = usersById[userId] || null;
    const groups = data ? data.groups.filter(group => group.members.includes(userId)) : [];
    const groupBalances = group =>
      getGroupBalances({ group, expenses: data.expenses, settlements: data.settlements });
    return {
      data,
      loaded: Boolean(data),
      me,
      groups,
      usersById,
      route,
      navigate,
      goBack,
      refresh,
      run,
      busy,
      notice,
      setNotice,
      groupBalances,
      signIn,
      signOut,
      profileOpen,
      setProfileOpen,
      dark,
      setDark,
    };
  }, [data, userId, route, refresh, run, busy, notice, signIn, signOut, profileOpen, dark, setDark]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside <AppProvider>.');
  return context;
}
