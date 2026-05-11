import { useState } from "react";

export function usePersistedTab<T extends string>(key: string, defaultValue: T): [T, (v: T) => void] {
  const [tab, setTabState] = useState<T>(() => {
    const stored = sessionStorage.getItem(key);
    return (stored as T) ?? defaultValue;
  });

  function setTab(value: T) {
    sessionStorage.setItem(key, value);
    setTabState(value);
  }

  return [tab, setTab];
}
