import { create } from 'zustand';
import { supabase } from '../../utils/supabase';

export interface Contribution {
  id: string;
  turn_id: string;
  story_id: string;
  user_id: string;
  text: string;
  vote_count: number;
  is_canon: boolean;
  created_at: string;
  creator?: {
    username: string;
  };
}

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

interface ContributionStore {
  turns: Turn[];
  contributions: Contribution[];
  currentTurn: Turn | null;
  userVote: Contribution | null;
  userContributionId: string | null;
  loading: boolean;
  error: string | null;

  fetchCurrentTurn: (storyId: string) => Promise<void>;
  fetchTurnContributions: (turnId: string) => Promise<void>;
  submitContribution: (turnId: string, storyId: string, userId: string, text: string) => Promise<void>;
  submitVote: (turnId: string, contributionId: string, userId: string) => Promise<void>;
  getUserVoteForTurn: (turnId: string, userId: string) => Promise<void>;
  getUserContributionForTurn: (turnId: string, userId: string) => Promise<void>;
  closeTurnAndSelectWinner: (turnId: string) => Promise<void>;
  createNextTurn: (storyId: string, creatorId: string) => Promise<void>;
  setUserContributionId: (id: string | null) => void;
}

export const useContributionStore = create<ContributionStore>((set, get) => ({
  turns: [],
  contributions: [],
  currentTurn: null,
  userVote: null,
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
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        set({ currentTurn: data as Turn });
      } else {
        // Create first turn if none exists
        const { data: newTurn } = await supabase
          .from('turns')
          .insert([
            {
              story_id: storyId,
              turn_number: 1,
              status: 'open',
              creator_id: 'system', // Should be the story creator
            },
          ])
          .select()
          .single();

        if (newTurn) {
          set({ currentTurn: newTurn as Turn });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch current turn';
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
        .order('vote_count', { ascending: false });

      if (error) throw error;
      set({ contributions: data as Contribution[] });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch contributions';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  submitContribution: async (turnId: string, storyId: string, userId: string, text: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('contributions')
        .insert([
          {
            turn_id: turnId,
            story_id: storyId,
            user_id: userId,
            text,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      set((state) => ({
        contributions: [...state.contributions, data as Contribution],
      }));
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
      // First, remove any existing vote for this user in this turn
      await supabase
        .from('votes')
        .delete()
        .eq('turn_id', turnId)
        .eq('user_id', userId);

      // Insert new vote
      const { error: voteError } = await supabase
        .from('votes')
        .insert([
          {
            turn_id: turnId,
            contribution_id: contributionId,
            user_id: userId,
          },
        ]);

      if (voteError) throw voteError;

      // Update vote count
      const { data: votes } = await supabase
        .from('votes')
        .select('id')
        .eq('contribution_id', contributionId);

      await supabase
        .from('contributions')
        .update({ vote_count: votes?.length || 0 })
        .eq('id', contributionId);

      // Update local state
      set((state) => ({
        contributions: state.contributions.map((c) =>
          c.id === contributionId ? { ...c, vote_count: (votes?.length || 0) } : c
        ),
        userVote: state.contributions.find((c) => c.id === contributionId) || null,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit vote';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getUserVoteForTurn: async (turnId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .from('votes')
        .select(`
          contributions(*)
        `)
        .eq('turn_id', turnId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data && data.contributions) {
        set({ userVote: data.contributions as Contribution });
      }
    } catch (error) {
      // Silent error - no vote found is OK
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

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        set({ userContributionId: data.id });
      }
    } catch (error) {
      // Silent error - no contribution found is OK
    }
  },

  createNextTurn: async (storyId: string, creatorId: string) => {
    set({ loading: true, error: null });
    try {
      // Get the last turn number
      const { data: lastTurn } = await supabase
        .from('turns')
        .select('turn_number')
        .eq('story_id', storyId)
        .order('turn_number', { ascending: false })
        .limit(1)
        .single();

      const nextTurnNumber = (lastTurn?.turn_number || 0) + 1;

      const { data, error } = await supabase
        .from('turns')
        .insert([
          {
            story_id: storyId,
            turn_number: nextTurnNumber,
            status: 'open',
            creator_id: creatorId,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      set({ currentTurn: data as Turn });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create next turn';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  closeTurnAndSelectWinner: async (turnId: string) => {
    set({ loading: true, error: null });
    try {
      // Get highest voted contribution
      const { data: contributions } = await supabase
        .from('contributions')
        .select('*')
        .eq('turn_id', turnId)
        .order('vote_count', { ascending: false })
        .limit(1)
        .single();

      if (!contributions) throw new Error('No contributions found');

      // Update turn
      await supabase
        .from('turns')
        .update({
          status: 'closed',
          winning_contribution_id: contributions.id,
          closed_at: new Date().toISOString(),
        })
        .eq('id', turnId);

      // Mark winner as canon
      await supabase
        .from('contributions')
        .update({ is_canon: true })
        .eq('id', contributions.id);

      set((state) => ({
        currentTurn: state.currentTurn
          ? {
              ...state.currentTurn,
              status: 'closed',
              winning_contribution_id: contributions.id,
            }
          : null,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to close turn';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  setUserContributionId: (id: string | null) => {
    set({ userContributionId: id });
  },
}));
