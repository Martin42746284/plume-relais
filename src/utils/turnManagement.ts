import { supabase } from '../../utils/supabase';

export const checkAndCloseTurns = async () => {
  try {
    // Get all open turns that have exceeded their duration
    const now = new Date();
    
    const { data: openTurns, error } = await supabase
      .from('turns')
      .select('id, story_id, created_at, turn_number')
      .eq('status', 'open')
      .lt('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()); // Simplified: check last 24h

    if (error) throw error;

    if (!openTurns || openTurns.length === 0) {
      return;
    }

    // For each open turn, get the story's turn_duration and check if it should be closed
    for (const turn of openTurns) {
      const { data: story } = await supabase
        .from('stories')
        .select('turn_duration')
        .eq('id', turn.story_id)
        .single();

      if (!story) continue;

      const createdTime = new Date(turn.created_at).getTime();
      const now = new Date().getTime();
      const elapsed = Math.floor((now - createdTime) / 1000);

      // If elapsed time exceeds turn duration, close the turn
      if (elapsed > story.turn_duration) {
        await closeTurn(turn.id, turn.story_id);
      }
    }
  } catch (error) {
    console.error('Error checking and closing turns:', error);
  }
};

export const closeTurn = async (turnId: string, storyId: string) => {
  try {
    // Get the highest voted contribution
    const { data: contributions, error: contribError } = await supabase
      .from('contributions')
      .select('id, vote_count')
      .eq('turn_id', turnId)
      .order('vote_count', { ascending: false })
      .limit(1);

    if (contribError) throw contribError;

    if (!contributions || contributions.length === 0) {
      // No contributions, just close the turn
      await supabase
        .from('turns')
        .update({
          status: 'closed',
          closed_at: new Date().toISOString(),
        })
        .eq('id', turnId);
      return;
    }

    const winningContribution = contributions[0];

    // Update turn as closed
    await supabase
      .from('turns')
      .update({
        status: 'closed',
        winning_contribution_id: winningContribution.id,
        closed_at: new Date().toISOString(),
      })
      .eq('id', turnId);

    // Mark winning contribution as canon
    await supabase
      .from('contributions')
      .update({ is_canon: true })
      .eq('id', winningContribution.id);

    // Check if story should be completed
    const { data: story } = await supabase
      .from('stories')
      .select('max_contributions')
      .eq('id', storyId)
      .single();

    if (story) {
      const { data: contributions } = await supabase
        .from('contributions')
        .select('id')
        .eq('story_id', storyId)
        .eq('is_canon', true);

      if (contributions && contributions.length >= story.max_contributions) {
        await supabase
          .from('stories')
          .update({ status: 'completed' })
          .eq('id', storyId);
      }
    }
  } catch (error) {
    console.error('Error closing turn:', error);
    throw error;
  }
};

export const shouldCreateNextTurn = async (storyId: string): Promise<boolean> => {
  try {
    const { data: story } = await supabase
      .from('stories')
      .select('status, max_contributions')
      .eq('id', storyId)
      .single();

    if (!story || story.status !== 'active') {
      return false;
    }

    const { data: contributions } = await supabase
      .from('contributions')
      .select('id')
      .eq('story_id', storyId)
      .eq('is_canon', true);

    return !contributions || contributions.length < story.max_contributions;
  } catch (error) {
    console.error('Error checking if should create next turn:', error);
    return false;
  }
};
