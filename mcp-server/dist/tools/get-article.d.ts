import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse } from '../types/mcp-responses.js';
import { Article } from '../types/article.js';
/**
 * MCP Tool: get_article
 * Fetch a single article by slug or title
 */
export interface GetArticleParams {
    identifier: string;
}
export declare function getArticle(params: GetArticleParams, searchIndex: RAGSearchIndex): Promise<ToolResponse<Article>>;
//# sourceMappingURL=get-article.d.ts.map