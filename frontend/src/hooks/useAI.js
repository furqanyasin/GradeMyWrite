import { useState, useCallback } from 'react';
import { safeSetItem } from './useLocalStorage.js';

const AI_QUOTA_KEY = 'gmw-ai-quota';
const DEFAULT_LIMIT = 5000; // Individual 5K plan equivalent

function getQuota() {
  try {
    const stored = JSON.parse(localStorage.getItem(AI_QUOTA_KEY) || '{}');
    const thisMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
    if (stored.month !== thisMonth) {
      return { month: thisMonth, used: 0, limit: stored.limit || DEFAULT_LIMIT };
    }
    return stored;
  } catch {
    return { month: new Date().toISOString().slice(0, 7), used: 0, limit: DEFAULT_LIMIT };
  }
}

function saveQuota(q) {
  safeSetItem(AI_QUOTA_KEY, JSON.stringify(q));
}

export function useAI() {
  const [loading, setLoading] = useState({});
  const [error, setError] = useState(null);
  const [quota, setQuota] = useState(getQuota);

  function refreshQuota() {
    setQuota(getQuota());
  }

  function consumeQuota(count = 1) {
    const q = getQuota();
    q.used += count;
    saveQuota(q);
    setQuota({ ...q });
    return q.used <= q.limit;
  }

  const call = useCallback(async (endpoint, body, countsAgainstQuota = false) => {
    if (countsAgainstQuota) {
      const q = getQuota();
      if (q.used >= q.limit) {
        throw new Error(`AI quota reached (${q.used}/${q.limit} this month). Upgrade to get more rewrites.`);
      }
    }
    setLoading(l => ({ ...l, [endpoint]: true }));
    setError(null);
    try {
      const res = await fetch(`/api/ai/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI request failed');
      if (countsAgainstQuota) consumeQuota(1);
      return data;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(l => ({ ...l, [endpoint]: false }));
    }
  }, []);

  return { call, loading, error, quota, refreshQuota };
}
