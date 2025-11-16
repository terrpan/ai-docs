---
title: MCP Server Setup
description: How to integrate AI-Docs with VS Code and GitHub Copilot using Model Context Protocol
sidebar_position: 4
category: Guides
tags: [mcp, copilot, vscode, setup, integration]
---

# MCP Server Setup

Learn how to integrate AI-Docs with VS Code and GitHub Copilot using the Model Context Protocol (MCP) server.

## What is MCP?

Model Context Protocol (MCP) is a standard protocol for connecting AI assistants like GitHub Copilot to external data sources. The AI-Docs MCP server allows Copilot to:

- 🔍 Search your wiki documentation
- 📄 Fetch specific articles
- 📂 Browse categories and tags
- 💬 Answer questions about your docs

All without leaving VS Code!

## Prerequisites

Before you begin, ensure you have:

- ✅ VS Code installed
- ✅ GitHub Copilot extension installed and activated
- ✅ Node.js 20 or later installed
- ✅ AI-Docs repository cloned locally

## Step 1: Build the MCP Server

First, build the MCP server from the repository:

```bash
cd /path/to/ai-docs/mcp-server
pnpm install
pnpm build
```

This compiles the TypeScript code to JavaScript in the `dist/` directory.

**Verify the build:**

```bash
ls dist/index.js
# Should show: dist/index.js
```

## Step 2: Configure VS Code

Add the MCP server configuration to your VS Code settings.

### Option A: Workspace Settings (Recommended)

Create or edit `.vscode/settings.json` in your AI-Docs repository:

```json
{
  "github.copilot.chat.mcp.enabled": true,
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "command": "node",
      "args": ["${workspaceFolder}/mcp-server/dist/index.js"],
      "env": {}
    }
  }
}
```

This configuration uses `${workspaceFolder}` which automatically resolves to your workspace path.

### Option B: User Settings (Global)

Open VS Code settings (Cmd+, or Ctrl+,) and add:

```json
{
  "github.copilot.chat.mcp.enabled": true,
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "command": "node",
      "args": ["/absolute/path/to/ai-docs/mcp-server/dist/index.js"],
      "env": {}
    }
  }
}
```

**Important:** Replace `/absolute/path/to/ai-docs` with your actual repository path.

**To find your absolute path:**

```bash
cd /path/to/ai-docs
pwd
# Copy this path
```

## Step 3: Reload VS Code

After adding the configuration:

1. Open Command Palette (Cmd+Shift+P or Ctrl+Shift+P)
2. Run: **"Developer: Reload Window"**
3. Wait for VS Code to restart

## Step 4: Test the Integration

Open GitHub Copilot Chat and try these queries:

### Example 1: List Articles

```
What articles are available in the Getting Started category?
```

### Example 2: Fetch Specific Article

```
Show me the installation guide
```

### Example 3: Search Documentation

```
How do I set up Docker for this project?
```

### Example 4: Browse Tags

```
What tags are used in the documentation?
```

If the MCP server is working, Copilot will use the MCP tools to fetch real data from your wiki!

## Available MCP Tools

The AI-Docs MCP server provides 5 tools:

| Tool              | Purpose                       | Example Query                         |
| ----------------- | ----------------------------- | ------------------------------------- |
| `get_article`     | Fetch specific article        | "Show me the configuration reference" |
| `list_articles`   | List articles by category/tag | "List all guides"                     |
| `search_articles` | Full-text search              | "Search for docker setup"             |
| `get_categories`  | Get all categories            | "What categories exist?"              |
| `get_tags`        | Get all tags                  | "Show me all tags"                    |

See [MCP Tools Reference](/reference/mcp-tools.md) for detailed documentation.

## Verification Checklist

Use this checklist to verify your setup:

- [ ] MCP server builds without errors (`pnpm build`)
- [ ] `dist/index.js` file exists
- [ ] VS Code settings.json includes MCP configuration
- [ ] Path to `index.js` is absolute or uses `${workspaceFolder}`
- [ ] `github.copilot.chat.mcp.enabled` is `true`
- [ ] VS Code window reloaded after configuration
- [ ] GitHub Copilot Chat responds to queries about docs

## Troubleshooting

### MCP Tools Not Working

**Symptom:** Copilot doesn't use MCP tools, gives generic responses

**Possible causes:**

1. MCP not enabled in settings
2. Wrong path to `index.js`
3. VS Code not reloaded
4. Server build failed

**Solutions:**

```bash
# Verify build succeeded
cd mcp-server
pnpm build
ls dist/index.js

# Check VS Code settings
code .vscode/settings.json

# Reload VS Code
# Cmd+Shift+P → "Developer: Reload Window"
```

### Server Crashes on Startup

**Symptom:** VS Code Output shows "MCP server crashed"

**Check the logs:**

