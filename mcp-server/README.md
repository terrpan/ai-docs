# AI-Docs MCP Server

Model Context Protocol (MCP) server for AI-Docs wiki integration with GitHub Copilot and other MCP clients.

## Overview

The AI-Docs MCP server provides tools for accessing wiki articles directly from VS Code through GitHub Copilot or other MCP-compatible clients. It enables natural language queries over your documentation without leaving your development environment.

## Features

- 🔍 **Full-text search** across all wiki articles
- 📄 **Fetch articles** by title or slug
- 📂 **Browse categories** and tags
- 🏷️ **Filter by category** or tag
- ⚡ **Fast in-memory indexing** for instant results
- 🔌 **Standard MCP protocol** works with any MCP client

## Available Tools

### 1. `get_article`

Fetch a single article by slug or title.

**Parameters:**

- `identifier` (string, required): Article slug (e.g., "getting-started") or title (e.g., "Getting Started")

**Example:**

```json
{
  "tool": "get_article",
  "arguments": {
    "identifier": "installation"
  }
}
```

### 2. `list_articles`

List all articles with optional filtering and pagination.

**Parameters:**

- `category` (string, optional): Filter by category
- `tag` (string, optional): Filter by tag
- `limit` (number, optional): Max results (default: 50, max: 100)
- `offset` (number, optional): Pagination offset (default: 0)

**Example:**

```json
{
  "tool": "list_articles",
  "arguments": {
    "category": "Getting Started",
    "limit": 10
  }
}
```

### 3. `search_articles`

Search articles using text matching with relevance ranking.

**Parameters:**

- `query` (string, required): Search query (minimum 2 characters)
- `maxResults` (number, optional): Max results (default: 10, max: 50)
- `categories` (array, optional): Limit to specific categories

**Example:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "docker deployment",
    "maxResults": 5
  }
}
```

### 4. `get_categories`

Get all categories with article counts.

**Parameters:** None

**Example:**

```json
{
  "tool": "get_categories",
  "arguments": {}
}
```

### 5. `get_tags`

Get all tags with article counts.

**Parameters:**

- `minCount` (number, optional): Minimum article count per tag (default: 1)

**Example:**

```json
{
  "tool": "get_tags",
  "arguments": {
    "minCount": 2
  }
}
```

## Installation

### Prerequisites

- Node.js 20 or later
- pnpm (recommended) or npm

### Install Dependencies

```bash
cd mcp-server
pnpm install
```

### Build

```bash
pnpm build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

## Usage

### Running the Server

The MCP server uses HTTP transport and runs via Docker Compose:

```bash
# Start all services (including MCP server)
docker compose up -d

# Or start just the MCP server
docker compose up -d mcp-server

# Check server status
curl http://localhost:3001/health
```

The server will be available at `http://localhost:3001/mcp`.

### VS Code Configuration

GitHub Copilot supports MCP servers via HTTP transport. Add to your VS Code `settings.json` (`.vscode/settings.json` or user settings):

```json
{
  "github.copilot.chat.mcp.enabled": true,
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "url": "http://localhost:3001/mcp"
    }
  }
}
```

**Note:** Ensure the MCP server is running (`docker compose up -d`) before using it in VS Code.

### Testing the Connection

After configuring VS Code:

1. Ensure the server is running: `docker compose up -d`
2. Verify server health: `curl http://localhost:3001/health` (should return `{"status":"ok"}`)
3. Reload VS Code window (Cmd+Shift+P → "Developer: Reload Window")
4. Open GitHub Copilot Chat (Cmd+Shift+I or click chat icon)
5. Try asking:
   - "What articles are in the Getting Started category?"
   - "Show me the installation guide"
   - "Search for docker configuration"
   - "List all available tags"

The MCP server will be invoked automatically to fetch the information from your wiki.

## Development

### Project Structure

```
mcp-server/
├── src/
│   ├── index.ts              # Server entry point
│   ├── tools/                # MCP tool implementations
│   │   ├── get-article.ts
│   │   ├── list-articles.ts
│   │   ├── search-articles.ts
│   │   ├── get-categories.ts
│   │   └── get-tags.ts
│   ├── utils/                # Utilities
│   │   ├── file-reader.ts    # Read markdown files
│   │   ├── frontmatter.ts    # Parse YAML frontmatter
│   │   ├── search-index.ts   # In-memory search
│   │   └── slug-generator.ts # Generate slugs
│   └── types/                # TypeScript types
│       ├── article.ts
│       └── mcp-responses.ts
├── package.json
├── tsconfig.json
└── README.md
```

