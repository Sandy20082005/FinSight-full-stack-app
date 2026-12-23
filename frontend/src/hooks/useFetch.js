import { useCallback, useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../services/api';

export function useFetch(url, params = null, immediate = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const serializedParams = params ? JSON.stringify(params) : '';

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const parsedParams = serializedParams ? JSON.parse(serializedParams) : undefined;
      const res = await api.get(url, { params: parsedParams });
      setData(res.data);
      return res.data;
    } catch (err) {
      setError(getApiErrorMessage(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, [url, serializedParams]);

  useEffect(() => {
    if (immediate) {
      refetch();
    }
  }, [immediate, refetch]);

  return { data, loading, error, refetch };
}
