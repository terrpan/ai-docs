import { Article, Category, Tag } from '../types/article.js';
/**
 * In-memory search index for fast article lookups
 */
export interface SearchResult {
    article: Article;
    relevance: number;
    matchType: 'title' | 'description' | 'content' | 'tag';
    snippet: string;
}
export declare class SearchIndex {
    private articles;
    private titleIndex;
    private tagIndex;
    private categoryIndex;
    private docsRoot;
    constructor(docsRoot: string);
    /**
     * Initialize the index by loading all markdown files
     */
    initialize(): Promise<void>;
    /**
     * Index a single file
     */
    private indexFile;
    /**
     * Get article by slug
     */
    getArticle(slug: string): Article | undefined;
    /**
     * Find article by title or slug
     */
    findArticle(identifier: string): Article | undefined;
    /**
     * List all articles with optional filtering
     */
    listArticles(options?: {
        category?: string;
        tag?: string;
        limit?: number;
        offset?: number;
    }): {
        articles: Article[];
        total: number;
        hasMore: boolean;
    };
    /**
     * Search articles by query
     */
    search(query: string, maxResults?: number, categories?: string[]): SearchResult[];
    /**
     * Get all categories with article counts
     */
    getCategories(): Category[];
    /**
     * Get all tags with counts
     */
    getTags(minCount?: number): Tag[];
    /**
     * Get total article count
     */
    getArticleCount(): number;
    /**
     * Clear the index
     */
    clear(): void;
    /**
     * Refresh the index by reloading all files
     */
    refresh(): Promise<void>;
}
//# sourceMappingURL=search-index.d.ts.map