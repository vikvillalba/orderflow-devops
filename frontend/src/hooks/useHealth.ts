import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

export type HealthState = 'checking' | 'up' | 'down';

const POLL_MS = 15_000;

/** Consulta /actuator/health al cargar, cada 15 s y al volver a la pestaña. */
export function useHealth() {
  const [state, setState] = useState<HealthState>('checking');

  const check = useCallback(async () => {
    try {
      const health = await api.health();
      setState(health.status === 'UP' ? 'up' : 'down');
    } catch {
      setState('down');
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(check, POLL_MS);
    const onFocus = () => void check();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [check]);

  return { state, recheck: check };
}
