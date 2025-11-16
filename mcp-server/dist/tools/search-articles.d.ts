import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, SearchArticlesResponse } from '../types/mcp-responses.js';
/**
 * MCP Tool: search_articles
 * Search across all articles using RAG semantic search
 */
export interface SearchArticlesParams {
    query: string;
    maxResults?: number;
    categories?: string[];
}
export declare function searchArticles(params: SearchArticlesParams, searchIndex: RAGSearchIndex): Promise<ToolResponse<SearchArticlesResponse>>;
//# sourceMappingURL=search-articles.d.ts.map