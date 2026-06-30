import { supabase } from '../utils/supabase';
import { useReputationStore } from '../store/reputationStore';

export async function closeTurn(
  turnId: string,
  storyId: string
): Promise<{ winningContributionId: string; winningText: string }> {
  try {
    // Get winning contribution (highest vote count)
    const { data: contributions, error: contribError } = await supabase
      .from('contributions')
      .select('*')
      .eq('turn_id', turnId)
      .order('vote_count', { ascending: false })
      .limit(1);

    if (contribError) throw contribError;

    const winningContribution = contributions?.[0];
    if (!winningContribution) {
      throw new Error('No contributions found for this turn');
    }

    // Update turn
    const { error: turnError } = await supabase
      .from('turns')
      .update({
        status: 'closed',
        winning_contribution_id: winningContribution.id,
        closed_at: new Date().toISOString(),
      })
      .eq('id', turnId);

    if (turnError) throw turnError;

    // Mark as canon
    const { error: canonError } = await supabase
      .from('contributions')
      .update({ is_canon: true })
      .eq('id', winningContribution.id);

    if (canonError) throw canonError;

    // Award badge to winner
    const reputationStore = useReputationStore();
    await reputationStore.awardBadge(winningContribution.user_id, 'wordsmith');

    // Create next turn
    const { data: story } = await supabase
      .from('stories')
      .select('max_contributions')
      .eq('id', storyId)
      .single();

    const { data: currentTurns } = await supabase
      .from('turns')
      .select('turn_number')
      .eq('story_id', storyId)
      .order('turn_number', { ascending: false })
      .limit(1);

    const nextTurnNumber = (currentTurns?.[0]?.turn_number || 0) + 1;

    // Check if story should be completed
    if (story && nextTurnNumber > story.max_contributions) {
      // Mark story as completed
      await supabase
        .from('stories')
        .update({ status: 'completed' })
        .eq('id', storyId);
    } else {
      // Create next turn
      const { data: firstParticipant } = await supabase
        .from('story_participants')
        .select('user_id')
        .eq('story_id', storyId)
        .limit(1)
        .single();

      if (firstParticipant) {
        await supabase.from('turns').insert([
          {
            story_id: storyId,
            turn_number: nextTurnNumber,
            status: 'open',
            creator_id: firstParticipant.user_id,
          },
        ]);
      }
    }

    return {
      winningContributionId: winningContribution.id,
      winningText: winningContribution.text,
    };
  } catch (error) {
    console.error('Failed to close turn:', error);
    throw error;
  }
}

export function formatBlindContent(
  fullText: string,
  numberOfParagraphsToShow: number = 1
): string {
  const paragraphs = fullText.split('\n\n').filter(p => p.trim());
  const shown = paragraphs.slice(-numberOfParagraphsToShow);
  return `[...${paragraphs.length - shown.length} paragraphs hidden...]\n\n${shown.join('\n\n')}`;
}

export async function getStoryWithBlindMode(
  storyId: string,
  userId: string,
  displayMode: 'full' | 'blind'
): Promise<{ content: string; isBlind: boolean }> {
  try {
    // Get story
    const { data: story } = await supabase
      .from('stories')
      .select('opening_paragraph, display_mode')
      .eq('id', storyId)
      .single();

    if (!story) throw new Error('Story not found');

    // Get contributions
    const { data: contributions } = await supabase
      .from('contributions')
      .select('text')
      .eq('story_id', storyId)
      .eq('is_canon', true)
      .order('created_at', { ascending: true });

    // Check if user has contributed in current turn
    const { data: currentTurn } = await supabase
      .from('turns')
      .select('id')
      .eq('story_id', storyId)
      .eq('status', 'open')
      .single();

    const { data: userContribution } = await supabase
      .from('contributions')
      .select('id')
      .eq('story_id', storyId)
      .eq('user_id', userId)
      .eq('turn_id', currentTurn?.id || '')
      .single();

    const userHasContributed = !!userContribution;

    // Build content
    const allText =
      (story.opening_paragraph || '') +
      '\n\n' +
      (contributions?.map((c: any) => c.text).join('\n\n') || '');

    const isBlindMode = displayMode === 'blind' && !userHasContributed;
    const content = isBlindMode ? formatBlindContent(allText, 1) : allText;

    return { content, isBlind: isBlindMode };
  } catch (error) {
    console.error('Failed to get story with blind mode:', error);
    throw error;
  }
}

