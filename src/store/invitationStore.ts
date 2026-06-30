import { create } from 'zustand';
import { supabase } from '../utils/supabase';

export interface Invitation {
  id: string;
  story_id: string;
  invited_user_id?: string;
  invited_email?: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  story?: {
    title: string;
    creator?: { username: string };
  };
}

interface InvitationStore {
  invitations: Invitation[];
  loading: boolean;
  error: string | null;

  fetchMyInvitations: (userId: string) => Promise<void>;
  fetchStoryInvitations: (storyId: string) => Promise<void>;
  sendInvitation: (storyId: string, email: string) => Promise<void>;
  acceptInvitation: (invitationId: string, userId: string) => Promise<void>;
  declineInvitation: (invitationId: string) => Promise<void>;
  revokeInvitation: (invitationId: string) => Promise<void>;
}

export const useInvitationStore = create<InvitationStore>((set) => ({
  invitations: [],
  loading: false,
  error: null,

  fetchMyInvitations: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userEmail = userData.user?.email;

      if (!userEmail) {
        set({ invitations: [] });
        return;
      }

      const { data, error } = await supabase
        .from('invitations')
        .select('id, story_id, invited_email, status, created_at')
        .eq('invited_email', userEmail)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Load stories separately
      const storyIds = (data || []).map(inv => inv.story_id);
      let storiesMap: Record<string, any> = {};

      if (storyIds.length > 0) {
        const { data: stories } = await supabase
          .from('stories')
          .select('id, title, creator_id, creator:creator_id(username)')
          .in('id', storyIds);

        if (stories) {
          storiesMap = Object.fromEntries(stories.map(s => [s.id, s]));
        }
      }

      const invitationsWithStories = (data || []).map(inv => ({
        ...inv,
        story: storiesMap[inv.story_id] || null,
      }));

      set({ invitations: invitationsWithStories as any });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch invitations';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchStoryInvitations: async (storyId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('invitations')
        .select('*')
        .eq('story_id', storyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ invitations: data as Invitation[] });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch invitations';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  sendInvitation: async (storyId: string, email: string) => {
    try {
      set({ loading: true, error: null });

      const { error } = await supabase.from('invitations').insert([
        {
          story_id: storyId,
          invited_user_id: null,
          invited_email: email,
          status: 'pending',
        },
      ]);

      if (error) throw error;
      set({ error: null });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send invitation';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  acceptInvitation: async (invitationId: string, userId: string) => {
    try {
      set({ loading: true, error: null });

      // Get the invitation details
      const { data: invitation, error: fetchError } = await supabase
        .from('invitations')
        .select('story_id')
        .eq('id', invitationId)
        .single();

      if (fetchError) throw fetchError;

      // Update invitation status
      const { error: updateError } = await supabase
        .from('invitations')
        .update({ status: 'accepted' })
        .eq('id', invitationId);

      if (updateError) throw updateError;

      // Add user as participant to the story
      const { error: participantError } = await supabase
        .from('story_participants')
        .insert([
          {
            story_id: invitation.story_id,
            user_id: userId,
          },
        ])
        .select();

      if (participantError && !participantError.message.includes('duplicate')) {
        throw participantError;
      }

      set((state) => ({
        invitations: state.invitations.filter((inv) => inv.id !== invitationId),
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to accept invitation';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  declineInvitation: async (invitationId: string) => {
    try {
      set({ loading: true, error: null });

      const { error } = await supabase
        .from('invitations')
        .update({ status: 'declined' })
        .eq('id', invitationId);

      if (error) throw error;

      set((state) => ({
        invitations: state.invitations.filter((inv) => inv.id !== invitationId),
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to decline invitation';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  revokeInvitation: async (invitationId: string) => {
    try {
      set({ loading: true, error: null });

      const { error } = await supabase
        .from('invitations')
        .delete()
        .eq('id', invitationId);

      if (error) throw error;

      set((state) => ({
        invitations: state.invitations.filter((inv) => inv.id !== invitationId),
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to revoke invitation';
      set({ error: message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));
