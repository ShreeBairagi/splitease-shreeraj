import { useCallback, useEffect, useState } from 'react';
import { savedDataApi } from '../../services/savedData.js';

// Loads people and expenses from MongoDB when the page opens, and again after every change,
// so the screen always shows what is really saved.
//   status   'loading' | 'ready' | 'failed'  (failed = the first load did not work)
//   error    message to show, or ''
//   run(action)  runs one API call, then reloads. Returns true when the call worked.
export function useSavedData() {
  const [people, setPeople] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    // Both lists are requested at the same time, which is faster than one after the other.
    const [peopleList, expenseList] = await Promise.all([savedDataApi.listPeople(), savedDataApi.listExpenses()]);
    setPeople(peopleList);
    setExpenses(expenseList);
  }, []);

  const start = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      await load();
      setStatus('ready');
    } catch (problem) {
      setError(problem.message);
      setStatus('failed');
    }
  }, [load]);

  useEffect(() => {
    start();
  }, [start]);

  const run = async action => {
    setBusy(true);
    setError('');
    let worked = false;
    try {
      await action();
      worked = true;
      await load();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
    return worked;
  };

  return { people, expenses, status, error, busy, run, retry: start };
}
