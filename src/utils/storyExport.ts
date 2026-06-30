import { Share } from 'react-native';

interface ContributionData {
  text: string;
  creator?: { username: string };
  is_canon?: boolean;
}

interface StoryData {
  id?: string;
  title: string;
  opening_paragraph: string;
  creator?: { username: string };
  created_at?: string;
  contributions?: ContributionData[];
}

type ExportFormat = 'text' | 'markdown' | 'html';

export const storyExportService = {
  /**
   * Generate formatted text of the complete story
   */
  generateStoryText(story: StoryData): string {
    const lines: string[] = [];

    // Header
    lines.push(`📖 ${story.title}`);
    lines.push(`by ${story.creator?.username || 'Unknown Author'}`);
    if (story.created_at) {
      lines.push(`Created: ${new Date(story.created_at).toLocaleDateString()}`);
    }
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

  generateMarkdown(story: StoryData): string {
    const lines: string[] = [];

    lines.push(`# ${story.title}`);
    lines.push(`**by ${story.creator?.username || 'Unknown Author'}**`);
    if (story.created_at) {
      lines.push(`_Created: ${new Date(story.created_at).toLocaleDateString()}_`);
    }
    lines.push('');

    lines.push(story.opening_paragraph);
    lines.push('');

    if (story.contributions && story.contributions.length > 0) {
      story.contributions.forEach((contrib) => {
        if (contrib.is_canon !== false) {
          lines.push(contrib.text);
          if (contrib.creator) {
            lines.push(`> — ${contrib.creator.username}`);
          }
          lines.push('');
        }
      });
    }

    lines.push('---');
    lines.push('_Written collaboratively on Plume Relais_');

    return lines.join('\n');
  },

  generateHtml(story: StoryData): string {
    const escape = (str: string) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const paragraphs = [
      story.opening_paragraph,
      ...(story.contributions?.filter(c => c.is_canon !== false).map(c => c.text) || [])
    ];

    const paragraphsHtml = paragraphs
      .map(p => `<p>${escape(p)}</p>`)
      .join('\n');

    const contributorsHtml = story.contributions
      ?.filter(c => c.is_canon !== false && c.creator)
      .map(c => `<li>${escape(c.creator?.username || '')}</li>`)
      .join('\n');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${escape(story.title)}</title>
  <style>
    body { font-family: Georgia, serif; line-height: 1.8; max-width: 800px; margin: 0 auto; padding: 20px; }
    h1 { font-size: 2em; margin-bottom: 10px; }
    .meta { color: #666; margin-bottom: 30px; }
    p { margin-bottom: 20px; text-align: justify; }
    .contributors { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; }
    .contributors h2 { font-size: 1.2em; }
  </style>
</head>
<body>
  <h1>${escape(story.title)}</h1>
  <div class="meta">
    <p>by <strong>${escape(story.creator?.username || 'Unknown Author')}</strong></p>
    ${story.created_at ? `<p>Created: ${new Date(story.created_at).toLocaleDateString()}</p>` : ''}
  </div>

  <div class="content">
    ${paragraphsHtml}
  </div>

  ${contributorsHtml ? `<div class="contributors">
    <h2>Contributors</h2>
    <ul>${contributorsHtml}</ul>
  </div>` : ''}

  <p style="margin-top: 40px; text-align: center; color: #999; font-size: 0.9em;">
    Written collaboratively on Plume Relais
  </p>
</body>
</html>`;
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

  downloadStoryAsMarkdown(story: StoryData): void {
    const markdown = this.generateMarkdown(story);
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${story.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  downloadStoryAsHtml(story: StoryData): void {
    const html = this.generateHtml(story);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${story.title.toLowerCase().replace(/\s+/g, '-')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
