import { useEffect, useState } from 'react';

interface TurnTimerState {
  timeRemaining: number;
  isTimeUp: boolean;
  formattedTime: string;
}

export const useTurnTimer = (
  createdAt: string | null | undefined,
  duration: number | null | undefined,
  enabled: boolean = true
): TurnTimerState => {
  const [state, setState] = useState<TurnTimerState>({
    timeRemaining: 0,
    isTimeUp: false,
    formattedTime: '00:00',
  });

  useEffect(() => {
    if (!enabled || !createdAt || !duration) {
      return;
    }

    const calculateTimeRemaining = () => {
      const createdTime = new Date(createdAt).getTime();
      const now = new Date().getTime();
      const elapsed = Math.floor((now - createdTime) / 1000);
      const remaining = Math.max(0, duration - elapsed);

      const minutes = Math.floor(remaining / 60);
      const seconds = remaining % 60;
      const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

      setState({
        timeRemaining: remaining,
        isTimeUp: remaining === 0,
        formattedTime: formatted,
      });

      return remaining;
    };

    calculateTimeRemaining();

    const interval = setInterval(() => {
      const remaining = calculateTimeRemaining();
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt, duration, enabled]);

  return state;
};
