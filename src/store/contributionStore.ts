import { create } from 'zustand';
import { supabase } from '../utils/supabase';
import { badgeService } from '../utils/badgeService';

export interface Turn {
  id: string;
  story_id: string;
  turn_number: number;
  status: 'open' | 'closed';
  creator_id: string;
  winning_contribution_id?: string;
  created_at: string;
  closed_at?: string;
}

export interface Contribution {
  id: string;
  turn_id: string;
  story_id: string;
  user_id: string;
  text: string;
  vote_count: number;
  is_canon: boolean;
  created_at: string;
  creator?: { username: string };
}

interface ContributionStore {
  currentTurn: Turn | null;
  turnContributions: Contribution[];
  userContributionId: string | null;
  loading: boolean;
  error: string | null;

  fetchCurrentTurn: (storyId: string) => Promise<void>;
  fetchTurnContributions: (turnId: string) => Promise<void>;
  submitContribution: (storyId: string, turnId: string, userId: string, text: string) => Promise<void>;
  submitVote: (turnId: string, contributionId: string, userId: string) => Promise<void>;
  getUserContributionForTurn: (turnId: string, userId: string) => Promise<string | null>;
  getUserVoteForTurn: (turnId: string, userId: string) => Promise<string | null>;
  getWinningContribution: (turnId: string) => Promise<Contribution | null>;
  closeTurn: (turnId: string, winningContributionId: string) => Promise<void>;
}

export const useContributionStore = create<ContributionStore>((set, get) => ({
  currentTurn: null,
  turnContributions: [],
  userContributionId: null,
  loading: false,
  error: null,

  fetchCurrentTurn: async (storyId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', storyId)
        .eq('status', 'open')
        .order('turn_number', { ascending: false })
        .limit(1);

      if (error) throw error;
      set({ currentTurn: data && data.length > 0 ? data[0] : null });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch turn';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchTurnContributions: async (turnId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('contributions')
        .select(`
          *,
          creator:user_id(username)
        `)
        .eq('turn_id', turnId)
        .eq('is_canon', false)
        .order('vote_count', { ascending: false });

      if (error) throw error;
      set({ turnContributions: data as Contribution[] });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch contributions';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  submitContribution: async (storyId: string, turnId: string, userId: string, text: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('contributions')
        .insert([{
          story_id: storyId,
          turn_id: turnId,
          user_id: userId,
          text: text.trim(),
          vote_count: 0,
          is_canon: false,
        }])
        .select()
        .single();

      if (error) throw error;
      set({ userContributionId: data.id });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit contribution';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  submitVote: async (turnId: string, contributionId: string, userId: string) => {
    set({ loading: true, error: null });
    try {
      // First, check if user already voted in this turn
      const { data: existingVotes } = await supabase
        .from('votes')
        .select('contribution_id')
        .eq('turn_id', turnId)
        .eq('user_id', userId);

      // If voting for the same contribution again, just return
      if (existingVotes && existingVotes.length > 0 && existingVotes[0].contribution_id === contributionId) {
        set({ loading: false });
        return;
      }

      // Delete previous vote if exists
      if (existingVotes && existingVotes.length > 0) {
        const previousContributionId = existingVotes[0].contribution_id;
        await supabase
          .from('votes')
          .delete()
          .eq('turn_id', turnId)
          .eq('user_id', userId);
      }

      // Insert new vote
      const { error } = await supabase
        .from('votes')
        .insert([{
          turn_id: turnId,
          contribution_id: contributionId,
          user_id: userId,
        }]);

      if (error) throw error;

      // Wait a moment for triggers to update vote_count
      await new Promise(resolve => setTimeout(resolve, 100));

      // Reload contributions to show updated vote count
      await get().fetchTurnContributions(turnId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to vote';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getUserContributionForTurn: async (turnId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .from('contributions')
        .select('id')
        .eq('turn_id', turnId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data?.id || null;
    } catch (error) {
      return null;
    }
  },

  getUserVoteForTurn: async (turnId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .from('votes')
        .select('contribution_id')
        .eq('turn_id', turnId)
        .eq('user_id', userId)
        .limit(1);

      if (error) {
        console.error('Get user vote error:', error);
        return null;
      }
      return data && data.length > 0 ? data[0].contribution_id : null;
    } catch (error) {
      console.error('Get user vote exception:', error);
      return null;
    }
  },

  getWinningContribution: async (turnId: string) => {
    try {
      const { data, error } = await supabase
        .from('contributions')
        .select(`
          *,
          creator:user_id(username)
        `)
        .eq('turn_id', turnId)
        .eq('is_canon', false)
        .order('vote_count', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as Contribution || null;
    } catch (error) {
      return null;
    }
  },

  closeTurn: async (turnId: string, winningContributionId: string) => {
    set({ loading: true, error: null });
    try {
      console.log('Closing turn:', turnId, 'with winner:', winningContributionId);

      // Get the turn details to find story_id and turn_number
      const { data: turn, error: turnError } = await supabase
        .from('turns')
        .select('story_id, turn_number, creator_id')
        .eq('id', turnId)
        .single();

      if (turnError) {
        console.error('Turn fetch error:', turnError);
        throw turnError;
      }
      if (!turn) throw new Error('Turn not found');

      console.log('Turn details:', turn);

      // Get winning contribution to find the winner's user_id
      const { data: winningContrib } = await supabase
        .from('contributions')
        .select('user_id')
        .eq('id', winningContributionId)
        .single();

      if (winningContrib) {
        const winnerId = winningContrib.user_id;

        // Award badge to the winner
        try {
          await badgeService.awardBadgeIfEarned(winnerId, 'wordsmith');
          await badgeService.updateContributionStats(winnerId);
        } catch (badgeError) {
          console.error('Error awarding badge:', badgeError);
        }
      }

      // Close the current turn and mark winning contribution as canon
      const { data, error: rpcError } = await supabase
        .rpc('close_turn_and_mark_canon', {
          p_turn_id: turnId,
          p_contribution_id: winningContributionId,
          p_story_id: turn.story_id,
          p_turn_number: turn.turn_number,
          p_creator_id: turn.creator_id,
        });

      if (rpcError) {
        console.error('RPC close turn error:', rpcError);
        throw rpcError;
      }

      console.log('Turn closed and canonical update applied:', data);

      set({ currentTurn: null });

      // Return result data to indicate if story is completed
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to close turn';
      console.error('Close turn error:', error);
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));
