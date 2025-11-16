import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, GetTagsResponse } from '../types/mcp-responses.js';
/**
 * MCP Tool: get_tags
 * Get all tags with counts
 */
export interface GetTagsParams {
    minCount?: number;
}
export declare function getTags(params: GetTagsParams, searchIndex: RAGSearchIndex): Promise<ToolResponse<GetTagsResponse>>;
//# sourceMappingURL=get-tags.d.ts.map