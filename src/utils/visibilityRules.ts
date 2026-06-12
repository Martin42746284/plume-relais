export const canViewStoryContent = (
  displayMode: 'full' | 'blind',
  userHasContributed: boolean
): boolean => {
  // In blind mode, user can only see content after they've contributed
  if (displayMode === 'blind') {
    return userHasContributed;
  }
  // In full mode, always visible
  return true;
};

export const canViewContributions = (
  displayMode: 'full' | 'blind',
  userHasContributed: boolean,
  hasVotingStarted: boolean
): boolean => {
  // Can see contributions if:
  // 1. Full mode - always
  // 2. Blind mode + user has contributed - can see pending contributions
  // 3. Voting has started - can see all for voting
  if (displayMode === 'full') {
    return true;
  }

  if (userHasContributed || hasVotingStarted) {
    return true;
  }

  return false;
};

export const canContribute = (
  userHasContributed: boolean,
  turnStatus: 'open' | 'closed',
  userIsParticipant: boolean,
  displayMode: 'full' | 'blind'
): boolean => {
  // Can contribute if:
  // 1. Is participant
  // 2. Turn is open
  // 3. Haven't already contributed
  // 4. In blind mode - can't see full story yet (this is enforced by UI)
  return (
    userIsParticipant &&
    turnStatus === 'open' &&
    !userHasContributed
  );
};

export const formatBlindStoryPreview = (
  fullStory: string,
  displayMode: 'full' | 'blind',
  recentParagraphs: number = 2
): string => {
  if (displayMode === 'full') {
    return fullStory;
  }

  // In blind mode, show only last N paragraphs
  const paragraphs = fullStory.split('\n\n').filter((p) => p.trim());
  const lastParagraphs = paragraphs.slice(-recentParagraphs);
  return lastParagraphs.join('\n\n');
};
