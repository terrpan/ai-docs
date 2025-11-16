import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, GetTagsResponse } from '../types/mcp-responses.js';

/**
 * MCP Tool: get_tags
 * Get all tags with counts
 */

export interface GetTagsParams {
  minCount?: number;    // Minimum article count (default: 1)
}

export async function getTags(
  params: GetTagsParams,
  searchIndex: RAGSearchIndex
): Promise<ToolResponse<GetTagsResponse>> {
  try {
    const { minCount = 1 } = params;

    // Validate minCount
    if (minCount < 1) {
      return {
        success: false,
        error: 'Parameter "minCount" must be 1 or greater',
      };
    }

    const tags = await searchIndex.getTags(minCount);

    return {
      success: true,
      data: {
        tags,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to get tags: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
