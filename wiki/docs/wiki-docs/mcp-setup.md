---
title: MCP Server Setup
description: How to integrate AI-Docs with GitHub Copilot using Model Context Protocol
sidebar_position: 8
category: Wiki-Docs
tags: [mcp, copilot, setup, integration, chromadb]
---

# MCP Server Setup

Learn how to integrate AI-Docs with GitHub Copilot using the Model Context Protocol (MCP) server.

## What is MCP?

Model Context Protocol (MCP) is a standard protocol for connecting AI assistants like GitHub Copilot to external data sources. The AI-Docs MCP server allows Copilot to:

- 🔍 Search your wiki documentation using RAG (Retrieval Augmented Generation)
- 📄 Fetch specific articles
- 📂 Browse categories and tags
- 💬 Answer questions about your docs using semantic search

The MCP server queries ChromaDB for semantic search and retrieval.

## Prerequisites

Before you begin, ensure you have:

- ✅ GitHub Copilot extension installed and activated
- ✅ Docker and Docker Compose installed
- ✅ AI-Docs services running (ChromaDB must be indexed)

## Architecture

The MCP server uses **HTTP transport** (not stdio) and operates in **query-only mode**:

1. **ChromaDB**: Stores embedded documents for semantic search
2. **MCP Server**: HTTP server (port 3100) that queries ChromaDB
3. **GitHub Copilot**: Connects to MCP server via HTTP

```
┌─────────────────┐      HTTP       ┌──────────────┐
│ GitHub Copilot  │ ────────────▶  │  MCP Server  │
└─────────────────┘                 │  (port 3100) │
                                    └──────┬───────┘
                                           │ Query
                                           ▼
                                    ┌──────────────┐
                                    │  ChromaDB    │
                                    │  (port 8000) │
                                    └──────────────┘
```

## Step 1: Start the Services

Start all AI-Docs services including the MCP server:

```bash
cd /path/to/ai-docs
docker compose up -d
```

This starts:

- **ChromaDB** (port 8000) - Vector database
- **MCP Server** (port 3100) - HTTP endpoint
- **Wiki** (port 3000) - Documentation site
- **Embedding Service** (port 5000) - Text embeddings

**Verify services are running:**

```bash
docker compose ps
# All services should show "Up"
```

## Step 2: Index Your Documents

The MCP server requires documents to be indexed in ChromaDB:

```bash
# Index all wiki documents
docker compose --profile indexing up indexer

# Wait for completion
# You should see: "Successfully indexed X documents"
```

**Note**: Documents must be re-indexed when content changes.

## Step 3: Configure GitHub Copilot

GitHub Copilot needs to know how to connect to the MCP server via HTTP.

### Configure MCP HTTP Endpoint

Add the MCP server configuration to your Copilot settings:

**File**: `~/.config/github-copilot/hosts.json` (or equivalent for your OS)

```json
{
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "url": "http://localhost:3100/mcp",
      "transport": "http"
    }
  }
}
```

**Windows**: `%APPDATA%\GitHub Copilot\hosts.json`
**macOS/Linux**: `~/.config/github-copilot/hosts.json`

### Alternative: VS Code Settings (if supported)

Some versions of the GitHub Copilot extension support HTTP MCP servers in VS Code settings:

```json
{
  "github.copilot.chat.mcp.enabled": true,
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "url": "http://localhost:3100/mcp",
      "transport": "http"
    }
  }
}
```

**Note**: Check your Copilot extension version for HTTP transport support.

## Step 4: Verify Connection

Test that the MCP server is accessible:

```bash
# Check MCP server is running
curl http://localhost:3100/health
# Should return: {"status":"ok"}

# Verify ChromaDB connection
curl http://localhost:8000/api/v1/heartbeat
# Should return: heartbeat response
```

## Step 5: Test the Integration

Open GitHub Copilot Chat and try these queries:

### Example 1: Semantic Search

```
How do I set up Kubernetes for this project?
```

The MCP server will perform semantic search in ChromaDB to find relevant documentation.

### Example 2: Fetch Specific Article

```
Show me the tech radar
```

### Example 3: Browse Categories

```
What articles are in the Infrastructure category?
```

### Example 4: List Tags

```
What tags are used in the documentation?
```

If the MCP server is working, Copilot will query ChromaDB and return semantically relevant results!

