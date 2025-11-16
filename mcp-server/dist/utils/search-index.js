import { readAllMarkdownFiles } from './file-reader.js';
import { parseFrontmatter, extractTitle, normalizeFrontmatter, createSnippet } from './frontmatter.js';
import { slugFromPath, categoryNameFromPath, slugsMatch } from './slug-generator.js';
export class SearchIndex {
    articles = new Map();
    titleIndex = new Map(); // lowercase title -> slug
    tagIndex = new Map(); // tag -> Set of slugs
    categoryIndex = new Map(); // category -> Set of slugs
    docsRoot;
    constructor(docsRoot) {
        this.docsRoot = docsRoot;
    }
    /**
     * Initialize the index by loading all markdown files
     */
    async initialize() {
        const files = await readAllMarkdownFiles(this.docsRoot);
        for (const file of files) {
            await this.indexFile(file);
        }
    }
    /**
     * Index a single file
     */
    async indexFile(file) {
        try {
            const parsed = parseFrontmatter(file.content);
            const slug = slugFromPath(file.path);
            // Extract title
            const title = extractTitle(parsed, file.path);
            // Normalize frontmatter with defaults
            const normalized = normalizeFrontmatter(parsed.frontmatter, file.lastModified);
            // If category not in frontmatter, derive from path
            const category = normalized.category || categoryNameFromPath(file.path);
            // Create article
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
            // Store in main index
            this.articles.set(slug, article);
            // Index by title (lowercase for case-insensitive lookup)
            this.titleIndex.set(title.toLowerCase(), slug);
            // Index by tags
            for (const tag of article.tags) {
                if (!this.tagIndex.has(tag)) {
                    this.tagIndex.set(tag, new Set());
                }
                this.tagIndex.get(tag).add(slug);
            }
            // Index by category
            const categorySlug = category.toLowerCase().replace(/\s+/g, '-');
            if (!this.categoryIndex.has(categorySlug)) {
                this.categoryIndex.set(categorySlug, new Set());
            }
            this.categoryIndex.get(categorySlug).add(slug);
        }
        catch (error) {
            console.error(`Failed to index file ${file.path}:`, error);
        }
    }
    /**
     * Get article by slug
     */
    getArticle(slug) {
        return this.articles.get(slug);
    }
    /**
     * Find article by title or slug
     */
    findArticle(identifier) {
        // Try direct slug lookup first
        const bySlug = this.articles.get(identifier);
        if (bySlug)
            return bySlug;
        // Try title lookup (case-insensitive)
        const slugFromTitle = this.titleIndex.get(identifier.toLowerCase());
        if (slugFromTitle) {
            return this.articles.get(slugFromTitle);
        }
        // Try fuzzy matching on slugs
        const normalizedId = identifier.toLowerCase();
        for (const [slug, article] of this.articles.entries()) {
            if (slugsMatch(slug, normalizedId)) {
                return article;
            }
        }
        return undefined;
    }
    /**
     * List all articles with optional filtering
     */
    listArticles(options = {}) {
        let filtered = Array.from(this.articles.values());
        // Filter by category
        if (options.category) {
            const categorySlug = options.category.toLowerCase().replace(/\s+/g, '-');
            const slugs = this.categoryIndex.get(categorySlug);
            if (slugs) {
                filtered = filtered.filter(a => slugs.has(a.slug));
            }
            else {
                filtered = [];
            }
        }
        // Filter by tag
        if (options.tag) {
            const tagSlug = options.tag.toLowerCase();
            const slugs = this.tagIndex.get(tagSlug);
            if (slugs) {
                filtered = filtered.filter(a => slugs.has(a.slug));
            }
            else {
                filtered = [];
            }
        }
        const total = filtered.length;
        const limit = options.limit || 50;
        const offset = options.offset || 0;
        // Sort by date (newest first)
        filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        // Paginate
        const paginated = filtered.slice(offset, offset + limit);
        const hasMore = offset + limit < total;
        return { articles: paginated, total, hasMore };
    }
    /**
     * Search articles by query
     */
    search(query, maxResults = 10, categories) {
        const lowerQuery = query.toLowerCase();
        const queryTerms = lowerQuery.split(/\s+/).filter(t => t.length > 1);
        const results = [];
        for (const article of this.articles.values()) {
            // Filter by categories if specified
            if (categories && categories.length > 0) {
                const categoryMatch = categories.some(cat => article.category.toLowerCase().includes(cat.toLowerCase()));
                if (!categoryMatch)
                    continue;
            }
            // Calculate relevance score
            let relevance = 0;
            let matchType = 'content';
            let matchedText = '';
            // Title match (highest weight)
            const titleLower = article.title.toLowerCase();
            if (titleLower.includes(lowerQuery)) {
                relevance += 10;
                matchType = 'title';
                matchedText = article.title;
            }
            else {
                // Partial term matches in title
                const titleMatches = queryTerms.filter(term => titleLower.includes(term)).length;
                relevance += titleMatches * 5;
                if (titleMatches > 0) {
                    matchType = 'title';
                    matchedText = article.title;
                }
            }
            // Description match
            if (article.description) {
                const descLower = article.description.toLowerCase();
                if (descLower.includes(lowerQuery)) {
                    relevance += 5;
                    if (matchType === 'content') {
                        matchType = 'description';
                        matchedText = article.description;
                    }
                }
                else {
                    const descMatches = queryTerms.filter(term => descLower.includes(term)).length;
                    relevance += descMatches * 2;
                    if (descMatches > 0 && matchType === 'content') {
                        matchType = 'description';
                        matchedText = article.description;
                    }
                }
            }
            // Tag match
            const tagMatches = article.tags.filter(tag => tag.includes(lowerQuery) || queryTerms.some(term => tag.includes(term)));
            if (tagMatches.length > 0) {
                relevance += tagMatches.length * 3;
                if (matchType === 'content') {
                    matchType = 'tag';
                    matchedText = `Tags: ${tagMatches.join(', ')}`;
                }
            }
            // Content match (lowest weight)
            const contentLower = article.content.toLowerCase();
            if (contentLower.includes(lowerQuery)) {
                relevance += 2;
                if (!matchedText) {
                    // Find the matching snippet
                    const index = contentLower.indexOf(lowerQuery);
                    const start = Math.max(0, index - 100);
                    const end = Math.min(article.content.length, index + 100);
                    matchedText = article.content.substring(start, end);
                }
            }
            else {
                const contentMatches = queryTerms.filter(term => contentLower.includes(term)).length;
                relevance += contentMatches * 0.5;
            }
            // Only include if there's some relevance
            if (relevance > 0) {
                results.push({
                    article,
                    relevance,
                    matchType,
                    snippet: createSnippet(matchedText || article.content, 200),
                });
            }
        }
        // Sort by relevance (descending)
        results.sort((a, b) => b.relevance - a.relevance);
        // Return top results
        return results.slice(0, maxResults);
    }
    /**
     * Get all categories with article counts
     */
    getCategories() {
        const categories = new Map();
        for (const article of this.articles.values()) {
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
    getTags(minCount = 1) {
        const tags = new Map();
        for (const article of this.articles.values()) {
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
        // Filter by minimum count and sort by count (descending)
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
     * Clear the index
     */
    clear() {
        this.articles.clear();
        this.titleIndex.clear();
        this.tagIndex.clear();
        this.categoryIndex.clear();
    }
    /**
     * Refresh the index by reloading all files
     */
    async refresh() {
        this.clear();
        await this.initialize();
    }
}
//# sourceMappingURL=search-index.js.map