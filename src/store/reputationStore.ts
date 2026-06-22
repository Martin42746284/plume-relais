import { create } from 'zustand';
import { supabase } from '../utils/supabase';

export type BadgeType = 'wordsmith' | 'author' | 'voter' | 'legend';

export interface Badge {
  id: string;
  user_id: string;
  badge_type: BadgeType;
  count: number;
  created_at: string;
}

interface ReputationStore {
  badges: Badge[];
  userBadges: Badge[];
  loading: boolean;
  error: string | null;

  fetchUserBadges: (userId: string) => Promise<void>;
  awardBadge: (userId: string, badgeType: BadgeType) => Promise<void>;
  getBadgeInfo: (badgeType: BadgeType) => { icon: string; label: string; description: string };
}

const BADGE_INFO = {
  wordsmith: {
    icon: '✍️',
    label: 'Wordsmith',
    description: 'Submitted 5 canon contributions',
  },
  author: {
    icon: '📖',
    label: 'Author',
    description: 'Created 3 stories',
  },
  voter: {
    icon: '🗳️',
    label: 'Voter',
    description: 'Voted 20 times',
  },
  legend: {
    icon: '⭐',
    label: 'Legend',
    description: 'All badges earned!',
  },
};

export const useReputationStore = create<ReputationStore>((set) => ({
  badges: [],
  userBadges: [],
  loading: false,
  error: null,

  fetchUserBadges: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;
      set({ userBadges: data as Badge[] });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch badges';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  awardBadge: async (userId: string, badgeType: BadgeType) => {
    try {
      const { data: existing } = await supabase
        .from('user_badges')
        .select('id, count')
        .eq('user_id', userId)
        .eq('badge_type', badgeType)
        .single();

      if (existing) {
        // Update count
        await supabase
          .from('user_badges')
          .update({ count: (existing.count || 0) + 1 })
          .eq('id', existing.id);
      } else {
        // Create new badge
        await supabase.from('user_badges').insert([
          {
            user_id: userId,
            badge_type: badgeType,
            count: 1,
          },
        ]);
      }
    } catch (error) {
      console.error('Failed to award badge:', error);
    }
  },

  getBadgeInfo: (badgeType: BadgeType) => {
    return BADGE_INFO[badgeType];
  },
}));
