#!/usr/bin/env node
/**
 * Document Indexing Script
 *
 * This script reads markdown files from the docs/ directory,
 * generates embeddings, and stores them in ChromaDB.
 *
 * Run this:
 * - Once initially to populate the index
 * - Whenever docs are updated
 * - NOT on every MCP server startup
 */
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { RAGSearchIndex } from './utils/rag-search-index.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// Get docs directory path from environment or use default
const DOCS_ROOT = process.env.DOCS_PATH || join(__dirname, '../../docs');
async function indexDocuments() {
    console.log('=== AI-Docs Document Indexing ===');
    console.log(`Source: ${DOCS_ROOT}`);
    console.log(`ChromaDB: ${process.env.CHROMADB_URL || 'http://localhost:8000'}`);
    console.log(`Embedding Service: ${process.env.EMBEDDING_SERVICE_URL || 'http://localhost:8001'}`);
    console.log('');
    try {
        const searchIndex = new RAGSearchIndex(DOCS_ROOT);
        console.log('Initializing search index...');
        await searchIndex.initialize();
        const articleCount = searchIndex.getArticleCount();
        console.log(`\n✅ Successfully indexed ${articleCount} articles`);
        console.log('\n✅ Indexing complete! MCP server can now query ChromaDB without file access.');
    }
    catch (error) {
        console.error('\n❌ Indexing failed:', error);
        process.exit(1);
    }
}
// Run the indexing
indexDocuments();
//# sourceMappingURL=index-docs.js.map