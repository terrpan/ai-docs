---
title: MCP Tools Reference
description: Complete reference for AI-Docs MCP server tools
sidebar_position: 4
category: Reference
tags: [mcp, api, reference, tools]
---

# MCP Tools Reference

Complete reference documentation for the AI-Docs MCP server tools.

## Overview

The AI-Docs MCP server provides 5 tools for accessing wiki content through the Model Context Protocol. These tools are automatically invoked by GitHub Copilot or other MCP clients when you ask questions about your documentation.

## Tool: get_article

Fetch a single wiki article by slug or title.

### Parameters

| Parameter    | Type   | Required | Description                                                               |
| ------------ | ------ | -------- | ------------------------------------------------------------------------- |
| `identifier` | string | Yes      | Article slug (e.g., "getting-started") or title (e.g., "Getting Started") |

### Returns

```typescript
{
  success: boolean;
  data?: {
    slug: string;           // URL-friendly identifier
    title: string;          // Display title
    content: string;        // Full markdown content
    description?: string;   // Brief summary
    category: string;       // Primary category
    tags: string[];         // Keywords
    date: string;           // ISO date
    lastModified: string;   // ISO date
    path: string;           // Relative file path
  };
  error?: string;          // Error message if success=false
}
```

### Examples

**By slug:**

```json
{
  "tool": "get_article",
  "arguments": {
    "identifier": "installation"
  }
}
```

**By title:**

```json
{
  "tool": "get_article",
  "arguments": {
    "identifier": "Getting Started"
  }
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "slug": "installation",
    "title": "Installation Guide",
    "content": "# Installation\n\n## Prerequisites...",
    "description": "Learn how to install AI-Docs",
    "category": "Getting Started",
    "tags": ["installation", "setup", "docker"],
    "date": "2025-11-14T00:00:00Z",
    "lastModified": "2025-11-14T10:30:00Z",
    "path": "getting-started/installation.md"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Article not found: nonexistent-page"
}
```

### Usage Tips

- **Flexible matching**: Works with slugs, titles, or partial matches
- **Case-insensitive**: "getting started" matches "Getting Started"
- **Returns full content**: Includes complete markdown with frontmatter parsed

### Common Use Cases

- Fetching specific documentation pages
- Getting article metadata
- Retrieving full content for detailed questions

---

## Tool: list_articles

List all available wiki articles with optional filtering and pagination.

### Parameters

| Parameter  | Type   | Required | Default | Description         |
| ---------- | ------ | -------- | ------- | ------------------- |
| `category` | string | No       | -       | Filter by category  |
| `tag`      | string | No       | -       | Filter by tag       |
| `limit`    | number | No       | 50      | Max results (1-100) |
| `offset`   | number | No       | 0       | Pagination offset   |

### Returns

```typescript
{
  success: boolean;
  data?: {
    articles: Array<{
      slug: string;
      title: string;
      description?: string;
      category: string;
      tags: string[];
      date: string;
      lastModified: string;
      // Note: content field omitted for performance
    }>;
    total: number;        // Total matching articles
    hasMore: boolean;     // More results available
  };
  error?: string;
}
```

### Examples

**List all articles:**

```json
{
  "tool": "list_articles",
  "arguments": {}
}
```

**Filter by category:**

```json
{
  "tool": "list_articles",
  "arguments": {
    "category": "Getting Started",
    "limit": 10
  }
}
```

**Filter by tag:**

```json
{
  "tool": "list_articles",
  "arguments": {
    "tag": "docker",
    "limit": 20
  }
}
```

**Pagination:**

```json
{
  "tool": "list_articles",
  "arguments": {
    "limit": 10,
    "offset": 10
  }
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "articles": [
      {
        "slug": "installation",
        "title": "Installation Guide",
        "description": "Learn how to install AI-Docs",
        "category": "Getting Started",
        "tags": ["installation", "setup"],
        "date": "2025-11-14T00:00:00Z",
        "lastModified": "2025-11-14T10:30:00Z"
      }
    ],
    "total": 1,
    "hasMore": false
  }
}
```

### Usage Tips

- **Content excluded**: Article list doesn't include full content for performance
- **Sorted by date**: Results sorted newest first
- **Combined filters**: Can filter by both category AND tag
- **Pagination**: Use `offset` for next page (`offset = limit * page_number`)

### Common Use Cases

