---
title: Architecture Overview
description: System architecture and service interactions for AI-Docs
sidebar_position: 8
category: Wiki-Docs
tags: [architecture, system-design, services]
---

# Architecture Overview

AI-Docs is a distributed system composed of multiple containerized services working together to provide a semantic search-enabled wiki with AI integration.

## System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser]
        VSCode[VS Code + GitHub Copilot]
    end

    subgraph "Frontend Services"
        Docusaurus[Docusaurus Wiki<br/>Port 3000]
        NGINX[NGINX<br/>Production Proxy]
    end

    subgraph "AI Integration Layer"
        MCP[MCP Server<br/>Port 3001<br/>HTTP/SSE]
    end

    subgraph "Vector Database Layer"
        ChromaDB[ChromaDB<br/>Port 8000<br/>Vector Store]
    end

    subgraph "ML Services"
        Embedding[Embedding Service<br/>Port 8001<br/>sentence-transformers]
    end

    subgraph "Data Layer"
        Docs[Markdown Files<br/>/docs]
    end

    subgraph "Indexing Pipeline"
        Indexer[Python Indexer<br/>One-time job]
    end

    Browser -->|HTTP| NGINX
    Browser -->|HTTP| Docusaurus
    VSCode -->|MCP Protocol| MCP

    Docusaurus -.->|reads| Docs

    MCP -->|Query vectors| ChromaDB
    MCP -->|Generate embeddings| Embedding

    Indexer -->|Read markdown| Docs
    Indexer -->|Generate embeddings| Embedding
    Indexer -->|Store vectors| ChromaDB

    NGINX -->|Proxy| Docusaurus

    style MCP fill:#4CAF50
    style ChromaDB fill:#2196F3
    style Embedding fill:#FF9800
    style Indexer fill:#9C27B0
    style Docusaurus fill:#00BCD4