## Available MCP Tools

The AI-Docs MCP server provides 5 tools that query ChromaDB:

| Tool              | Purpose                          | Data Source |
| ----------------- | -------------------------------- | ----------- |
| `search_articles` | Semantic search with embeddings  | ChromaDB    |
| `get_article`     | Fetch specific article by slug   | ChromaDB    |
| `list_articles`   | List articles by category/tag    | ChromaDB    |
| `get_categories`  | Get all available categories     | ChromaDB    |
| `get_tags`        | Get all tags with article counts | ChromaDB    |

All tools operate in **query-only mode** - they read from ChromaDB but don't modify documents.

See [MCP Tools Reference](/reference/tools) for detailed API documentation.

## Verification Checklist

Use this checklist to verify your setup:

- [ ] Docker services running (`docker compose ps`)
- [ ] ChromaDB accessible at `http://localhost:8000`
- [ ] MCP server accessible at `http://localhost:3100`
- [ ] Documents indexed in ChromaDB (`docker compose --profile indexing up indexer`)
- [ ] MCP health check passes (`curl http://localhost:3100/health`)
- [ ] GitHub Copilot configured with MCP HTTP endpoint
- [ ] Copilot Chat responds to queries about docs

## Troubleshooting

### MCP Server Not Responding

**Symptom:** Connection refused to `http://localhost:3100`

**Solutions:**

```bash
# Check if MCP server is running
docker compose ps mcp-server

# View MCP server logs
docker compose logs mcp-server

# Restart MCP server
docker compose restart mcp-server
```

### ChromaDB Connection Failed

**Symptom:** MCP server logs show "Failed to connect to ChromaDB"

**Solutions:**

```bash
# Check ChromaDB is running
docker compose ps chromadb
curl http://localhost:8000/api/v1/heartbeat

# Restart ChromaDB
docker compose restart chromadb

# Check network connectivity
docker compose logs chromadb
```

### No Search Results

**Symptom:** MCP queries return no results or "No articles found"

**Possible causes:**

1. Documents not indexed
2. ChromaDB collection empty
3. Indexer failed

**Solutions:**

```bash
# Re-index documents
docker compose --profile indexing up indexer

# Check indexer logs
docker compose logs indexer

# Verify ChromaDB has documents
curl http://localhost:8000/api/v1/collections
```

### Copilot Not Using MCP Tools

**Symptom:** Copilot gives generic responses, doesn't query MCP server

**Solutions:**

1. Verify MCP server URL in Copilot configuration
2. Check MCP server is accessible: `curl http://localhost:3100/health`
3. Ensure HTTP transport is configured (not stdio)
4. Try restarting GitHub Copilot extension
5. Check Copilot extension supports HTTP MCP servers

### Port Conflicts

**Symptom:** "Address already in use" for port 3100

**Solutions:**

```bash
# Find process using port 3100
lsof -i :3100

# Stop conflicting process or change MCP port
# Edit docker-compose.yml:
# mcp-server:
#   ports:
#     - "3101:3100"  # Use different host port
```

## Advanced Configuration

### Custom Port Configuration

Change the MCP server port by editing `docker-compose.yml`:

```yaml
mcp-server:
  ports:
    - "3101:3100" # Use port 3101 instead
```

Update Copilot configuration accordingly:

```json
{
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "url": "http://localhost:3101/mcp",
      "transport": "http"
    }
  }
}
```

### Environment Variables

Configure MCP server behavior via environment variables in `docker-compose.yml`:

```yaml
mcp-server:
  environment:
    - MCP_PORT=3100
    - CHROMA_URL=http://chromadb:8000
    - DEBUG=true
```

### Multiple MCP Servers

Run multiple AI-Docs instances with different ports:

```yaml
# docker-compose.override.yml
services:
  mcp-server-dev:
    extends: mcp-server
    ports:
      - "3101:3100"
    environment:
      - CHROMA_URL=http://chromadb-dev:8000
```

Configure both in Copilot:

```json
{
  "github.copilot.chat.mcp.servers": {
    "ai-docs-prod": {
      "url": "http://localhost:3100/mcp",
      "transport": "http"
    },
    "ai-docs-dev": {
      "url": "http://localhost:3101/mcp",
      "transport": "http"
    }
  }
}
```

### Remote ChromaDB

Connect MCP server to remote ChromaDB instance:

