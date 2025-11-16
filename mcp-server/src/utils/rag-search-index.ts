import { Article, Category, Tag } from '../types/article.js';
import { readAllMarkdownFiles, FileInfo } from './file-reader.js';
import { parseFrontmatter, extractTitle, normalizeFrontmatter } from './frontmatter.js';
import { slugFromPath, categoryNameFromPath } from './slug-generator.js';
import { ChromaDBClient } from './chromadb-client.js';

/**
 * RAG-enabled search index using ChromaDB for semantic search
 */

export interface SearchResult {
  article: Article;
  relevance: number;
  matchType: 'semantic' | 'metadata';
  snippet: string;
}

export class RAGSearchIndex {
  private articles: Map<string, Article> = new Map();
  private chromaClient: ChromaDBClient;
  private docsRoot: string;

  constructor(docsRoot: string) {
    this.docsRoot = docsRoot;

    const chromaHost = process.env.CHROMADB_HOST || 'localhost';
    const chromaPort = parseInt(process.env.CHROMADB_PORT || '8000');

    this.chromaClient = new ChromaDBClient(chromaHost, chromaPort);
  }

  /**
   * Initialize for query-only mode (no file reading or indexing)
   * Use this in MCP server - documents must be indexed separately
   */
  async initializeQueryOnly(): Promise<void> {
    console.error('Initializing ChromaDB connection (query-only mode)...');

    // Just initialize ChromaDB collection connection
    await this.chromaClient.initializeCollection();

    const stats = await this.chromaClient.getStats();
    console.error(`Connected to ChromaDB: ${stats.count} documents available`);
  }

  /**
   * Initialize the index by loading all markdown files and indexing to ChromaDB
   * Use this in the separate indexer script
   */
  async initialize(): Promise<void> {
    console.error('Initializing RAG search index...');

    // Initialize ChromaDB collection
    await this.chromaClient.initializeCollection();

    // Load and index all markdown files
    const files = await readAllMarkdownFiles(this.docsRoot);

    console.error(`Found ${files.length} markdown files to index`);

    for (const file of files) {
      await this.indexFile(file);
    }

    const stats = await this.chromaClient.getStats();
    console.error(`Indexed ${stats.count} documents in ChromaDB`);
  }

  /**
   * Index a single file
   */
  private async indexFile(file: FileInfo): Promise<void> {
    try {
      const parsed = parseFrontmatter(file.content);
      const slug = slugFromPath(file.path);
      const title = extractTitle(parsed, file.path);
      const normalized = normalizeFrontmatter(parsed.frontmatter, file.lastModified);
      const category = normalized.category || categoryNameFromPath(file.path);

      const article: Article = {
        slug,
        title,
        content: parsed.content,
        description: normalized.description,
        category,
        tags: normalized.tags,
        date: normalized.date,
        lastModified: file.lastModified.toISOString(),
        path: file.path,
      };

      // Store in local cache
      this.articles.set(slug, article);

      // Create searchable text (title + description + content)
      const searchableText = `${title}\n\n${normalized.description}\n\n${parsed.content}`;

      // Index to ChromaDB with metadata (ChromaDB only supports string/number/boolean, no nested objects)
      await this.chromaClient.upsertDocument(slug, searchableText, {
        slug,
        title,
        description: normalized.description,
        category,
        tags: normalized.tags.join(','), // Convert array to comma-separated string
        date: String(normalized.date), // Ensure date is a string
        path: file.path,
      });

    } catch (error) {
      console.error(`Failed to index file ${file.path}:`, error);
    }
  }

  /**
   * Get article by slug (from local cache)
   */
  getArticle(slug: string): Article | undefined {
    return this.articles.get(slug);
  }

