---
title: Search Tips
description: How to search effectively in AI-Docs
sidebar_position: 5
category: Wiki Docs
tags: [search, tips, help]
---

# Search Tips

Learn how to search effectively and find the information you need quickly.

## Using the Search Box

The search box is located in the top navigation bar. Click it or press `/` to start searching.

### Basic Search

Simply type your search terms:

- **Single word**: `docker` - finds all pages mentioning Docker
- **Multiple words**: `install docker` - finds pages with both terms
- **Phrases**: Use quotes for exact phrases (if supported by search engine)

### Search Behavior

The search feature:

- **Searches titles and content** - Page titles are weighted higher
- **Case insensitive** - `Docker` and `docker` return the same results
- **Partial matching** - Typing `install` will match `installation`, `installed`, etc.
- **Real-time results** - Results appear as you type

## Search Results

### Understanding Results

Each search result shows:

- **Page title** - The main heading of the page
- **Category** - Which section the page belongs to
- **Snippet** - Preview of matching content with search terms highlighted
- **Breadcrumb** - Path to the page (e.g., Getting Started > Installation)

### Result Ranking

Results are ranked by relevance:

1. **Title matches** - Pages with search terms in the title appear first
2. **Heading matches** - Pages with terms in section headings rank high
3. **Content matches** - General content matches appear after title/heading matches
4. **Frequency** - Pages mentioning the term more often rank higher

## Search Tips

### Finding Specific Topics

**For setup instructions:**

- Search: `install`, `setup`, `quickstart`, `getting started`

**For how-to guides:**

- Search: `how to`, `guide`, `tutorial`, `writing`

**For configuration:**

- Search: `config`, `settings`, `customize`, `options`

**For reference:**

- Search: `reference`, `api`, `tools`, `commands`

### Refining Your Search

**Be specific:**

- ❌ Too broad: `docker`
- ✅ Better: `docker installation`
- ✅ Even better: `docker compose setup`

**Use key terms:**

- Instead of: "How do I set up the wiki?"
- Search: `setup wiki installation`

**Try synonyms:**

- If `config` doesn't work, try `configuration` or `settings`
- If `setup` doesn't work, try `install` or `getting started`

### Common Searches

Here are some frequently searched terms:

| What you need             | Search for                         |
| ------------------------- | ---------------------------------- |
| Installation instructions | `install`, `setup`, `docker`       |
| Markdown syntax help      | `markdown`, `writing`, `syntax`    |
| Configuration options     | `config`, `docusaurus`, `settings` |
| Creating content          | `create`, `page`, `frontmatter`    |
| Categories and tags       | `category`, `tags`, `organization` |
| MCP integration           | `mcp`, `copilot`, `vscode`         |

## Search Shortcuts

### Keyboard Navigation

When search is open:

- **`/`** - Open search (from anywhere on the site)
- **`Escape`** - Close search
- **`Up/Down arrows`** - Navigate through results
- **`Enter`** - Go to selected result

### Quick Access

The search box remembers your recent searches (in browser session):

- Click the search box to see recent searches
- Press up arrow to cycle through previous searches
- Clear recent searches by closing and reopening your browser

## No Results?

If your search returns no results:

### Try These Steps

1. **Check spelling** - Make sure words are spelled correctly
2. **Use fewer words** - Start with one or two key terms
3. **Try alternatives** - Use synonyms or related terms
4. **Browse categories** - Use the sidebar navigation instead
5. **Check what's indexed** - New pages may take time to appear in search

### Common Issues

**"I know this page exists but can't find it"**

- The page might be very new (search index updates on site rebuild)
- Try browsing the sidebar instead
- Check if you're searching for the exact title

**"Search returns too many results"**

- Add more specific terms to narrow results
- Include category names: `guides markdown` instead of just `markdown`

**"Results don't seem relevant"**

- The search ranks by keyword frequency
- Try different terms that better describe what you need

## Search Scope

The search covers:

- ✅ All page titles
- ✅ All page content
- ✅ Section headings (H2, H3, etc.)
- ✅ Code block comments
- ❌ Code itself (not indexed)
- ❌ File names (use titles instead)

## Examples

### Example 1: Finding Installation Instructions

**Search:** `docker install`

**Results will include:**

- Getting Started > Installation (exact match in title)
- Guides > Docker Deployment (related content)
- Reference > Configuration (Docker-related settings)

### Example 2: Learning Markdown Syntax

**Search:** `markdown syntax`

**Results will include:**

- Guides > Writing Markdown (primary resource)
- Examples > Basic Page (shows markdown in practice)
- Getting Started > Quick Start (mentions markdown basics)

### Example 3: MCP Integration

**Search:** `mcp copilot`

**Results will include:**

- Guides > MCP Setup (setup instructions)
- Reference > MCP Tools (tool documentation)
- Getting Started > Quick Start (mentions MCP features)

## Best Practices

### Do's

- ✅ Start with broad terms, then refine
- ✅ Use terms that appear in titles and headings
- ✅ Try multiple search variations
- ✅ Use the sidebar for browsing if search doesn't help

### Don'ts

- ❌ Don't search for entire sentences
- ❌ Don't use special characters (!, ?, #, etc.)
- ❌ Don't expect search to understand questions
- ❌ Don't give up after one search - try synonyms

## Search Index Updates

The search index is rebuilt when:

- The site is rebuilt with `pnpm build`
- Docker containers are restarted
- The production site is redeployed

**Note:** Changes to markdown files appear in search after the next site rebuild (typically within 30 seconds in development mode).

## Limitations

Current search limitations:

- **No fuzzy matching** - Exact word matching only (with stemming)
- **No wildcards** - Can't use `*` or `?` in searches
- **No boolean operators** - Can't use AND, OR, NOT
- **No filters** - Can't filter by category, tag, or date
- **Language** - English only (no multi-language support yet)

## Future Enhancements

Planned search improvements:

- Advanced filters (by category, tag, date)
- Search result export
- Search analytics
- Related articles suggestions
- Search history across sessions

## Need Help?

If search isn't working:

1. Check the [Installation Guide](/getting-started/installation.md) - Make sure the site is properly set up
2. Try the sidebar - Browse categories manually
3. Check [Configuration](/wiki-docs/configuration.md) - Verify search is enabled
4. Report issues - Contact your site administrator

## Related Resources

- [Writing Markdown](./writing-markdown) - Content creation guide
- [Categories and Tags](./categories-tags) - Content organization
- [Configuration Reference](/wiki-docs/configuration.md) - Site settings