- Browsing articles in a category
- Finding all articles with a specific tag
- Getting overview of available documentation
- Building navigation or table of contents

---

## Tool: search_articles

Search across all wiki articles using full-text matching with relevance ranking.

### Parameters

| Parameter    | Type     | Required | Default | Description                  |
| ------------ | -------- | -------- | ------- | ---------------------------- |
| `query`      | string   | Yes      | -       | Search query (min 2 chars)   |
| `maxResults` | number   | No       | 10      | Max results (1-50)           |
| `categories` | string[] | No       | -       | Limit to specific categories |

### Returns

```typescript
{
  success: boolean;
  data?: {
    results: Array<{
      slug: string;
      title: string;
      snippet: string;      // Excerpt with matched content
      relevance: number;    // Score 0-1
      matchType: 'title' | 'description' | 'content' | 'tag';
      category: string;
      tags: string[];
    }>;
    query: string;          // Echo of original query
    totalResults: number;
  };
  error?: string;
}
```

### Examples

**Basic search:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "docker installation"
  }
}
```

**Limited results:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "configuration",
    "maxResults": 5
  }
}
```

**Category-specific search:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "setup",
    "categories": ["Getting Started", "Guides"]
  }
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "slug": "docker-deploy",
        "title": "Docker Deployment",
        "snippet": "...Learn how to deploy using Docker containers...",
        "relevance": 0.92,
        "matchType": "title",
        "category": "Guides",
        "tags": ["docker", "deployment"]
      }
    ],
    "query": "docker deployment",
    "totalResults": 1
  }
}
```

### Relevance Scoring

Results are ranked by relevance score (0-1):

| Match Type        | Weight | Description          |
| ----------------- | ------ | -------------------- |
| Title match       | 1.0    | Query found in title |
| Description match | 0.5    | Query in description |
| Tag match         | 0.3    | Query matches tag    |
| Content match     | 0.2    | Query in body text   |

**Multiple term matching:** Each term is scored independently and summed.

### Usage Tips

- **Multi-word queries**: "docker setup" searches for both terms
- **Partial matching**: "install" matches "installation", "installed"
- **Case-insensitive**: All searches are case-insensitive
- **Snippet extraction**: Shows relevant excerpt from matched content

### Common Use Cases

- Finding relevant documentation
- Answering "how do I..." questions
- Discovering related articles
- Topic exploration

---

## Tool: get_categories

Get all available categories with article counts.

### Parameters

None required.

### Returns

```typescript
{
  success: boolean;
  data?: {
    categories: Array<{
      name: string;         // Display name
      slug: string;         // URL-safe version
      articleCount: number; // Number of articles
      description?: string; // Optional description
    }>;
  };
  error?: string;
}
```

### Example

```json
{
  "tool": "get_categories",
  "arguments": {}
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "name": "Getting Started",
        "slug": "getting-started",
        "articleCount": 3
      },
      {
        "name": "Guides",
        "slug": "guides",
        "articleCount": 5
      },
      {
        "name": "Reference",
        "slug": "reference",
        "articleCount": 2
      }
    ]
  }
}
```

### Usage Tips

- **Sorted alphabetically**: Categories sorted by name
- **Article counts**: Shows how many articles in each category
- **Dynamic**: Updates automatically as articles are added

### Common Use Cases

- Displaying navigation structure
- Understanding documentation organization
- Filtering articles by category
- Building category-based menus

---

## Tool: get_tags

Get all available tags with article counts.

### Parameters

| Parameter  | Type   | Required | Default | Description                   |
| ---------- | ------ | -------- | ------- | ----------------------------- |
| `minCount` | number | No       | 1       | Minimum article count per tag |

### Returns

```typescript
{
  success: boolean;
  data?: {
    tags: Array<{
      name: string;   // Tag name
      slug: string;   // URL-safe version
      count: number;  // Number of articles
    }>;
  };
  error?: string;
}
```

### Examples

**All tags:**

```json
{
  "tool": "get_tags",
  "arguments": {}
}
```

**Popular tags only:**

```json
{
  "tool": "get_tags",
  "arguments": {
    "minCount": 3
  }
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "tags": [
      {
        "name": "docker",
        "slug": "docker",
        "count": 4
      },
      {
        "name": "typescript",
        "slug": "typescript",
        "count": 3
      },
      {
        "name": "beginner",
        "slug": "beginner",
        "count": 2
      }
    ]
  }
}
```

### Usage Tips

- **Sorted by count**: Tags sorted by popularity (most used first)
- **Filter by threshold**: Use `minCount` to show only popular tags
- **Tag cloud**: Use counts to generate weighted tag clouds

### Common Use Cases

- Discovering topics
- Building tag clouds
- Filtering articles by topic
- Understanding content themes

---

## Error Handling

All tools follow consistent error handling patterns.

### Common Error Codes

| Error                                         | Cause              | Solution                 |
| --------------------------------------------- | ------------------ | ------------------------ |
| `Article not found: [id]`                     | Invalid slug/title | Check article identifier |
| `Search query must be at least 2 characters`  | Query too short    | Provide longer query     |
| `Parameter "limit" must be between 1 and 100` | Invalid limit      | Use valid range          |
| `Parameter "identifier" is required`          | Missing parameter  | Provide identifier       |
| `Failed to fetch article: [error]`            | Server error       | Check server logs        |

### Error Response Format

```typescript
{
  success: false,
  error: string  // Human-readable error message
}
```

### Example Error

```json
{
  "success": false,
  "error": "Article not found: nonexistent-page"
}
```

---

## Performance Characteristics

| Operation         | Typical Time | Notes                         |
| ----------------- | ------------ | ----------------------------- |
| `get_article`     | < 1ms        | O(1) hash lookup              |
| `list_articles`   | < 10ms       | Sorted and filtered           |
| `search_articles` | < 50ms       | Full-text search with ranking |
| `get_categories`  | < 5ms        | Aggregated on demand          |
| `get_tags`        | < 5ms        | Aggregated on demand          |

**Index initialization:** ~100-200ms for 50 articles on server startup.

All tools meet success criteria SC-006 (< 5 seconds for article retrieval).

---

## Integration Examples

### Example 1: Fetching Setup Guide

**User asks Copilot:**

> "Show me how to install this project"

**Copilot uses:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "install setup"
  }
}
```

