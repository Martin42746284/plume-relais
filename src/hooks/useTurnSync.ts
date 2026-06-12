import { useEffect } from 'react';
import { checkAndCloseTurns } from '../utils/turnManagement';

export const useTurnSync = (enabled: boolean = true, interval: number = 10000) => {
  useEffect(() => {
    if (!enabled) return;

    // Check immediately
    checkAndCloseTurns();

    // Then check periodically
    const timer = setInterval(() => {
      checkAndCloseTurns();
    }, interval);

    return () => clearInterval(timer);
  }, [enabled, interval]);
};
