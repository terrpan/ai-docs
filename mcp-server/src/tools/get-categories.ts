import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, GetCategoriesResponse } from '../types/mcp-responses.js';

/**
 * MCP Tool: get_categories
 * Get all categories with article counts
 */

export interface GetCategoriesParams {
  // No parameters required
}

export async function getCategories(
  _params: GetCategoriesParams,
  searchIndex: RAGSearchIndex
): Promise<ToolResponse<GetCategoriesResponse>> {
  try {
    const categories = await searchIndex.getCategories();

    return {
      success: true,
      data: {
        categories,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to get categories: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