  /**
   * Find article by title or slug
   */
  async findArticle(identifier: string): Promise<Article | undefined> {
    // Try direct slug lookup from in-memory cache first
    const bySlug = this.articles.get(identifier);
    if (bySlug) return bySlug;

    // Try case-insensitive match in cache
    const lowerIdentifier = identifier.toLowerCase();
    for (const article of this.articles.values()) {
      if (article.title.toLowerCase() === lowerIdentifier) {
        return article;
      }
      if (article.slug.toLowerCase() === lowerIdentifier) {
        return article;
      }
    }

    // Query-only mode: search ChromaDB for chunks matching this article_id
    if (this.articles.size === 0) {
      try {
        // First, try to find using listArticles (which groups chunks by article)
        const { articles } = await this.listArticles({ limit: 1000 });

        // Try to find by slug or title
        for (const article of articles) {
          if (article.slug === identifier || article.slug.toLowerCase() === lowerIdentifier) {
            // Found the article, now get all its chunks to reconstruct full content
            const allChunks = await this.chromaClient.getAllDocuments(1000, 0);
            const articleChunks = allChunks
              .filter(chunk => {
                const chunkArticleId = chunk.article_id || chunk.metadata.article_id || chunk.id.split('::')[0];
                return chunkArticleId === article.slug;
              })
              .sort((a, b) => {
                const aIdx = a.chunk_index ?? a.metadata.chunk_index ?? 0;
                const bIdx = b.chunk_index ?? b.metadata.chunk_index ?? 0;
                return (aIdx as number) - (bIdx as number);
              });

            // Reconstruct full content from chunks
            if (articleChunks.length > 0) {
              article.content = articleChunks.map(c => c.document).join('\n');
            }

            return article;
          }
          if (article.title.toLowerCase() === lowerIdentifier) {
            // Reconstruct full content
            const allChunks = await this.chromaClient.getAllDocuments(1000, 0);
            const articleChunks = allChunks
              .filter(chunk => {
                const chunkArticleId = chunk.article_id || chunk.metadata.article_id || chunk.id.split('::')[0];
                return chunkArticleId === article.slug;
              })
              .sort((a, b) => {
                const aIdx = a.chunk_index ?? a.metadata.chunk_index ?? 0;
                const bIdx = b.chunk_index ?? b.metadata.chunk_index ?? 0;
                return (aIdx as number) - (bIdx as number);
              });

            if (articleChunks.length > 0) {
              article.content = articleChunks.map(c => c.document).join('\n');
            }

            return article;
          }
        }
      } catch (error) {
        console.error('Failed to find article in ChromaDB:', error);
      }
    }

    return undefined;
  }