1. Open Output panel (View → Output)
2. Select "MCP" from dropdown
3. Look for error messages

**Common issues:**

- **"Cannot find module"**: Run `pnpm build` in mcp-server/
- **"ENOENT: no such file or directory"**: Check path in settings.json
- **"docs/ not found"**: Ensure running from correct directory

### No Articles Found

**Symptom:** MCP server starts but returns "No articles found"

**Solutions:**

1. Verify docs/ directory exists and contains .md files
2. Check markdown files have proper frontmatter
3. Restart MCP server (reload VS Code)

**Test manually:**

```bash
cd /path/to/ai-docs
ls docs/**/*.md
# Should list your markdown files
```

### Path Issues

**Symptom:** "Cannot find index.js" or "ENOENT" errors

**For workspace settings:**

```json
{
  "args": ["${workspaceFolder}/mcp-server/dist/index.js"]
}
```

**For user settings, get absolute path:**

```bash
cd /path/to/ai-docs/mcp-server
pwd
# Use this absolute path in settings
```

## Advanced Configuration

### Custom Environment Variables

Pass environment variables to the MCP server:

```json
{
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "env": {
        "DEBUG": "true",
        "DOCS_PATH": "/custom/docs/path"
      }
    }
  }
}
```

### Multiple MCP Servers

You can run multiple MCP servers simultaneously:

```json
{
  "github.copilot.chat.mcp.enabled": true,
  "github.copilot.chat.mcp.servers": {
    "ai-docs": {
      "command": "node",
      "args": ["/path/to/ai-docs/mcp-server/dist/index.js"]
    },
    "other-project": {
      "command": "node",
      "args": ["/path/to/other/mcp-server/dist/index.js"]
    }
  }
}
```

Copilot will automatically choose the appropriate server based on context.

## Using with Docker

If running AI-Docs in Docker, you can still use the MCP server locally:

1. Build the MCP server locally (not in Docker)
2. Configure VS Code to use local `dist/index.js`
3. The server reads docs/ from your local filesystem
4. No need to expose MCP server in Docker

The MCP server only needs to read the `docs/` directory, which is already on your filesystem.

## Best Practices

### Keep Server Updated

When docs/ content changes:

- MCP server indexes on startup
- Reload VS Code to re-index: Cmd+Shift+P → "Developer: Reload Window"

### Efficient Queries

Instead of asking Copilot to "search everything", be specific:

✅ **Good queries:**

- "Show me the Docker installation guide"
- "List articles tagged with 'beginner'"
- "What's in the Getting Started category?"

❌ **Less efficient:**

- "Tell me everything about this project"
- "What documentation exists?"

### Workspace vs User Settings

**Use workspace settings** (`.vscode/settings.json`) when:

- MCP server is project-specific
- Working in a team (can commit to git)
- Using `${workspaceFolder}` variable

**Use user settings** when:

- Want MCP server available in all projects
- Using absolute paths

## Integration Examples

### Example 1: Finding Setup Instructions

**You ask Copilot:**

```
How do I set up this project with Docker?
```

**Copilot uses MCP:**

1. Calls `search_articles` with query "docker setup"
2. Gets relevant articles
3. Reads installation.md content
4. Provides summarized answer with exact steps

### Example 2: Browsing Documentation

**You ask Copilot:**

```
What guides are available for beginners?
```

**Copilot uses MCP:**

1. Calls `list_articles` with tag filter "beginner"
2. Gets list of beginner-friendly articles
3. Presents organized list with descriptions

### Example 3: Fetching Reference

**You ask Copilot:**

```
Show me the configuration options
```

**Copilot uses MCP:**

1. Calls `get_article` with identifier "configuration"
2. Gets full configuration.md content
3. Presents formatted reference guide

## Next Steps

- ✅ MCP server is now connected to VS Code
- 📖 See [MCP Tools Reference](/reference/mcp-tools.md) for detailed tool documentation
- 🔧 Check [Configuration Reference](/wiki-docs/configuration.md) for advanced options
- 💡 Try asking Copilot questions about your documentation!

## Related Resources

- [MCP Tools Reference](/reference/mcp-tools.md) - Detailed tool documentation
- [Writing Markdown](/wiki-docs/writing-markdown) - How to create articles
- [Categories and Tags](/wiki-docs/categories-tags) - Organizing content
- [Model Context Protocol Spec](https://github.com/modelcontextprotocol/specification) - Official MCP documentation

## Feedback

Having issues with MCP setup? Common problems:

1. Check VS Code Output → MCP for error logs
2. Verify `pnpm build` succeeds
3. Ensure absolute path is correct
4. Try workspace settings with `${workspaceFolder}`

The MCP integration makes your wiki documentation instantly accessible from VS Code, helping you and your team stay productive without context switching!
