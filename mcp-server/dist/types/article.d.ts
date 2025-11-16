/**
 * Article entity representing a wiki page
 */
export interface Article {
    /** URL-friendly identifier */
    slug: string;
    /** Display title */
    title: string;
    /** Raw markdown content */
    content: string;
    /** Brief summary */
    description?: string;
    /** Primary category */
    category: string;
    /** Keywords for classification */
    tags: string[];
    /** Creation or publication date */
    date: string;
    /** Last modification date */
    lastModified: string;
    /** Relative path in docs/ directory */
    path: string;
}
/**
 * Category for organizing articles
 */
export interface Category {
    /** Category name */
    name: string;
    /** URL-safe version */
    slug: string;
    /** Optional description */
    description?: string;
    /** Number of articles */
    articleCount: number;
}
/**
 * Tag for article classification
 */
export interface Tag {
    /** Tag name */
    name: string;
    /** URL-safe version */
    slug: string;
    /** Number of articles with this tag */
    count: number;
}
/**
 * Frontmatter metadata from markdown files
 */
export interface ArticleFrontmatter {
    title?: string;
    description?: string;
    category?: string;
    tags?: string[];
    date?: string;
    [key: string]: unknown;
}
//# sourceMappingURL=article.d.ts.map