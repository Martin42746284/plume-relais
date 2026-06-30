export function canViewStoryContent(
  displayMode: 'full' | 'blind',
  userHasContributed: boolean
): boolean {
  // In blind mode, can't view full content until after contributing
  if (displayMode === 'blind' && !userHasContributed) {
    return false;
  }
  return true;
}

export function formatBlindStoryPreview(
  fullContent: string,
  numberOfParagraphsToShow: number = 1
): string {
  const paragraphs = fullContent.split('\n\n');
  const preview = paragraphs.slice(-numberOfParagraphsToShow).join('\n\n');
  return `[... story continues ...]\n\n${preview}`;
}

export const canViewContributions = () => true;
export const canContribute = () => true;

export function getStoryReadableContent(
  openingParagraph: string,
  contributions: Array<{ text: string; creator?: { username: string } }>,
  displayMode: 'full' | 'blind',
  userHasContributed: boolean
): string {
  if (displayMode === 'blind' && !userHasContributed) {
    // Show only last paragraph in blind mode
    const allText = [openingParagraph, ...contributions.map(c => c.text)].join('\n\n');
    return formatBlindStoryPreview(allText, 1);
  }

  // Show full content
  return [openingParagraph, ...contributions.map(c => c.text)].join('\n\n');
}