```

## Service Components

### 1. Docusaurus Wiki (Port 3000)

**Technology**: React-based static site generator
**Purpose**: Serves the human-readable documentation website

**Features**:

- Markdown rendering with MDX support
- Search functionality (Algolia/local)
- Navigation and categorization
- Hot reload in development

**Interactions**:

- Reads markdown files from `/docs`
- Serves static content to browsers
- Independent of AI services

---

### 2. MCP Server (Port 3001)

**Technology**: Node.js + TypeScript + MCP SDK
**Transport**: HTTP with Server-Sent Events (SSE)
**Purpose**: Provides AI-friendly API for documentation access

**Architecture Pattern**: Query-only mode

- Does not maintain in-memory cache
- Queries ChromaDB directly for all operations
- Stateless request handling

**Available Tools**:

1. `get_article` - Fetch single article by slug/title (reconstructs from chunks)
2. `list_articles` - List/filter articles with pagination (groups chunks by article)
3. `search_articles` - Semantic search using chunk embeddings (returns article-level results)
4. `get_categories` - List all categories with counts
5. `get_tags` - List all tags with counts

**Interactions**:

- Receives MCP requests from GitHub Copilot
- Queries ChromaDB for vector similarity search
- Calls embedding service to vectorize queries
- Returns structured JSON responses

**Key Files**:

```
mcp-server/
├── src/
│   ├── index.ts              # HTTP server + MCP protocol
│   ├── tools/                # 5 MCP tool implementations
│   ├── utils/
│   │   ├── chromadb-client.ts    # ChromaDB SDK wrapper
│   │   └── rag-search-index.ts   # Search logic
│   └── types/                # TypeScript interfaces
```

---

### 3. ChromaDB (Port 8000)

**Technology**: Vector database with Python client API
**Purpose**: Stores document embeddings for semantic search

**Data Model**:

- **Collection**: `ai-docs-articles`
- **Documents**: Markdown content chunks (~300 tokens each)
- **Embeddings**: 384-dimensional vectors (one per chunk)
- **Metadata**: article_id, chunk_index, title, description, category, tags, date, total_chunks
- **Storage**: Long articles = multiple chunk records; short articles = 1 chunk

**Operations**:

- `add()` - Store document with embedding (indexing)
- `query()` - Semantic search by similarity (querying)
- `get()` - Retrieve documents by ID (listing)

**Search Algorithm**:

- Cosine similarity between query and document embeddings
- Returns ranked results with distance scores
- Supports metadata filtering (category, tags)

---

### 4. Embedding Service (Port 8001)

**Technology**: FastAPI + sentence-transformers
**Model**: `all-MiniLM-L6-v2` (384 dimensions)
**Purpose**: Converts text to numerical vector representations

**Endpoints**:

- `POST /embed` - Single text embedding
- `POST /embed/batch` - Batch processing (more efficient)
- `GET /health` - Health check

**Model Characteristics**:

- Fast inference (~10ms per document)
- General-purpose semantic understanding
- Optimized for sentence/paragraph similarity
- Multilingual support

**Used By**:

- Indexer: Embedding all documents during indexing
- MCP Server: Embedding search queries in real-time

---

### 5. Python Indexer (One-time Job)

**Technology**: Python script
**Purpose**: Reads markdown files and populates ChromaDB

**Process**:

1. Scan `/docs` directory recursively
2. Parse markdown files and extract frontmatter
3. **Split each document into ~300 token chunks with 50 token overlap**
4. Generate embeddings via embedding service (batch mode)
5. Store **each chunk** + embedding in ChromaDB with article metadata

**Chunking Strategy**:

- Uses the same tokenizer as the embedding model (MiniLM) to avoid truncation
- MiniLM has a 512 token max; chunks are 300 tokens to stay well within limit
- 50 token overlap ensures context continuity across chunk boundaries
- Each chunk stored separately with `article_id` and `chunk_index` metadata

**Run Command**:

```bash
docker compose --profile indexing run --rm indexer
```

**Output**: 17 articles indexed as 50+ chunks (varies by article length)

---

## Data Flow Diagrams

### Indexing Flow (One-time Setup)

```mermaid
sequenceDiagram
    participant Admin
    participant Indexer
    participant Docs as Markdown Files
    participant Embedding as Embedding Service
    participant ChromaDB

    Admin->>Indexer: docker compose run indexer
    activate Indexer

    Indexer->>Docs: Scan /docs directory
    Docs-->>Indexer: List of .md files

    loop For each markdown file
        Indexer->>Docs: Read file content
        Docs-->>Indexer: Content + frontmatter

        Indexer->>Indexer: Parse YAML frontmatter
        Indexer->>Indexer: Extract metadata

        Indexer->>Embedding: POST /embed/batch
        Embedding->>Embedding: Generate vector (384d)
        Embedding-->>Indexer: Embedding array

        Indexer->>ChromaDB: collection.add()
        Note over ChromaDB: Store: ID, embedding,<br/>document, metadata
    end

    ChromaDB-->>Indexer: Success (17 docs)
    Indexer-->>Admin: Indexing complete
    deactivate Indexer
```

---

### Query Flow (Runtime)

```mermaid
sequenceDiagram
    participant User as GitHub Copilot User
    participant Copilot as VS Code + Copilot
    participant MCP as MCP Server
    participant Embedding as Embedding Service
    participant ChromaDB

    User->>Copilot: "How to deploy with Docker?"
    activate Copilot

    Copilot->>Copilot: Determine relevant MCP tool
    Copilot->>MCP: POST /mcp<br/>tools/call: search_articles
    activate MCP

    MCP->>Embedding: POST /embed<br/>{"text": "deploy Docker"}
    activate Embedding
    Embedding->>Embedding: Generate query vector
    Embedding-->>MCP: [0.23, -0.15, ...]
    deactivate Embedding

    MCP->>ChromaDB: collection.query()<br/>vector + maxResults
    activate ChromaDB
    ChromaDB->>ChromaDB: Calculate cosine similarity<br/>Rank chunks by distance
    ChromaDB-->>MCP: Top N chunks + metadata
    deactivate ChromaDB

    MCP->>MCP: Group chunks by article_id<br/>Keep best match per article
    MCP->>MCP: Format results<br/>(title, snippet, relevance)
    MCP-->>Copilot: JSON response<br/>via SSE
    deactivate MCP

    Copilot->>Copilot: Generate answer<br/>using retrieved docs
    Copilot-->>User: "Based on the Docker<br/>Deployment Guide..."
    deactivate Copilot
