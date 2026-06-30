import { create } from 'zustand';
import { supabase } from '../utils/supabase';

export interface Story {
  id: string;
  creator_id: string;
  title: string;
  opening_paragraph: string;
  visibility: 'public' | 'private';
  max_contributions: number;
  turn_duration: number;
  total_duration?: number;
  display_mode: 'full' | 'blind';
  status: 'active' | 'completed';
  cover_image_url?: string;
  created_at: string;
  updated_at: string;
  creator?: {
    username: string;
    avatar_url?: string;
  };
}

export interface StoryFull extends Story {
  participants_count?: number;
  contributions?: Array<{
    id: string;
    text: string;
    user_id: string;
    creator?: { username: string };
  }>;
}

interface StoryStore {
  stories: Story[];
  currentStory: StoryFull | null;
  myStories: Story[];
  openStories: Story[];
  completedStories: Story[];
  loading: boolean;
  error: string | null;

  fetchStories: () => Promise<void>;
  fetchMyStories: (userId: string) => Promise<void>;
  fetchOpenStories: () => Promise<void>;
  fetchCompletedStories: () => Promise<void>;
  fetchStoryDetail: (storyId: string) => Promise<void>;
  createStory: (story: Omit<Story, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  joinStory: (storyId: string, userId: string) => Promise<void>;
  getStoryContent: (storyId: string) => Promise<string>;
  submitContribution: (storyId: string, turnId: string, userId: string, text: string) => Promise<any>;
  submitVote: (turnId: string, contributionId: string, userId: string) => Promise<void>;
  fetchContributions: (storyId: string, turnId?: string) => Promise<any[]>;
  fetchCurrentTurn: (storyId: string) => Promise<any>;
  setCurrentStory: (story: StoryFull | null) => void;
}

export const useStoryStore = create<StoryStore>((set, get) => ({
  stories: [],
  currentStory: null,
  myStories: [],
  openStories: [],
  completedStories: [],
  loading: false,
  error: null,

  fetchStories: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch creator info separately
      if (data && data.length > 0) {
        const creatorIds = [...new Set(data.map(s => s.creator_id))];
        const { data: creators } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', creatorIds);

        const creatorMap = new Map(creators?.map(c => [c.id, c]) || []);
        const enrichedData = data.map(story => ({
          ...story,
          creator: creatorMap.get(story.creator_id),
        }));
        set({ stories: enrichedData as Story[] });
      } else {
        set({ stories: data as Story[] });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch stories';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchMyStories: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('creator_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch creator info separately
      if (data && data.length > 0) {
        const creatorIds = [...new Set(data.map(s => s.creator_id))];
        const { data: creators } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', creatorIds);

        const creatorMap = new Map(creators?.map(c => [c.id, c]) || []);
        const enrichedData = data.map(story => ({
          ...story,
          creator: creatorMap.get(story.creator_id),
        }));
        set({ myStories: enrichedData as Story[] });
      } else {
        set({ myStories: data as Story[] });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch your stories';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchOpenStories: async () => {
    set({ loading: true, error: null });
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;

      // Fetch public stories
      const { data: publicStories, error: publicError } = await supabase
        .from('stories')
        .select('*')
        .eq('status', 'active')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (publicError) throw publicError;

      // Fetch private stories where user is creator
      let privateStories = [];
      if (userId) {
        const { data: creatorStories } = await supabase
          .from('stories')
          .select('*')
          .eq('status', 'active')
          .eq('visibility', 'private')
          .eq('creator_id', userId)
          .order('created_at', { ascending: false });

        privateStories = creatorStories || [];

        // Fetch story_participants to get stories where user is invited
        const { data: participants } = await supabase
          .from('story_participants')
          .select('story_id')
          .eq('user_id', userId);

        if (participants && participants.length > 0) {
          const storyIds = participants.map(p => p.story_id);
          const { data: participantStories } = await supabase
            .from('stories')
            .select('*')
            .eq('status', 'active')
            .eq('visibility', 'private')
            .in('id', storyIds)
            .order('created_at', { ascending: false });

          if (participantStories) {
            privateStories = [...privateStories, ...participantStories];
          }
        }
      }

      // Remove duplicates
      const allStoriesMap = new Map<string, any>();
      (publicStories || []).forEach(s => allStoriesMap.set(s.id, s));
      privateStories.forEach(s => allStoriesMap.set(s.id, s));
      const allStories = Array.from(allStoriesMap.values());

      // Fetch creator info separately
      if (allStories.length > 0) {
        const creatorIds = [...new Set(allStories.map(s => s.creator_id))];
        const { data: creators } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', creatorIds);

        const creatorMap = new Map(creators?.map(c => [c.id, c]) || []);
        const enrichedData = allStories.map(story => ({
          ...story,
          creator: creatorMap.get(story.creator_id),
        }));
        set({ openStories: enrichedData as Story[] });
      } else {
        set({ openStories: allStories as Story[] });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch open stories';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchCompletedStories: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('status', 'completed')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch creator info separately
      if (data && data.length > 0) {
        const creatorIds = [...new Set(data.map(s => s.creator_id))];
        const { data: creators } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', creatorIds);

        const creatorMap = new Map(creators?.map(c => [c.id, c]) || []);
        const enrichedData = data.map(story => ({
          ...story,
          creator: creatorMap.get(story.creator_id),
        }));
        set({ completedStories: enrichedData as Story[] });
      } else {
        set({ completedStories: data as Story[] });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch completed stories';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchStoryDetail: async (storyId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          creator:creator_id(username, avatar_url)
        `)
        .eq('id', storyId)
        .single();

      if (error) throw error;

      // Fetch contributions
      const { data: contributions } = await supabase
        .from('contributions')
        .select(`
          *,
          creator:user_id(username)
        `)
        .eq('story_id', storyId)
        .eq('is_canon', true)
        .order('created_at', { ascending: true });

      set({
        currentStory: {
          ...(data as Story),
          contributions: contributions as any,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch story';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  createStory: async (story: Omit<Story, 'id' | 'created_at' | 'updated_at'>) => {
    set({ loading: true, error: null });
    try {
      const storyData = {
        creator_id: story.creator_id,
        title: story.title,
        opening_paragraph: story.opening_paragraph,
        visibility: story.visibility,
        max_contributions: story.max_contributions || 10,
        turn_duration: story.turn_duration || 3600,
        total_duration: story.total_duration || 86400,
        display_mode: story.display_mode || 'full',
        status: story.status || 'active',
        cover_image_url: story.cover_image_url || null,
      };

      const { data, error } = await supabase
        .from('stories')
        .insert([storyData])
        .select()
        .single();

      if (error) {
        console.error('Story creation error:', error);
        throw new Error(`Failed to create story: ${error.message}`);
      }

      // Create the first turn automatically
      const { error: turnError } = await supabase
        .from('turns')
        .insert([{
          story_id: data.id,
          turn_number: 1,
          status: 'open',
          creator_id: story.creator_id,
        }]);

      if (turnError) {
        console.error('Turn creation error:', turnError);
        throw new Error(`Failed to create turn: ${turnError.message}`);
      }

      set((state) => ({
        myStories: [data as Story, ...state.myStories],
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create story';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  joinStory: async (storyId: string, userId: string) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase
        .from('story_participants')
        .insert([
          {
            story_id: storyId,
            user_id: userId,
          },
        ]);

      if (error && error.code !== '23505') throw error;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to join story';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getStoryContent: async (storyId: string) => {
    try {
      const { data, error } = await supabase
        .from('contributions')
        .select('text')
        .eq('story_id', storyId)
        .eq('is_canon', true)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Get opening paragraph
      const { data: storyData } = await supabase
        .from('stories')
        .select('opening_paragraph')
        .eq('id', storyId)
        .single();

      const content =
        (storyData?.opening_paragraph || '') +
        '\n\n' +
        data.map((c: any) => c.text).join('\n\n');

      return content;
    } catch (error) {
      throw error;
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
      return data;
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
      const { error } = await supabase
        .from('votes')
        .insert([{
          turn_id: turnId,
          contribution_id: contributionId,
          user_id: userId,
        }]);

      if (error) throw error;

      // Increment vote count on contribution
      const { data: contribution } = await supabase
        .from('contributions')
        .select('vote_count')
        .eq('id', contributionId)
        .single();

      if (contribution) {
        await supabase
          .from('contributions')
          .update({ vote_count: (contribution.vote_count || 0) + 1 })
          .eq('id', contributionId);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit vote';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  fetchContributions: async (storyId: string, turnId?: string) => {
    try {
      let query = supabase
        .from('contributions')
        .select('*')
        .eq('story_id', storyId)
        .eq('is_canon', false);

      if (turnId) {
        query = query.eq('turn_id', turnId);
      }

      const { data, error } = await query.order('vote_count', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      throw error;
    }
  },

  fetchCurrentTurn: async (storyId: string) => {
    try {
      const { data, error } = await supabase
        .from('turns')
        .select('*')
        .eq('story_id', storyId)
        .eq('status', 'open')
        .order('turn_number', { ascending: false })
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows found
      return data || null;
    } catch (error) {
      throw error;
    }
  },

  setCurrentStory: (story: StoryFull | null) => {
    set({ currentStory: story });
  },
}));
