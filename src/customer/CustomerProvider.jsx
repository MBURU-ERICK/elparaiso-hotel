import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomerContext } from './context';
import { customerApi } from './customerApi';
export default function CustomerProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true, error: '' });
  const active = useRef(null);

  const refresh = useCallback(() => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    return customerApi.me(controller.signal).then(user => {
      if (!controller.signal.aborted) setState({ user, loading: false, error: '' });
      return user;
    }, err => {
      if (!controller.signal.aborted) {
        setState({ user: null, loading: false, error: err.status === 401 ? '' : err.message });
      }
      return null;
    });
  }, []);

  useEffect(() => {
    refresh();
    return () => active.current?.abort();
  }, [refresh]);

  return <CustomerContext value={{ ...state, refresh }}>{children}</CustomerContext>;
}
