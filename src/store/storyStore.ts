import { create } from 'zustand';
import { supabase } from '../../utils/supabase';

export interface Story {
  id: string;
  creator_id: string;
  title: string;
  opening_paragraph: string;
  visibility: 'public' | 'private';
  max_contributions: number;
  turn_duration: number;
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
        .select(`
          *,
          creator:creator_id(username, avatar_url)
        `)
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ stories: data as Story[] });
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
        .select(`
          *,
          creator:creator_id(username, avatar_url)
        `)
        .eq('creator_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ myStories: data as Story[] });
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
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          creator:creator_id(username, avatar_url)
        `)
        .eq('status', 'active')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ openStories: data as Story[] });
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
        .select(`
          *,
          creator:creator_id(username, avatar_url)
        `)
        .eq('status', 'completed')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ completedStories: data as Story[] });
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
      const { data, error } = await supabase
        .from('stories')
        .insert([story])
        .select()
        .single();

      if (error) throw error;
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

      if (error) throw error;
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

  setCurrentStory: (story: StoryFull | null) => {
    set({ currentStory: story });
  },
}));