  /**
   * List all articles with optional filtering
   * In query-only mode, fetches from ChromaDB instead of in-memory cache
   */
  async listArticles(options: {
    category?: string;
    tag?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ articles: Article[]; total: number; hasMore: boolean }> {
    const limit = options.limit || 50;
    const offset = options.offset || 0;

    // If in-memory cache is available (full indexing mode), use it
    if (this.articles.size > 0) {
      let filtered: Article[] = Array.from(this.articles.values());

      // Filter by category
      if (options.category) {
        const categoryLower = options.category.toLowerCase();
        filtered = filtered.filter(a =>
          a.category.toLowerCase().includes(categoryLower)
        );
      }

      // Filter by tag
      if (options.tag) {
        const tagLower = options.tag.toLowerCase();
        filtered = filtered.filter(a =>
          a.tags.some(tag => tag.toLowerCase().includes(tagLower))
        );
      }

      const total = filtered.length;

      // Sort by date (newest first)
      filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Paginate
      const paginated = filtered.slice(offset, offset + limit);
      const hasMore = offset + limit < total;

      return { articles: paginated, total, hasMore };
    }

    // Query-only mode: fetch from ChromaDB
    try {
      const chromaResults = await this.chromaClient.getAllDocuments(1000, 0); // Get all chunks

      // Group chunks by article_id to reconstruct articles
      const articleMap = new Map<string, Article>();

      for (const result of chromaResults) {
        const articleId = result.article_id || result.metadata.article_id || result.id.split('::')[0];

        // Only create article entry once (from first chunk)
        if (!articleMap.has(articleId)) {
          const dateStr = String(result.metadata.date || new Date().toISOString());
          articleMap.set(articleId, {
            slug: articleId,
            title: String(result.metadata.title || articleId),
            content: result.document, // Use first chunk's content as preview
            description: String(result.metadata.description || ''),
            category: String(result.metadata.category || 'Uncategorized'),
            tags: String(result.metadata.tags || '').split(',').filter(t => t.trim()),
            date: dateStr,
            lastModified: dateStr,
            path: String(result.metadata.path || articleId),
          });
        }
      }

      let articles: Article[] = Array.from(articleMap.values());

      // Filter by category
      if (options.category) {
        const categoryLower = options.category.toLowerCase();
        articles = articles.filter(a =>
          a.category.toLowerCase().includes(categoryLower)
        );
      }

      // Filter by tag
      if (options.tag) {
        const tagLower = options.tag.toLowerCase();
        articles = articles.filter(a =>
          a.tags.some(tag => tag.toLowerCase().includes(tagLower))
        );
      }

      const total = articles.length;

      // Sort by date (newest first)
      articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Paginate
      const paginated = articles.slice(offset, offset + limit);
      const hasMore = offset + limit < total;

      return { articles: paginated, total, hasMore };
    } catch (error) {
      console.error('Failed to list articles from ChromaDB:', error);
      return { articles: [], total: 0, hasMore: false };
    }
  }

  /**
   * Semantic search using ChromaDB (chunk-level embeddings)
   * Groups chunk results by article and returns the best match per article
   */
  async search(
    query: string,
    maxResults: number = 10,
    categories?: string[]
  ): Promise<SearchResult[]> {
    try {
      // Build filter for categories if specified
      let filter: Record<string, any> | undefined;
      if (categories && categories.length > 0) {
        filter = {
          category: { $in: categories }
        };
      }

      // Request more chunks than needed (we'll deduplicate by article later)
      const chunkSearchLimit = maxResults * 3;

      // Perform semantic search (returns chunks)
      const chromaResults = await this.chromaClient.search(query, chunkSearchLimit, filter);
      console.error(`[search] Got ${chromaResults.length} chunk results from ChromaDB for query: "${query}"`);

      // Group chunks by article_id and keep the best match per article
      const articleBestMatches = new Map<string, {
        chromaResult: typeof chromaResults[0];
        relevance: number;
      }>();

      for (const chromaResult of chromaResults) {
        // Extract article_id (stored in metadata by the indexer)
        const articleId = chromaResult.article_id || chromaResult.metadata.article_id || chromaResult.id.split('::')[0];

        // Calculate relevance score (1 - cosine distance, higher is better)
        const relevance = 1 - chromaResult.distance;

        // Keep only the best-matching chunk per article
        const existing = articleBestMatches.get(articleId);
        if (!existing || relevance > existing.relevance) {
          articleBestMatches.set(articleId, { chromaResult, relevance });
        }
      }

      console.error(`[search] Grouped into ${articleBestMatches.size} unique articles`);

      // Transform to search results
      const results: SearchResult[] = [];

      for (const [articleId, { chromaResult, relevance }] of articleBestMatches.entries()) {
        // Try to get from cache first
        let article = this.articles.get(articleId);

        // If not in cache (query-only mode), construct from chunk metadata
        if (!article) {
          const dateStr = String(chromaResult.metadata.date || new Date().toISOString());
          article = {
            slug: articleId,
            title: String(chromaResult.metadata.title || articleId),
            content: chromaResult.document, // This is the chunk text
            description: String(chromaResult.metadata.description || ''),
            category: String(chromaResult.metadata.category || 'Uncategorized'),
            tags: String(chromaResult.metadata.tags || '').split(',').filter(t => t.trim()),
            date: dateStr,
            lastModified: dateStr,
            path: String(chromaResult.metadata.path || articleId),
          };
        }

        // Create snippet from the matching chunk (not the full document)
        const snippet = this.createSnippet(chromaResult.document, 200);

        results.push({
          article,
          relevance,
          matchType: 'semantic',
          snippet,
        });
      }

      // Sort by relevance (best matches first)
      results.sort((a, b) => b.relevance - a.relevance);

      // Limit to requested number of results
      return results.slice(0, maxResults);

    } catch (error) {
      console.error('Semantic search error:', error);
      // Fallback to empty results on error
      return [];
    }
  }

  /**
   * Create snippet from text
   */
  private createSnippet(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }

    // Try to find a good breaking point
    const snippet = text.substring(0, maxLength);
    const lastSpace = snippet.lastIndexOf(' ');

    if (lastSpace > maxLength * 0.8) {
      return snippet.substring(0, lastSpace) + '...';
    }

    return snippet + '...';
  }

  /**
   * Get all categories with article counts
   */
  async getCategories(): Promise<Category[]> {
    const categories: Map<string, Category> = new Map();

    // Get articles (either from cache or ChromaDB)
    const { articles } = await this.listArticles({ limit: 1000 });

    for (const article of articles) {
      const slug = article.category.toLowerCase().replace(/\s+/g, '-');

      if (!categories.has(slug)) {
        categories.set(slug, {
          name: article.category,
          slug,
          articleCount: 0,
        });
      }

      categories.get(slug)!.articleCount++;
    }

    return Array.from(categories.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Get all tags with counts
   */
  async getTags(minCount: number = 1): Promise<Tag[]> {
    const tags: Map<string, Tag> = new Map();

    // Get articles (either from cache or ChromaDB)
    const { articles } = await this.listArticles({ limit: 1000 });

    for (const article of articles) {
      for (const tag of article.tags) {
        if (!tags.has(tag)) {
          tags.set(tag, {
            name: tag,
            slug: tag,
            count: 0,
          });
        }
        tags.get(tag)!.count++;
      }
    }

    return Array.from(tags.values())
      .filter(tag => tag.count >= minCount)
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Get total article count
   */
  getArticleCount(): number {
    return this.articles.size;
  }

  /**
   * Refresh the index by reloading all files
   */
  async refresh(): Promise<void> {
    this.articles.clear();
    await this.chromaClient.clearCollection();
    await this.initialize();
  }
}
