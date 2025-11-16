# AI-Docs Indexer Service

Standalone Python service for indexing markdown documents to ChromaDB.

## Purpose

Reads markdown files from the `docs/` directory, generates embeddings using the embedding service, and stores them in ChromaDB for semantic search.

## Usage

### Docker Compose (Recommended)

```bash
# Run indexer once to populate ChromaDB
docker compose --profile indexing up indexer

# Or run and remove container after completion
docker compose --profile indexing run --rm indexer
```

### Manual Run

```bash
# Build
docker build -t ai-docs-indexer ./indexer

# Run
docker run --rm \
  -v $(pwd)/docs:/app/docs:ro \
  -e DOCS_PATH=/app/docs \
  -e CHROMADB_HOST=chromadb \
  -e CHROMADB_PORT=8000 \
  -e EMBEDDING_SERVICE_URL=http://embedding-service:8001 \
  --network ai-docs_default \
  ai-docs-indexer
```

## Environment Variables

- `DOCS_PATH` - Path to markdown documents (default: `/app/docs`)
- `CHROMADB_HOST` - ChromaDB hostname (default: `chromadb`)
- `CHROMADB_PORT` - ChromaDB port (default: `8000`)
- `EMBEDDING_SERVICE_URL` - Embedding service URL (default: `http://embedding-service:8001`)

## Features

- ✅ Parses YAML frontmatter
- ✅ Generates embeddings via HTTP service
- ✅ Stores in ChromaDB with metadata
- ✅ Fast package installation with `uv`
- ✅ Proper error handling and logging

## When to Run

Run the indexer whenever:

- Initial setup (first time)
- Documents are added/updated
- Collection needs to be refreshed

## Chunk-Based Indexing

⚠️ **Important**: This indexer uses **chunk-level embeddings** to avoid truncation of long documents.

The embedding model (sentence-transformers/all-MiniLM-L6-v2) has a **512 token limit**. Documents longer than this would be silently truncated, causing search to miss content beyond the limit.

**Solution**: Documents are split into overlapping chunks:

- **Chunk size**: ~300 tokens
- **Overlap**: ~50 tokens
- **Tokenizer**: Same as the embedding model (ensures accurate token counting)

This means:

- Long documents produce multiple chunks in ChromaDB
- Each chunk is stored with its own embedding
- Chunk metadata includes: `article_id`, `chunk_index`, `total_chunks`
- MCP search groups chunks by article and returns the best match

## Testing

### Unit Test (Chunking Logic)

```bash
docker compose --profile indexing run --rm indexer python test_chunking.py
```

### Integration Test (Verify Indexing)

Run after indexing to verify chunks are properly stored:

```bash
docker compose --profile indexing run --rm indexer python test_integration.py
```

## Architecture

```
┌─────────┐     ┌────────────┐     ┌──────────┐
│  Docs   │────>│  Indexer   │────>│ ChromaDB │
└─────────┘     └────────────┘     └──────────┘
                      │                (chunks)
                      v
                ┌──────────────────┐
                │ Embedding Service│
                └──────────────────┘
```

The indexer:

1. Reads markdown files
2. Parses frontmatter and content
3. **Splits long documents into ~300 token chunks with 50 token overlap**
4. Calls embedding service (batch mode) for 384-dim vectors
5. Stores **each chunk** + embedding in ChromaDB with article metadata

The MCP server queries ChromaDB directly (no file access needed) and groups chunk results by article.