```

---

### List Articles Flow

```mermaid
sequenceDiagram
    participant Copilot as GitHub Copilot
    participant MCP as MCP Server
    participant ChromaDB

    Copilot->>MCP: tools/call: list_articles<br/>category="Getting Started"
    activate MCP

    MCP->>ChromaDB: collection.get()<br/>limit=100, offset=0
    activate ChromaDB
    ChromaDB-->>MCP: All documents + metadata
    deactivate ChromaDB

    MCP->>MCP: Filter by category
    MCP->>MCP: Sort by date (newest first)
    MCP->>MCP: Paginate results

    MCP-->>Copilot: {articles: [...], total: 3}
    deactivate MCP
```

---

### Get Article Flow

```mermaid
sequenceDiagram
    participant Copilot as GitHub Copilot
    participant MCP as MCP Server
    participant ChromaDB

    Copilot->>MCP: tools/call: get_article<br/>identifier="installation"
    activate MCP

    MCP->>MCP: Check in-memory cache<br/>(empty in query-only mode)

    MCP->>ChromaDB: collection.get()<br/>retrieve all articles
    activate ChromaDB
    ChromaDB-->>MCP: All documents + metadata
    deactivate ChromaDB

    MCP->>MCP: Search by slug or title<br/>(case-insensitive)

    alt Article found
        MCP-->>Copilot: {success: true, data: article}
    else Not found
        MCP-->>Copilot: {success: false, error: "..."}
    end

    deactivate MCP
