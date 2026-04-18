import { useState, useEffect, useRef } from 'react';

let quotaWarned = false;
function notifyQuota() {
  if (quotaWarned) return;
  quotaWarned = true;
  try {
    const banner = document.createElement('div');
    banner.textContent = 'Auto-save unavailable — browser storage is full. Your work is still in the editor; export it to save.';
    banner.style.cssText = 'position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);z-index:9999;' +
      'background:#dc2626;color:#fff;padding:.6rem 1rem;border-radius:6px;font-size:13px;max-width:90%;' +
      'box-shadow:0 4px 12px rgba(0,0,0,.2);';
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 8000);
  } catch {}
}

export function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22)) notifyQuota();
    return false;
  }
}

export function useLocalStorage(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const item = localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      safeSetItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue];
}

export function useDebouncedLocalStorage(key, value, delay = 1000) {
  const timer = useRef(null);
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => safeSetItem(key, value), delay);
    return () => clearTimeout(timer.current);
  }, [key, value, delay]);
}
