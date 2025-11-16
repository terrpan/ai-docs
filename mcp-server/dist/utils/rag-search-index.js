import { readAllMarkdownFiles } from './file-reader.js';
import { parseFrontmatter, extractTitle, normalizeFrontmatter } from './frontmatter.js';
import { slugFromPath, categoryNameFromPath } from './slug-generator.js';
import { ChromaDBClient } from './chromadb-client.js';
export class RAGSearchIndex {
    articles = new Map();
    chromaClient;
    docsRoot;
    constructor(docsRoot) {
        this.docsRoot = docsRoot;
        const chromaHost = process.env.CHROMADB_HOST || 'localhost';
        const chromaPort = parseInt(process.env.CHROMADB_PORT || '8000');
        this.chromaClient = new ChromaDBClient(chromaHost, chromaPort);
    }
    /**
     * Initialize for query-only mode (no file reading or indexing)
     * Use this in MCP server - documents must be indexed separately
     */
    async initializeQueryOnly() {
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
    async initialize() {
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
    async indexFile(file) {
        try {
            const parsed = parseFrontmatter(file.content);
            const slug = slugFromPath(file.path);
            const title = extractTitle(parsed, file.path);
            const normalized = normalizeFrontmatter(parsed.frontmatter, file.lastModified);
            const category = normalized.category || categoryNameFromPath(file.path);
            const article = {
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
        }
        catch (error) {
            console.error(`Failed to index file ${file.path}:`, error);
        }
    }
    /**
     * Get article by slug (from local cache)
     */
    getArticle(slug) {
        return this.articles.get(slug);
    }
    /**
     * Find article by title or slug
     */
    async findArticle(identifier) {
        // Try direct slug lookup from in-memory cache first
        const bySlug = this.articles.get(identifier);
        if (bySlug)
            return bySlug;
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
        // Query-only mode: search ChromaDB
        if (this.articles.size === 0) {
            try {
                const { articles } = await this.listArticles({ limit: 100 });
                // Try to find by slug or title
                for (const article of articles) {
                    if (article.slug === identifier || article.slug.toLowerCase() === lowerIdentifier) {
                        return article;
                    }
                    if (article.title.toLowerCase() === lowerIdentifier) {
                        return article;
                    }
                }
            }
            catch (error) {
                console.error('Failed to find article in ChromaDB:', error);
            }
        }
        return undefined;
    }
    /**
     * List all articles with optional filtering
     * In query-only mode, fetches from ChromaDB instead of in-memory cache
     */
    async listArticles(options = {}) {
        const limit = options.limit || 50;
        const offset = options.offset || 0;
        // If in-memory cache is available (full indexing mode), use it
        if (this.articles.size > 0) {
            let filtered = Array.from(this.articles.values());
            // Filter by category
            if (options.category) {
                const categoryLower = options.category.toLowerCase();
                filtered = filtered.filter(a => a.category.toLowerCase().includes(categoryLower));
            }
            // Filter by tag
            if (options.tag) {
                const tagLower = options.tag.toLowerCase();
                filtered = filtered.filter(a => a.tags.some(tag => tag.toLowerCase().includes(tagLower)));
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
            const chromaResults = await this.chromaClient.getAllDocuments(100, 0); // Get all for filtering
            // Convert ChromaDB results to Articles
            let articles = chromaResults.map(result => {
                const dateStr = String(result.metadata.date || new Date().toISOString());
                return {
                    slug: result.id,
                    title: String(result.metadata.title || result.id),
                    content: result.document,
                    description: String(result.metadata.description || ''),
                    category: String(result.metadata.category || 'Uncategorized'),
                    tags: String(result.metadata.tags || '').split(',').filter(t => t.trim()),
                    date: dateStr,
                    lastModified: dateStr,
                    path: result.id,
                };
            });
            // Filter by category
            if (options.category) {
                const categoryLower = options.category.toLowerCase();
                articles = articles.filter(a => a.category.toLowerCase().includes(categoryLower));
            }
            // Filter by tag
            if (options.tag) {
                const tagLower = options.tag.toLowerCase();
                articles = articles.filter(a => a.tags.some(tag => tag.toLowerCase().includes(tagLower)));
            }
            const total = articles.length;
            // Sort by date (newest first)
            articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            // Paginate
            const paginated = articles.slice(offset, offset + limit);
            const hasMore = offset + limit < total;
            return { articles: paginated, total, hasMore };
        }
        catch (error) {
            console.error('Failed to list articles from ChromaDB:', error);
            return { articles: [], total: 0, hasMore: false };
        }
    }
    /**
     * Semantic search using ChromaDB
     */
    async search(query, maxResults = 10, categories) {
        try {
            // Build filter for categories if specified
            let filter;
            if (categories && categories.length > 0) {
                filter = {
                    category: { $in: categories }
                };
            }
            // Perform semantic search
            const chromaResults = await this.chromaClient.search(query, maxResults, filter);
            console.error(`[search] Got ${chromaResults.length} results from ChromaDB for query: "${query}"`);
            // Transform to search results
            const results = [];
            for (const chromaResult of chromaResults) {
                // Try to get from cache first
                let article = this.articles.get(chromaResult.id);
                // If not in cache (query-only mode), construct from metadata
                if (!article) {
                    const dateStr = String(chromaResult.metadata.date || new Date().toISOString());
                    article = {
                        slug: chromaResult.id,
                        title: String(chromaResult.metadata.title || chromaResult.id),
                        content: chromaResult.document,
                        description: String(chromaResult.metadata.description || ''),
                        category: String(chromaResult.metadata.category || 'Uncategorized'),
                        tags: String(chromaResult.metadata.tags || '').split(',').filter(t => t.trim()),
                        date: dateStr,
                        lastModified: dateStr,
                        path: chromaResult.id,
                    };
                }
                // Calculate relevance score (1 - cosine distance, higher is better)
                const relevance = 1 - chromaResult.distance;
                // Create snippet from document
                const snippet = this.createSnippet(chromaResult.document, 200);
                results.push({
                    article,
                    relevance,
                    matchType: 'semantic',
                    snippet,
                });
            }
            return results;
        }
        catch (error) {
            console.error('Semantic search error:', error);
            // Fallback to empty results on error
            return [];
        }
    }
    /**
     * Create snippet from text
     */
    createSnippet(text, maxLength) {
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
    async getCategories() {
        const categories = new Map();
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
            categories.get(slug).articleCount++;
        }
        return Array.from(categories.values()).sort((a, b) => a.name.localeCompare(b.name));
    }
    /**
     * Get all tags with counts
     */
    async getTags(minCount = 1) {
        const tags = new Map();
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
                tags.get(tag).count++;
            }
        }
        return Array.from(tags.values())
            .filter(tag => tag.count >= minCount)
            .sort((a, b) => b.count - a.count);
    }
    /**
     * Get total article count
     */
    getArticleCount() {
        return this.articles.size;
    }
    /**
     * Refresh the index by reloading all files
     */
    async refresh() {
        this.articles.clear();
        await this.chromaClient.clearCollection();
        await this.initialize();
    }
}
//# sourceMappingURL=rag-search-index.js.map