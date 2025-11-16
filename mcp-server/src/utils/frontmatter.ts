import matter from 'gray-matter';

/**
 * Utility for parsing YAML frontmatter from markdown files
 */

export interface Frontmatter {
  title?: string;
  description?: string;
  category?: string;
  tags?: string[];
  date?: string;
  sidebar_position?: number;
  [key: string]: any; // Allow additional custom fields
}

export interface ParsedMarkdown {
  frontmatter: Frontmatter;
  content: string;      // Markdown content without frontmatter
  excerpt?: string;     // Optional excerpt
}

/**
 * Parse frontmatter from markdown content
 */
export function parseFrontmatter(markdownContent: string): ParsedMarkdown {
  try {
    const result = matter(markdownContent);

    return {
      frontmatter: result.data as Frontmatter,
      content: result.content,
      excerpt: result.excerpt,
    };
  } catch (error) {
    throw new Error(`Failed to parse frontmatter: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Extract title from frontmatter or first H1 heading in content
 */
export function extractTitle(parsed: ParsedMarkdown, fallbackFilename?: string): string {
  // Try frontmatter title first
  if (parsed.frontmatter.title) {
    return parsed.frontmatter.title;
  }

  // Try to find first H1 in content
  const h1Match = parsed.content.match(/^#\s+(.+)$/m);
  if (h1Match && h1Match[1]) {
    return h1Match[1].trim();
  }

  // Fallback to filename (without extension)
  if (fallbackFilename) {
    return fallbackFilename
      .replace(/\.mdx?$/, '')
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  return 'Untitled';
}

/**
 * Normalize tags to array of strings
 */
export function normalizeTags(tags: any): string[] {
  if (!tags) return [];

  if (Array.isArray(tags)) {
    return tags
      .filter(tag => typeof tag === 'string')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  }

  if (typeof tags === 'string') {
    return tags
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  }

  return [];
}

/**
 * Normalize date to ISO string
 */
export function normalizeDate(date: any, fallback: Date = new Date()): string {
  if (!date) return fallback.toISOString();

  if (date instanceof Date) {
    return date.toISOString();
  }

  if (typeof date === 'string') {
    const parsed = new Date(date);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  return fallback.toISOString();
}

/**
 * Validate and normalize frontmatter
 */
export function normalizeFrontmatter(frontmatter: Frontmatter, lastModified: Date): Required<Pick<Frontmatter, 'title' | 'description' | 'category' | 'tags' | 'date'>> {
  return {
    title: frontmatter.title || 'Untitled',
    description: frontmatter.description || '',
    category: frontmatter.category || 'Uncategorized',
    tags: normalizeTags(frontmatter.tags),
    date: normalizeDate(frontmatter.date, lastModified),
  };
}

/**
 * Create a text snippet from content (for search results)
 */
export function createSnippet(content: string, maxLength: number = 200): string {
  // Remove markdown syntax for cleaner snippets
  let text = content
    .replace(/^#+\s+/gm, '') // Remove headings
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convert links to text
    .replace(/[*_`]/g, '') // Remove emphasis markers
    .replace(/\n+/g, ' ') // Replace newlines with spaces
    .trim();

  if (text.length <= maxLength) {
    return text;
  }

  // Truncate and add ellipsis
  return text.substring(0, maxLength).trim() + '...';
}
