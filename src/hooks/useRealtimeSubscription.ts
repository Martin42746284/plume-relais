import { useEffect, useRef } from 'react';
import { supabase } from '../utils/supabase';

interface SubscriptionCallbacks {
  onInsert?: (data: any) => void;
  onUpdate?: (data: any) => void;
  onDelete?: (data: any) => void;
}

export function useRealtimeSubscription(
  table: string,
  filter: string,
  callbacks: SubscriptionCallbacks | ((data: any) => void)
) {
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    // Handle both old and new API
    const handleCallbacks = typeof callbacks === 'function'
      ? { onInsert: callbacks, onUpdate: callbacks }
      : callbacks;

    if (!table || !filter) return;

    // Subscribe to changes
    const channel = supabase
      .channel(`${table}:${filter}:${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: table,
          filter: filter,
        },
        (payload: any) => {
          if (payload.eventType === 'INSERT' && handleCallbacks.onInsert) {
            handleCallbacks.onInsert(payload.new);
          } else if (payload.eventType === 'UPDATE' && handleCallbacks.onUpdate) {
            handleCallbacks.onUpdate(payload.new);
          } else if (payload.eventType === 'DELETE' && handleCallbacks.onDelete) {
            handleCallbacks.onDelete(payload.old);
          }
        }
      )
      .subscribe();

    subscriptionRef.current = channel;

    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
      }
    };
  }, [table, filter]);
}
