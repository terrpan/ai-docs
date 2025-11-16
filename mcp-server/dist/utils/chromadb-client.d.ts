/**
 * ChromaDB client wrapper for AI-Docs
 */
export interface EmbeddingResponse {
    embedding: number[];
    dimensions: number;
}
export interface BatchEmbeddingResponse {
    embeddings: number[][];
    dimensions: number;
    count: number;
}
export interface SearchResult {
    id: string;
    distance: number;
    metadata: Record<string, any>;
    document: string;
}
export declare class ChromaDBClient {
    private client;
    private collection;
    private collectionName;
    constructor(host?: string, port?: number);
    /**
     * Initialize or get existing collection
     */
    initializeCollection(): Promise<void>;
    /**
     * Generate embedding using HTTP embedding service
     */
    generateEmbedding(text: string): Promise<number[]>;
    /**
     * Generate embeddings for multiple texts (batch operation)
     */
    generateEmbeddings(texts: string[]): Promise<number[][]>;
    /**
     * Add or update document in collection
     */
    upsertDocument(id: string, text: string, metadata: Record<string, any>): Promise<void>;
    /**
     * Semantic search using query text
     */
    search(queryText: string, nResults?: number, filter?: Record<string, any>): Promise<SearchResult[]>;
    /**
     * Get document by ID
     */
    getDocument(id: string): Promise<SearchResult | null>;
    /**
     * Delete document by ID
     */
    deleteDocument(id: string): Promise<void>;
    /**
     * Clear all documents from collection
     */
    clearCollection(): Promise<void>;
    /**
     * Get all documents with metadata (paginated)
     */
    getAllDocuments(limit?: number, offset?: number): Promise<SearchResult[]>;
    /**
     * Get collection statistics
     */
    getStats(): Promise<{
        count: number;
    }>;
}
//# sourceMappingURL=chromadb-client.d.ts.map