import { Article, Category, Tag } from '../types/article.js';
/**
 * RAG-enabled search index using ChromaDB for semantic search
 */
export interface SearchResult {
    article: Article;
    relevance: number;
    matchType: 'semantic' | 'metadata';
    snippet: string;
}
export declare class RAGSearchIndex {
    private articles;
    private chromaClient;
    private docsRoot;
    constructor(docsRoot: string);
    /**
     * Initialize for query-only mode (no file reading or indexing)
     * Use this in MCP server - documents must be indexed separately
     */
    initializeQueryOnly(): Promise<void>;
    /**
     * Initialize the index by loading all markdown files and indexing to ChromaDB
     * Use this in the separate indexer script
     */
    initialize(): Promise<void>;
    /**
     * Index a single file
     */
    private indexFile;
    /**
     * Get article by slug (from local cache)
     */
    getArticle(slug: string): Article | undefined;
    /**
     * Find article by title or slug
     */
    findArticle(identifier: string): Promise<Article | undefined>;
    /**
     * List all articles with optional filtering
     * In query-only mode, fetches from ChromaDB instead of in-memory cache
     */
    listArticles(options?: {
        category?: string;
        tag?: string;
        limit?: number;
        offset?: number;
    }): Promise<{
        articles: Article[];
        total: number;
        hasMore: boolean;
    }>;
    /**
     * Semantic search using ChromaDB
     */
    search(query: string, maxResults?: number, categories?: string[]): Promise<SearchResult[]>;
    /**
     * Create snippet from text
     */
    private createSnippet;
    /**
     * Get all categories with article counts
     */
    getCategories(): Promise<Category[]>;
    /**
     * Get all tags with counts
     */
    getTags(minCount?: number): Promise<Tag[]>;
    /**
     * Get total article count
     */
    getArticleCount(): number;
    /**
     * Refresh the index by reloading all files
     */
    refresh(): Promise<void>;
}
//# sourceMappingURL=rag-search-index.d.ts.map