import { supabase } from './supabase';
import type { BadgeType } from '../store/reputationStore';

const BADGE_THRESHOLDS = {
  wordsmith: 5,    // Canon contributions
  author: 3,       // Stories created
  voter: 20,       // Votes cast
  legend: 0,       // Meta: when other 3 are earned
};

export const badgeService = {
  async awardBadgeIfEarned(userId: string, badgeType: Exclude<BadgeType, 'legend'>) {
    try {
      const { data: existing } = await supabase
        .from('user_badges')
        .select('count')
        .eq('user_id', userId)
        .eq('badge_type', badgeType)
        .single();

      const newCount = (existing?.count || 0) + 1;

      // Upsert the badge
      const { error } = await supabase.from('user_badges').upsert(
        [
          {
            user_id: userId,
            badge_type: badgeType,
            count: newCount,
            created_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'user_id,badge_type' }
      );

      if (error) throw error;

      // Check if threshold reached
      if (newCount >= BADGE_THRESHOLDS[badgeType]) {
        await badgeService.checkAndAwardLegend(userId);
      }

      return newCount >= BADGE_THRESHOLDS[badgeType];
    } catch (error) {
      console.error(`Error awarding ${badgeType} badge:`, error);
      return false;
    }
  },

  async checkAndAwardLegend(userId: string) {
    try {
      const { data: badges } = await supabase
        .from('user_badges')
        .select('badge_type, count')
        .eq('user_id', userId)
        .in('badge_type', ['wordsmith', 'author', 'voter']);

      if (!badges || badges.length < 3) return false;

      const hasAllBadges = badges.every((b: any) => {
        const required = BADGE_THRESHOLDS[b.badge_type as Exclude<BadgeType, 'legend'>];
        return b.count >= required;
      });

      if (hasAllBadges) {
        await supabase.from('user_badges').upsert(
          [
            {
              user_id: userId,
              badge_type: 'legend',
              count: 1,
              created_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'user_id,badge_type' }
        );
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error checking legend badge:', error);
      return false;
    }
  },

  async updateContributionStats(userId: string) {
    try {
      const { count: canonCount } = await supabase
        .from('contributions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_canon', true);

      if ((canonCount || 0) > 0 && (canonCount || 0) % 5 === 0) {
        await badgeService.awardBadgeIfEarned(userId, 'wordsmith');
      }
    } catch (error) {
      console.error('Error updating contribution stats:', error);
    }
  },

  async updateStoryStats(userId: string) {
    try {
      const { count: storyCount } = await supabase
        .from('stories')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', userId);

      if ((storyCount || 0) > 0 && (storyCount || 0) % 3 === 0) {
        await badgeService.awardBadgeIfEarned(userId, 'author');
      }
    } catch (error) {
      console.error('Error updating story stats:', error);
    }
  },

  async updateVoteStats(userId: string) {
    try {
      const { count: voteCount } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if ((voteCount || 0) > 0 && (voteCount || 0) % 20 === 0) {
        await badgeService.awardBadgeIfEarned(userId, 'voter');
      }
    } catch (error) {
      console.error('Error updating vote stats:', error);
    }
  },
};