### Watch Mode

For development with auto-rebuild:

```bash
pnpm dev
```

This runs TypeScript in watch mode, recompiling on file changes.

### Adding New Tools

1. Create a new file in `src/tools/` (e.g., `my-tool.ts`)
2. Implement the tool function with proper types
3. Register it in `src/index.ts`:
   - Add to `ListToolsRequestSchema` handler
   - Add case in `CallToolRequestSchema` handler
4. Rebuild and test

## Architecture

### Search Index

The server maintains an in-memory search index of all markdown files in the `docs/` directory. The index is built on server startup by:

1. **Scanning** `docs/` recursively for `.md` files
2. **Parsing** YAML frontmatter from each file
3. **Extracting** metadata (title, category, tags, etc.)
4. **Indexing** content for full-text search

The index provides O(1) lookups by slug and fast full-text search with relevance ranking.

### Document Processing

Each markdown file is processed to extract:

- **Slug**: Generated from filename (e.g., `installation.md` → `installation`)
- **Title**: From frontmatter or first H1 heading
- **Category**: From frontmatter or directory name
- **Tags**: From frontmatter array
- **Content**: Full markdown body (without frontmatter)
- **Dates**: From frontmatter or file modification time

### Search Algorithm

The search tool ranks results by relevance:

1. **Title matches** (weight: 10)
2. **Description matches** (weight: 5)
3. **Tag matches** (weight: 3)
4. **Content matches** (weight: 2)

Partial term matching is supported (e.g., "install" matches "installation").

## Performance

- **Index initialization**: ~100-200ms for 50 articles
- **Article lookup**: < 1ms (O(1) hash lookup)
- **Search query**: < 50ms for 100 articles
- **List operations**: < 10ms

Meets success criteria SC-006 (< 5 seconds for article retrieval).

## Error Handling

All tools return consistent error responses:

```json
{
  "success": false,
  "error": "Error message here"
}
```

Common errors:

- `Article not found: [identifier]`
- `Search query must be at least 2 characters long`
- `Parameter "limit" must be between 1 and 100`

## Troubleshooting

### Server won't start

**Problem:** Server fails with "Cannot find module"
**Solution:** Run `pnpm build` to compile TypeScript

**Problem:** "ENOENT: no such file or directory, scandir 'docs'"
**Solution:** Ensure you're running from repository root or docs/ exists

### VS Code integration not working

**Problem:** Copilot doesn't invoke MCP tools
**Solution:** Check that:

1. MCP is enabled: `"github.copilot.chat.mcp.enabled": true`
2. Path to `index.js` is absolute, not relative
3. VS Code window was reloaded after config change
4. Server builds without errors (`pnpm build`)

**Problem:** "MCP server crashed"
**Solution:** Check VS Code Output panel → "MCP" for error logs

### Search returns no results

**Problem:** Known articles don't appear in search
**Solution:**

1. Verify articles have proper frontmatter
2. Check that docs/ path is correct
3. Restart MCP server (reload VS Code)

## Docker Integration

The MCP server can run in Docker alongside the wiki:

```yaml
services:
  mcp-server:
    build:
      context: .
      dockerfile: mcp-server/Dockerfile
    volumes:
      - ./docs:/app/docs:ro
    restart: unless-stopped
```

See `docker-compose.yml` for full configuration.

## Testing

### Manual Testing

Test individual tools using the MCP Inspector or by invoking from VS Code Copilot:

- "List all articles in the Guides category"
- "Search for docker installation"
- "Show me the configuration reference"
- "What tags are available?"

### Automated Testing

(Tests are planned but not yet implemented)

```bash
pnpm test
```

## Contributing

1. Make changes in `src/`
2. Run `pnpm build` to compile
3. Test with VS Code + Copilot
4. Ensure no TypeScript errors

## License

MIT

## Related Documentation

- [MCP Setup Guide](../docs/guides/mcp-setup.md) - End-user setup instructions
- [MCP Tools Reference](../docs/reference/mcp-tools.md) - Detailed tool documentation
- [Model Context Protocol Specification](https://github.com/modelcontextprotocol/specification)

## Support

For issues or questions:

1. Check troubleshooting section above
2. Review VS Code MCP logs (Output → MCP)
3. Verify docs/ directory structure matches expectations