export async function checkAndCloseTurns(): Promise<void> {
  try {
    // Get all active stories with expired total_duration
    const { data: stories, error: storiesError } = await supabase
      .from('stories')
      .select('id, total_duration, created_at, status')
      .eq('status', 'active');

    if (storiesError) throw storiesError;

    if (!stories || stories.length === 0) return;

    for (const story of stories) {
      if (!story.total_duration || !story.created_at) continue;

      const elapsedSeconds = (Date.now() - new Date(story.created_at).getTime()) / 1000;

      // Check if story has exceeded total duration
      if (elapsedSeconds > story.total_duration) {
        try {
          // Mark story as completed
          await supabase
            .from('stories')
            .update({ status: 'completed' })
            .eq('id', story.id);
        } catch (error) {
          console.error(`Failed to complete story ${story.id}:`, error);
        }
      }
    }

    // Also check for open turns that need to be auto-closed
    const { data: turns, error: turnsError } = await supabase
      .from('turns')
      .select(`
        id,
        story_id,
        turn_number,
        created_at,
        stories:story_id(turn_duration, created_at)
      `)
      .eq('status', 'open');

    if (turnsError) throw turnsError;

    if (!turns || turns.length === 0) return;

    for (const turn of turns) {
      if (!turn.created_at || !turn.stories) continue;

      const elapsedSeconds = (Date.now() - new Date(turn.created_at).getTime()) / 1000;
      const turnDuration = (turn.stories as any).turn_duration || 600; // Default 10 minutes

      // Check if turn duration has expired
      if (elapsedSeconds > turnDuration) {
        try {
          // Get contributions for this turn, ordered by vote count
          const { data: contributions, error: contribError } = await supabase
            .from('contributions')
            .select('*')
            .eq('turn_id', turn.id)
            .order('vote_count', { ascending: false })
            .limit(1);

          if (contribError) throw contribError;

          if (contributions && contributions.length > 0) {
            // Use existing closeTurn function logic
            const winningContribution = contributions[0];

            // Update turn
            await supabase
              .from('turns')
              .update({
                status: 'closed',
                winning_contribution_id: winningContribution.id,
                closed_at: new Date().toISOString(),
              })
              .eq('id', turn.id);

            // Mark as canon
            await supabase
              .from('contributions')
              .update({ is_canon: true })
              .eq('id', winningContribution.id);

            // Create next turn
            const nextTurnNumber = turn.turn_number + 1;

            // Get story max contributions
            const { data: storyData } = await supabase
              .from('stories')
              .select('max_contributions')
              .eq('id', turn.story_id)
              .single();

            if (storyData && nextTurnNumber <= storyData.max_contributions) {
              // Get a participant to assign the turn
              const { data: participant } = await supabase
                .from('story_participants')
                .select('user_id')
                .eq('story_id', turn.story_id)
                .limit(1)
                .single();

              if (participant) {
                await supabase.from('turns').insert([
                  {
                    story_id: turn.story_id,
                    turn_number: nextTurnNumber,
                    status: 'open',
                    creator_id: participant.user_id,
                  },
                ]);
              }
            } else {
              // Mark story as completed
              await supabase
                .from('stories')
                .update({ status: 'completed' })
                .eq('id', turn.story_id);
            }
          }
        } catch (error) {
          console.error(`Failed to auto-close turn ${turn.id}:`, error);
        }
      }
    }
  } catch (error) {
    console.error('Failed to check and close turns:', error);
  }
}
