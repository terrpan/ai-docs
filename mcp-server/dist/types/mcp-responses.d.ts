import type { Article } from './article';
/**
 * Standard response format for MCP tools
 */
export interface ToolResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}
/**
 * Search result with matched content
 */
export interface SearchResult {
    /** Article slug */
    slug: string;
    /** Article title */
    title: string;
    /** Excerpt showing matched content */
    snippet: string;
    /** Relevance score (0-1) */
    relevance: number;
    /** Where the match occurred - includes RAG semantic match types */
    matchType: 'title' | 'description' | 'content' | 'tag' | 'semantic' | 'metadata';
    /** Article category */
    category: string;
    /** Article tags */
    tags: string[];
}
/**
 * List articles response
 */
export interface ListArticlesResponse {
    articles: Omit<Article, 'content'>[];
    total: number;
    hasMore: boolean;
}
/**
 * Search articles response
 */
export interface SearchArticlesResponse {
    results: SearchResult[];
    query: string;
    totalResults: number;
}
/**
 * Get categories response
 */
export interface GetCategoriesResponse {
    categories: Array<{
        name: string;
        slug: string;
        articleCount: number;
        description?: string;
    }>;
}
/**
 * Get tags response
 */
export interface GetTagsResponse {
    tags: Array<{
        name: string;
        slug: string;
        count: number;
    }>;
}
//# sourceMappingURL=mcp-responses.d.ts.map