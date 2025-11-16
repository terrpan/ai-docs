import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, GetCategoriesResponse } from '../types/mcp-responses.js';
/**
 * MCP Tool: get_categories
 * Get all categories with article counts
 */
export interface GetCategoriesParams {
}
export declare function getCategories(_params: GetCategoriesParams, searchIndex: RAGSearchIndex): Promise<ToolResponse<GetCategoriesResponse>>;
//# sourceMappingURL=get-categories.d.ts.map