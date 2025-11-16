import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse } from '../types/mcp-responses.js';
import { Article } from '../types/article.js';

/**
 * MCP Tool: get_article
 * Fetch a single article by slug or title
 */

export interface GetArticleParams {
  identifier: string; // Article slug or title
}

export async function getArticle(
  params: GetArticleParams,
  searchIndex: RAGSearchIndex
): Promise<ToolResponse<Article>> {
  try {
    const { identifier } = params;

    if (!identifier || identifier.trim().length === 0) {
      return {
        success: false,
        error: 'Parameter "identifier" is required and cannot be empty',
      };
    }

    // Find article by slug or title
    const article = await searchIndex.findArticle(identifier);

    if (!article) {
      return {
        success: false,
        error: `Article not found: ${identifier}`,
      };
    }

    return {
      success: true,
      data: article,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to fetch article: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
