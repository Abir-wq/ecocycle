'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

/** Fetch helper with loading / error / reload for authenticated API GETs. Pass null to skip. */
export function useApi(path, { auth = true } = {}) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [extra, setExtra] = useState({});
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!path) return;
      const id = ++seq.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await api(path, { auth });
        if (id !== seq.current) return;
        const { data: d, meta: m, success, ...rest } = res;
        setData(d);
        setMeta(m || null);
        setExtra(rest);
      } catch (e) {
        if (id === seq.current) setError(e);
      } finally {
        if (id === seq.current) setLoading(false);
      }
    },
    [path, auth]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch / sync from external data
    load();
  }, [load]);

  return { data, meta, extra, loading, error, reload: load, setData };
}

export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
