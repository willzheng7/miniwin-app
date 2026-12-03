import { useState, useRef, useCallback } from 'react';

interface UseComboReturn {
  combo: number;
  recordCompletion: () => number; // Returns current combo count
  resetCombo: () => void;
}

const COMBO_TIMEOUT_MS = 5000; // 5 seconds window for combo

export const useCombo = (): UseComboReturn => {
  const [combo, setCombo] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCompletionRef = useRef<number>(0);

  const resetCombo = useCallback(() => {
    setCombo(0);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const recordCompletion = useCallback((): number => {
    const now = Date.now();
    const timeSinceLastCompletion = now - lastCompletionRef.current;
    lastCompletionRef.current = now;

    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    let newCombo: number;

    // If within combo window, increment; otherwise, start fresh
    if (timeSinceLastCompletion <= COMBO_TIMEOUT_MS && combo > 0) {
      newCombo = combo + 1;
    } else {
      newCombo = 1;
    }

    setCombo(newCombo);

    // Set timeout to reset combo after window expires
    timeoutRef.current = setTimeout(() => {
      setCombo(0);
    }, COMBO_TIMEOUT_MS);

    return newCombo;
  }, [combo]);

  return {
    combo,
    recordCompletion,
    resetCombo,
  };
};
