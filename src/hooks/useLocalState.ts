import { useCallback, useEffect, useRef, useState } from "react";

export function useLocalState<T>(key: string, initialValue: T, onStorageError: () => void) {
  const initialValueRef = useRef(initialValue);
  initialValueRef.current = initialValue;

  const load = (storageKey: string): T => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as T) : initialValueRef.current;
    } catch {
      return initialValueRef.current;
    }
  };

  const [entry, setEntry] = useState<{ key: string; value: T }>(() => ({ key, value: load(key) }));
  const value = entry.key === key ? entry.value : load(key);

  const setValue = useCallback((update: T | ((current: T) => T)) => {
    setEntry((current) => {
      const currentValue = current.key === key ? current.value : load(key);
      return {
        key,
        value: typeof update === "function"
          ? (update as (previous: T) => T)(currentValue)
          : update,
      };
    });
  }, [key]);

  useEffect(() => {
    if (entry.key !== key) {
      setEntry({ key, value: load(key) });
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      onStorageError();
    }
  }, [entry, key, onStorageError, value]);

  return [value, setValue] as const;
}
