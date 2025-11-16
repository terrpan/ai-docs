import { RAGSearchIndex } from '../utils/rag-search-index.js';
import { ToolResponse, SearchArticlesResponse } from '../types/mcp-responses.js';

/**
 * MCP Tool: search_articles
 * Search across all articles using RAG semantic search
 */

export interface SearchArticlesParams {
  query: string;          // Search query
  maxResults?: number;    // Max results (default: 10)
  categories?: string[];  // Limit to specific categories
}

export async function searchArticles(
  params: SearchArticlesParams,
  searchIndex: RAGSearchIndex
): Promise<ToolResponse<SearchArticlesResponse>> {
  try {
    const { query, maxResults = 10, categories } = params;

    // Validate query
    if (!query || query.trim().length === 0) {
      return {
        success: false,
        error: 'Parameter "query" is required and cannot be empty',
      };
    }

    if (query.trim().length < 2) {
      return {
        success: false,
        error: 'Search query must be at least 2 characters long',
      };
    }

    // Validate maxResults
    if (maxResults < 1 || maxResults > 50) {
      return {
        success: false,
        error: 'Parameter "maxResults" must be between 1 and 50',
      };
    }

    // Perform semantic search
    const searchResults = await searchIndex.search(query, maxResults, categories);

    // Convert to response format
    const results = searchResults.map(result => ({
      slug: result.article.slug,
      title: result.article.title,
      snippet: result.snippet,
      relevance: Math.min(1, result.relevance / 10), // Normalize to 0-1 range
      matchType: result.matchType,
      category: result.article.category,
      tags: result.article.tags,
    }));

    return {
      success: true,
      data: {
        results,
        query,
        totalResults: results.length,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to search articles: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
