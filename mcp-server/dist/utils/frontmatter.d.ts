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
    [key: string]: any;
}
export interface ParsedMarkdown {
    frontmatter: Frontmatter;
    content: string;
    excerpt?: string;
}
/**
 * Parse frontmatter from markdown content
 */
export declare function parseFrontmatter(markdownContent: string): ParsedMarkdown;
/**
 * Extract title from frontmatter or first H1 heading in content
 */
export declare function extractTitle(parsed: ParsedMarkdown, fallbackFilename?: string): string;
/**
 * Normalize tags to array of strings
 */
export declare function normalizeTags(tags: any): string[];
/**
 * Normalize date to ISO string
 */
export declare function normalizeDate(date: any, fallback?: Date): string;
/**
 * Validate and normalize frontmatter
 */
export declare function normalizeFrontmatter(frontmatter: Frontmatter, lastModified: Date): Required<Pick<Frontmatter, 'title' | 'description' | 'category' | 'tags' | 'date'>>;
/**
 * Create a text snippet from content (for search results)
 */
export declare function createSnippet(content: string, maxLength?: number): string;
//# sourceMappingURL=frontmatter.d.ts.map