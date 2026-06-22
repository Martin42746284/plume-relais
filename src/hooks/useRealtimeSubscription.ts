import { useEffect, useRef } from 'react';
import { supabase } from '../utils/supabase';

export function useRealtimeSubscription(
  table: string,
  filter: string,
  onUpdate: (data: any) => void
) {
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    // Subscribe to changes
    subscriptionRef.current = supabase
      .channel(`${table}:${filter}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: table,
          filter: filter,
        },
        (payload) => {
          onUpdate(payload.new);
        }
      )
      .subscribe();

    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
      }
    };
  }, [table, filter, onUpdate]);
}
