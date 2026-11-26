import { useCallback, useEffect, useState } from 'react';

const STORAGE_EVENT = 'lf-local-storage';

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  }, [key, initialValue]);

  const [storedValue, setStoredValue] = useState<T>(readValue);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value;
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(key, JSON.stringify(nextValue));
            window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
          } catch {
            // Ignore quota or storage errors
          }
        }
        return nextValue;
      });
    },
    [key]
  );

  useEffect(() => {
    const handleStorageChange = (e: Event) => {
      if (e instanceof StorageEvent) {
        if (e.key === key) setStoredValue(readValue());
      } else if (e instanceof CustomEvent) {
        if ((e.detail as { key?: string } | undefined)?.key === key) {
          setStoredValue(readValue());
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(STORAGE_EVENT, handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(STORAGE_EVENT, handleStorageChange);
    };
  }, [key, readValue]);

  return [storedValue, setValue];
}