**Then:**

```json
{
  "tool": "get_article",
  "arguments": {
    "identifier": "installation"
  }
}
```

**Result:** Full installation guide displayed with step-by-step instructions.

### Example 2: Browsing Guides

**User asks Copilot:**

> "What guides are available?"

**Copilot uses:**

```json
{
  "tool": "list_articles",
  "arguments": {
    "category": "Guides"
  }
}
```

**Result:** List of all guide articles with descriptions.

### Example 3: Finding Docker Info

**User asks Copilot:**

> "How do I use Docker with this project?"

**Copilot uses:**

```json
{
  "tool": "search_articles",
  "arguments": {
    "query": "docker",
    "maxResults": 3
  }
}
```

**Result:** Top 3 Docker-related articles with relevant snippets.

---

## Best Practices

### For Content Creators

1. **Use descriptive titles**: Helps `get_article` matching
2. **Add frontmatter tags**: Improves `search_articles` relevance
3. **Write descriptions**: Shows in `list_articles` results
4. **Organize by category**: Makes `list_articles` filtering useful

### For MCP Clients

1. **Try `search_articles` first**: Best for natural language queries
2. **Use `get_article` for specifics**: When you know exact title/slug
3. **Leverage filters**: Use category/tag filters to narrow results
4. **Handle errors gracefully**: Check `success` field before using `data`

### For Users

1. **Be specific**: "Docker setup" better than "docker"
2. **Use category names**: "What's in Getting Started?"
3. **Ask follow-ups**: "Tell me more about that article"

---

## Related Documentation

- [MCP Setup Guide](/wiki-docs/mcp-setup) - How to configure GitHub Copilot MCP integration
- [Writing Markdown](/wiki-docs/writing-markdown.md) - Creating articles
- [Categories and Tags](/wiki-docs/categories-tags.md) - Organizing content
- [Model Context Protocol Spec](https://github.com/modelcontextprotocol/specification) - Official MCP docs

---

## Tool Summary

| Tool              | Purpose                | When to Use              |
| ----------------- | ---------------------- | ------------------------ |
| `get_article`     | Fetch specific article | Know exact title/slug    |
| `list_articles`   | Browse by category/tag | Exploring content        |
| `search_articles` | Full-text search       | Natural language queries |
| `get_categories`  | Get all categories     | Understanding structure  |
| `get_tags`        | Get all tags           | Discovering topics       |

All tools return JSON responses with consistent `success`, `data`, and `error` fields.
