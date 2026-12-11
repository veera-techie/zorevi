import { useEffect, useState } from 'react';
import { fetchPublicDesigners } from '../services/publicDesignersService';

export default function usePublicDesigners(city) {
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let fetching = false;
    setDesigners([]);
    setLoading(true);
    setError('');

    const load = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const results = await fetchPublicDesigners(city);
        if (active) {
          setDesigners(results);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Could not load active personal stylist profiles.');
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    };

    load();
    const refreshTimer = window.setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', load);
    };
  }, [city]);

  return { designers, loading, error };
}
