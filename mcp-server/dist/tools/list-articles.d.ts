import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, ListArticlesResponse } from '../types/mcp-responses.js';
/**
 * MCP Tool: list_articles
 * List all articles with optional filtering
 */
export interface ListArticlesParams {
    category?: string;
    tag?: string;
    limit?: number;
    offset?: number;
}
export declare function listArticles(params: ListArticlesParams, searchIndex: RAGSearchIndex): Promise<ToolResponse<ListArticlesResponse>>;
//# sourceMappingURL=list-articles.d.ts.map