```yaml
mcp-server:
  environment:
    - CHROMA_URL=http://remote-chromadb.example.com:8000
```

**Note**: Ensure network connectivity and authentication if required.

## Best Practices

### Keep Documents Indexed

When wiki content changes:

1. **Re-index documents:**

   ```bash
   docker compose --profile indexing up indexer
   ```

2. **Restart MCP server** to refresh connections:
   ```bash
   docker compose restart mcp-server
   ```

### Efficient Queries

Semantic search works best with specific, descriptive queries:

✅ **Good queries:**

- "How do I deploy with Kubernetes?"
- "What are the Redis caching patterns?"
- "Show me the PostgreSQL migration guide"
- "Explain the CI/CD pipeline setup"

❌ **Less efficient:**

- "Tell me everything"
- "Documentation"
- "Help"

### Monitor Resource Usage

ChromaDB and embeddings can be resource-intensive:

```bash
# Check resource usage
docker stats

# If needed, limit resources in docker-compose.yml:
services:
  chromadb:
    deploy:
      resources:
        limits:
          memory: 2G
```

### Backup ChromaDB Data

ChromaDB data is persisted in Docker volumes:

```bash
# Backup ChromaDB volume
docker compose cp chromadb:/chroma/chroma ./backup/

# Restore from backup
docker compose cp ./backup/chroma chromadb:/chroma/
```

## Integration Examples

### Example 1: Semantic Search

**You ask Copilot:**

```
How do I set up Kubernetes deployments?
```

**Copilot uses MCP:**

1. Calls `search_articles` with semantic embedding of "kubernetes deployments"
2. ChromaDB finds semantically similar documents
3. Returns relevant articles about Kubernetes, Helm, and deployment patterns
4. Copilot synthesizes answer from top results

### Example 2: Category Browsing

**You ask Copilot:**

```
What infrastructure guides are available?
```

**Copilot uses MCP:**

1. Calls `list_articles` with category filter "Infrastructure"
2. Gets all articles in Infrastructure category
3. Presents organized list with descriptions

### Example 3: Fetching Specific Guide

**You ask Copilot:**

```
Show me the PostgreSQL guide
```

**Copilot uses MCP:**

1. Calls `get_article` with slug "postgresql"
2. ChromaDB returns the full PostgreSQL guide
3. Copilot presents formatted content with key sections

## Next Steps

- ✅ MCP server is now running with HTTP transport
- 📖 See [MCP Tools Reference](/reference/tools) for detailed tool documentation
- 🔧 Read [Configuration Reference](/wiki-docs/configuration) for advanced options
- 💡 Try asking Copilot questions about your documentation!
- 🔄 Re-index documents when content changes

## Related Resources

- [MCP Tools Reference](/reference/tools) - Detailed tool documentation
- [Docker Deployment](/guides-and-howtos/docker-deploy) - Deploying AI-Docs
- [Writing Markdown](/wiki-docs/writing-markdown) - How to create articles
- [Categories and Tags](/wiki-docs/categories-tags) - Organizing content
- [Model Context Protocol Spec](https://github.com/modelcontextprotocol/specification) - Official MCP documentation

## Technical Details

### HTTP Transport vs Stdio

The MCP server uses **HTTP transport** instead of stdio because:

- ✅ **Stateless**: Each request is independent
- ✅ **Scalable**: Can handle multiple clients
- ✅ **Debuggable**: Easy to test with curl/Postman
- ✅ **Production-ready**: Works with load balancers

### Query-Only Mode

The MCP server operates in **query-only mode**:

- ✅ **Read-only**: Cannot modify documents
- ✅ **Safe**: No write operations to ChromaDB
- ✅ **Fast**: Optimized for retrieval

Documents are indexed separately by the indexer service.

## Troubleshooting Tips

Having issues with MCP setup? Common solutions:

1. **Check Docker services**: `docker compose ps`
2. **View MCP logs**: `docker compose logs mcp-server`
3. **Test MCP endpoint**: `curl http://localhost:3100/health`
4. **Re-index documents**: `docker compose --profile indexing up indexer`
5. **Verify ChromaDB**: `curl http://localhost:8000/api/v1/heartbeat`

The MCP integration makes your wiki documentation semantically searchable from GitHub Copilot, providing intelligent answers based on your team's knowledge base!
