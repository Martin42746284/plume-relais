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
  const paragraphs = fullContent.split('\n\n').filter(p => p.trim());
  if (paragraphs.length === 0) return '';

  const preview = paragraphs.slice(-numberOfParagraphsToShow).join('\n\n');
  const hiddenCount = Math.max(0, paragraphs.length - numberOfParagraphsToShow);

  let result = '';
  if (hiddenCount > 0) {
    result = `[... ${hiddenCount} paragraph${hiddenCount > 1 ? 's' : ''} hidden ...]\n\n`;
  }
  result += preview;

  return result;
}

export const canViewContributions = () => true;
export const canContribute = () => true;

export function getStoryReadableContent(
  openingParagraph: string,
  contributions: Array<{ text: string; creator?: { username: string } }>,
  displayMode: 'full' | 'blind',
  userHasContributed: boolean,
  blindModeShowParagraphs: number = 1
): string {
  const allParagraphs = [openingParagraph, ...contributions.map(c => c.text)];

  if (displayMode === 'blind' && !userHasContributed) {
    const allText = allParagraphs.join('\n\n');
    return formatBlindStoryPreview(allText, blindModeShowParagraphs);
  }

  return allParagraphs.join('\n\n');
}