```

---

## Deployment Modes

### Development Mode

```bash
# Hot-reload, source code mounted
docker compose up
```

**Characteristics**:

- Docusaurus in dev mode (port 3000)
- TypeScript watch mode for MCP server
- Logs visible in terminal
- Fast iteration cycle

---

### Production Mode

```bash
# Build static site, run optimized
docker compose -f docker-compose.prod.yml up
```

**Characteristics**:

- Static site generation
- NGINX serving optimized assets
- MCP server compiled to JavaScript
- Health checks and restart policies

---

## Configuration

### Environment Variables

**MCP Server**:

```env
CHROMADB_URL=http://chromadb:8000
EMBEDDING_SERVICE_URL=http://embedding-service:8001
NODE_ENV=production
```

**Indexer**:

```env
CHROMADB_URL=http://chromadb:8000
EMBEDDING_SERVICE_URL=http://embedding-service:8001
DOCS_PATH=/app/docs
```

---

## Network Architecture

All services run in a Docker Compose network:

```
ai-docs_default (bridge network)
├── ai-docs-docusaurus    (3000)
├── ai-docs-mcp-server    (3001)
├── ai-docs-chromadb      (8000)
├── ai-docs-embedding     (8001)
└── ai-docs-indexer       (temporary)
```

**Port Mapping**:

- `3000:3000` - Docusaurus (public)
- `3001:3001` - MCP Server (public for Copilot)
- `8000:8000` - ChromaDB (internal, optionally exposed)
- `8001:8001` - Embedding Service (internal)

---

## Performance Characteristics

### Indexing Performance

- **Duration**: ~10-20 seconds for 17 articles (50+ chunks)
- **Bottleneck**: Embedding generation (mitigated by batch API)
- **Optimization**: Batch embedding requests per document
- **Chunk overhead**: Minimal due to efficient batching

### Query Performance

- **Article lookup**: < 150ms (ChromaDB query + chunk reconstruction)
- **Semantic search**: < 250ms (embedding + vector search + grouping)
- **List operations**: < 100ms (metadata-only with grouping)
- **Chunk grouping**: O(n) where n = number of chunks returned

### Resource Usage

- **ChromaDB**: ~200MB RAM
- **Embedding Service**: ~500MB RAM (model loaded)
- **MCP Server**: ~50MB RAM (stateless)
- **Docusaurus**: ~100MB RAM (dev mode)

---

## Design Decisions

### Why Chunk-Based Embeddings?

**Problem**: The embedding model (MiniLM) has a **512 token context limit**. Documents longer than this are silently truncated, causing semantic search to miss content beyond the limit.

**Solution**: Split documents into overlapping chunks before embedding:

- **Chunk size**: ~300 tokens (well under the 512 limit with safety margin)
- **Overlap**: ~50 tokens (ensures context continuity across boundaries)
- **Tokenizer**: Use the same tokenizer as the embedding model for accurate token counting

**Benefits**:

- ✅ All content in long documents is searchable (no truncation)
- ✅ Better semantic matching for specific sections
- ✅ Overlap prevents information loss at chunk boundaries
- ✅ Transparent to end users (MCP still returns article-level results)

**Trade-offs**:

- More records in ChromaDB (one per chunk vs. one per article)
- Slightly more complex search logic (grouping chunks by article)
- Small increase in indexing time (minimal with batch embeddings)

### Why HTTP Transport for MCP?

- **Stability**: Server stays running (no exit code 0 restarts)
- **Scalability**: Can handle concurrent requests
- **Monitoring**: Easy to health check and debug
- **Container-friendly**: Works well in Docker

### Why Query-Only Mode?

- **Separation of concerns**: Indexing separate from querying
- **Memory efficiency**: No in-memory cache needed
- **Fresh data**: Always queries latest from ChromaDB
- **Stateless**: Easier to scale horizontally

### Why ChromaDB?

- **Purpose-built**: Designed for embeddings
- **Simple API**: Easy to integrate
- **Local-first**: Runs in Docker, no cloud dependencies
- **Fast**: In-memory with optional persistence

### Why sentence-transformers/all-MiniLM-L6-v2?

- **Balance**: Good accuracy vs. speed tradeoff
- **Size**: Lightweight (80MB model)
- **Quality**: Trained on billions of sentence pairs
- **Compatibility**: Works with ChromaDB out of the box
- **Token limit**: 512 tokens (addressed by chunking strategy)

---

## Troubleshooting

### MCP Tools Return Empty Results

**Symptom**: All queries return `[]` or `total: 0`
**Cause**: ChromaDB not indexed
**Solution**: Run indexer

```bash
docker compose --profile indexing run --rm indexer
```

### Semantic Search Returns Irrelevant Results

**Symptom**: Search results don't match query intent
**Cause**: Embedding model not suited for domain
**Solution**:

1. Use more specific queries
2. Consider fine-tuning embedding model
3. Try different sentence-transformers model

### Content Beyond 512 Tokens Not Found

**Symptom**: Search fails to find content in the middle/end of long documents
**Cause**: Old single-embedding indexing (pre-chunking)
**Solution**: Re-run the indexer to create chunk-based embeddings

```bash
docker compose --profile indexing run --rm indexer
```

### MCP Server Crashes

**Symptom**: "MCP server crashed" in VS Code
**Cause**: Missing dependencies or network issues
**Solution**:

1. Check logs: `docker compose logs mcp-server`
2. Verify services: `docker compose ps`
3. Restart: `docker compose restart mcp-server`

---

## Future Enhancements

### Planned Features

- [ ] Real-time indexing (watch `/docs` for changes)
- [ ] Multi-collection support (versioned docs)
- [ ] Query result caching (Redis)
- [ ] Advanced filters (date ranges, content length)
- [ ] Analytics (query logs, popular articles)

### Potential Optimizations

- [ ] Embedding model fine-tuning on documentation corpus
- [ ] Hybrid search (semantic + keyword)
- [ ] Result re-ranking with cross-encoders
- [ ] Incremental indexing (only changed files)

---

## Related Documentation

- [MCP Setup Guide](/wiki-docs/mcp-setup) - How to configure GitHub Copilot MCP integration
- [MCP Tools Reference](./mcp-tools) - Detailed API documentation
- [Docker Deployment](/guides-and-howtos/docker-deploy) - Production setup

---

## References

- [Model Context Protocol Specification](https://github.com/modelcontextprotocol/specification)
- [ChromaDB Documentation](https://docs.trychroma.com/)
- [Sentence-Transformers](https://www.sbert.net/)
- [Docusaurus](https://docusaurus.io/)
