import { useEffect, useState } from 'react';
import { fetchPublicDesigners, getCachedPublicDesigners } from '../services/publicDesignersService';

export default function usePublicDesigners(city) {
  const initialCached = getCachedPublicDesigners(city);
  const [designers, setDesigners] = useState(() => initialCached ?? []);
  const [loading, setLoading] = useState(() => initialCached === null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let fetching = false;
    const cached = getCachedPublicDesigners(city);
    const hasCached = Array.isArray(cached);

    if (hasCached) {
      setDesigners(cached);
      setLoading(false);
    } else {
      setDesigners([]);
      setLoading(true);
    }
    setError('');

    let lastFailed = false;
    const load = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const results = await fetchPublicDesigners(city);
        lastFailed = false;
        if (active) {
          setDesigners(results);
          setError('');
        }
      } catch (requestError) {
        lastFailed = true;
        if (active) setError(requestError.message || 'Could not load active personal stylist profiles.');
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    };

    load();
    const refreshTimer = window.setInterval(() => {
      if (!document.hidden && !lastFailed) {
        load();
      }
    }, 30000);
    const handleFocus = () => {
      if (!document.hidden) {
        load();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', handleFocus);
    };
  }, [city]);

  return { designers, loading, error };
}
