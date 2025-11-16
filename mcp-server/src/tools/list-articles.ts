import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, ListArticlesResponse } from '../types/mcp-responses.js';

/**
 * MCP Tool: list_articles
 * List all articles with optional filtering
 */

export interface ListArticlesParams {
  category?: string;    // Filter by category
  tag?: string;         // Filter by tag
  limit?: number;       // Max results (default: 50)
  offset?: number;      // Pagination offset (default: 0)
}

export async function listArticles(
  params: ListArticlesParams,
  searchIndex: RAGSearchIndex
): Promise<ToolResponse<ListArticlesResponse>> {
  try {
    const { category, tag, limit = 50, offset = 0 } = params;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return {
        success: false,
        error: 'Parameter "limit" must be between 1 and 100',
      };
    }

    // Validate offset
    if (offset < 0) {
      return {
        success: false,
        error: 'Parameter "offset" must be 0 or greater',
      };
    }

    // Get filtered articles
    const result = await searchIndex.listArticles({
      category,
      tag,
      limit,
      offset,
    });

    // Remove content from response (too large for listing)
    const articlesWithoutContent = result.articles.map(article => {
      const { content, ...rest } = article;
      return rest;
    });

    return {
      success: true,
      data: {
        articles: articlesWithoutContent,
        total: result.total,
        hasMore: result.hasMore,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to list articles: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
