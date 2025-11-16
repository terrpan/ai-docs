import { ChromaClient, Collection } from 'chromadb';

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
  // Chunk-specific fields
  article_id?: string;
  chunk_index?: number;
  total_chunks?: number;
}

export class ChromaDBClient {
  private client: ChromaClient;
  private collection: Collection | null = null;
  private collectionName = 'ai-docs-articles';

  constructor(host: string = 'localhost', port: number = 8000) {
    this.client = new ChromaClient({
      path: `http://${host}:${port}`,
    });
  }

  /**
   * Initialize or get existing collection
   */
  async initializeCollection(): Promise<void> {
    try {
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
        metadata: { description: 'AI-Docs article embeddings' },
      });
      console.error(`ChromaDB collection "${this.collectionName}" ready`);
    } catch (error) {
      console.error('Failed to initialize ChromaDB collection:', error);
      throw error;
    }
  }

  /**
   * Generate embedding using HTTP embedding service
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const embeddingServiceUrl = process.env.EMBEDDING_SERVICE_URL || 'http://embedding-service:8001';

    try {
      const response = await fetch(`${embeddingServiceUrl}/embed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Embedding service error: ${response.status} - ${error}`);
      }

      const result = await response.json() as EmbeddingResponse;
      return result.embedding;
    } catch (error) {
      throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Generate embeddings for multiple texts (batch operation)
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    const embeddingServiceUrl = process.env.EMBEDDING_SERVICE_URL || 'http://embedding-service:8001';

    try {
      const response = await fetch(`${embeddingServiceUrl}/embed/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ texts }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Embedding service error: ${response.status} - ${error}`);
      }

      const result = await response.json() as BatchEmbeddingResponse;
      return result.embeddings;
    } catch (error) {
      throw new Error(`Failed to generate embeddings: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Add or update document in collection
   */
  async upsertDocument(
    id: string,
    text: string,
    metadata: Record<string, any>
  ): Promise<void> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    const embedding = await this.generateEmbedding(text);

    // Sanitize metadata: ChromaDB only accepts string, number, or boolean values
    const sanitizedMetadata: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(metadata)) {
      if (value === null || value === undefined) {
        continue; // Skip null/undefined
      }
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        sanitizedMetadata[key] = value;
      } else {
        // Convert everything else to string
        sanitizedMetadata[key] = String(value);
      }
    }

    console.error(`Upserting document ${id} with ${embedding.length}-dim embedding, ${text.length} chars, metadata:`, JSON.stringify(sanitizedMetadata));

    try {
      await this.collection.upsert({
        ids: [id],
        embeddings: [embedding],
        documents: [text],
        metadatas: [sanitizedMetadata],
      });
    } catch (error: any) {
      console.error(`Upsert failed for ${id}:`, error.message || error);
      throw error;
    }
  }

  /**
   * Semantic search using query text
   * Returns chunk-level results with article metadata
   */
  async search(
    queryText: string,
    nResults: number = 10,
    filter?: Record<string, any>
  ): Promise<SearchResult[]> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    const queryEmbedding = await this.generateEmbedding(queryText);

    const results = await this.collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults,
      where: filter,
    });

    // Transform results - now includes chunk-specific metadata
    const searchResults: SearchResult[] = [];
    if (results.ids && results.ids[0]) {
      for (let i = 0; i < results.ids[0].length; i++) {
        const metadata = results.metadatas?.[0]?.[i] || {};
        searchResults.push({
          id: results.ids[0][i],
          distance: results.distances?.[0]?.[i] || 0,
          metadata,
          document: results.documents?.[0]?.[i] || '',
          article_id: metadata.article_id as string | undefined,
          chunk_index: metadata.chunk_index as number | undefined,
          total_chunks: metadata.total_chunks as number | undefined,
        });
      }
    }

    return searchResults;
  }

  /**
   * Get document by ID
   */
  async getDocument(id: string): Promise<SearchResult | null> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    const result = await this.collection.get({
      ids: [id],
    });

    if (result.ids.length === 0) {
      return null;
    }

    return {
      id: result.ids[0],
      distance: 0,
      metadata: result.metadatas?.[0] || {},
      document: result.documents?.[0] || '',
    };
  }

  /**
   * Delete document by ID
   */
  async deleteDocument(id: string): Promise<void> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    await this.collection.delete({
      ids: [id],
    });
  }

  /**
   * Clear all documents from collection
   */
  async clearCollection(): Promise<void> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    await this.client.deleteCollection({ name: this.collectionName });
    await this.initializeCollection();
  }

  /**
   * Get all documents with metadata (paginated)
   */
  async getAllDocuments(limit: number = 100, offset: number = 0): Promise<SearchResult[]> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    const result = await this.collection.get({
      limit,
      offset,
      include: ['metadatas' as any, 'documents' as any],
    });
    const documents: SearchResult[] = [];
    for (let i = 0; i < result.ids.length; i++) {
      documents.push({
        id: result.ids[i],
        distance: 0,
        metadata: result.metadatas?.[i] || {},
        document: result.documents?.[i] || '',
      });
    }

    return documents;
  }

  /**
   * Get collection statistics
   */
  async getStats(): Promise<{ count: number }> {
    if (!this.collection) {
      throw new Error('Collection not initialized');
    }

    const count = await this.collection.count();
    return { count };
  }
}
