import { Share } from 'react-native';

interface ContributionData {
  text: string;
  creator?: { username: string };
  is_canon?: boolean;
}

interface StoryData {
  title: string;
  opening_paragraph: string;
  creator?: { username: string };
  contributions?: ContributionData[];
}

export const storyExportService = {
  /**
   * Generate formatted text of the complete story
   */
  generateStoryText(story: StoryData): string {
    const lines: string[] = [];

    // Header
    lines.push(`📖 ${story.title}`);
    lines.push(`by ${story.creator?.username || 'Unknown Author'}`);
    lines.push('');
    lines.push('---');
    lines.push('');

    // Opening paragraph
    lines.push(story.opening_paragraph);
    lines.push('');

    // Contributions
    if (story.contributions && story.contributions.length > 0) {
      story.contributions.forEach((contrib, index) => {
        if (contrib.is_canon !== false) {
          lines.push(contrib.text);
          if (contrib.creator) {
            lines.push(`— ${contrib.creator.username}`);
          }
          lines.push('');
        }
      });
    }

    // Footer
    lines.push('---');
    lines.push('Written collaboratively on Plume Relais');

    return lines.join('\n');
  },

  /**
   * Share story as text via native share dialog
   */
  async shareStoryAsText(story: StoryData): Promise<void> {
    const text = this.generateStoryText(story);

    try {
      await Share.share({
        message: text,
        title: story.title,
      });
    } catch (error) {
      console.error('Error sharing story:', error);
      throw error;
    }
  },

  /**
   * Share story with link
   */
  async shareStoryWithLink(story: StoryData, deepLink: string): Promise<void> {
    const text = `Check out "${story.title}" - a collaborative story on Plume Relais!\n\n${deepLink}`;

    try {
      await Share.share({
        message: text,
        title: story.title,
      });
    } catch (error) {
      console.error('Error sharing story link:', error);
      throw error;
    }
  },

  /**
   * Copy story text to clipboard (web)
   */
  async copyToClipboard(story: StoryData): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      const text = this.generateStoryText(story);
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (error) {
        console.error('Error copying to clipboard:', error);
        throw error;
      }
    }

    // Fallback for unsupported browsers
    throw new Error('Clipboard API not supported');
  },

  /**
   * Generate downloadable file (web)
   */
  downloadStoryAsText(story: StoryData): void {
    const text = this.generateStoryText(story);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${story.title.toLowerCase().replace(/\s+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
