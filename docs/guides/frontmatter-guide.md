---
title: Frontmatter Guide
description: Complete reference for YAML frontmatter fields used in AI-Docs wiki pages
category: Guides
tags: [frontmatter, metadata, yaml, reference]
date: 2025-11-14
---

# Frontmatter Guide

Frontmatter is the YAML metadata block at the top of each markdown file. It provides structured information about your page that's used for navigation, search, and display.

## What is Frontmatter?

Frontmatter is a block of YAML between triple-dashed lines (`---`) at the very beginning of a markdown file:

```markdown
---
title: My Page Title
description: A brief summary of the page content
category: Guides
tags: [example, tutorial]
date: 2025-11-14
---

# My Page Title

Your markdown content starts here...
```

## Required Fields

These fields **must** be present in every page:

### `title` (required)

The display title of your page.

**Type**: String  
**Usage**: Navigation menus, page headers, search results, browser tabs  
**Best Practices**:
- Keep it concise but descriptive (3-8 words)
- Use title case: "Getting Started with Docker"
- Make it searchable - include key terms users might search for
- Unique across pages when possible

**Examples**:
```yaml
title: Installation Guide
title: MCP Server Setup
title: Writing Markdown Pages
title: Docker Deployment Best Practices
```

**Common Mistakes**:
- ❌ Too vague: `title: Guide`
- ❌ Too long: `title: A Comprehensive Step-by-Step Guide to Installing and Configuring...`
- ✅ Just right: `title: Installation and Configuration`

### `description` (required)

A one-sentence summary of the page content.

**Type**: String  
**Usage**: Search result snippets, page previews, SEO meta tags  
**Best Practices**:
- One to two sentences maximum (10-20 words ideal)
- Focus on what the reader will learn or accomplish
- Include relevant keywords naturally
- Complete sentences with proper grammar

**Examples**:
```yaml
description: Learn how to install AI-Docs using Docker in under 5 minutes
description: Complete reference for all MCP server tools and their parameters
description: Step-by-step tutorial for creating and editing wiki pages via git
```

**Common Mistakes**:
- ❌ Too short: `description: Installation`
- ❌ Too long: `description: This comprehensive guide will walk you through every step...`
- ❌ No value: `description: This page is about installation` (obvious from title)
- ✅ Good: `description: Install and configure AI-Docs with Docker Compose`

### `category` (required)

The top-level section this page belongs to.

**Type**: String  
**Usage**: Navigation sidebar grouping, breadcrumbs, filtering  
**Valid Categories**:
- `Getting Started` - Introductory content, installation, quickstart
- `Guides` - How-to tutorials and step-by-step instructions
- `Reference` - API documentation, configuration options, technical specs
- `Examples` - Code samples, templates, demonstrations

**Examples**:
```yaml
category: Getting Started
category: Guides
category: Reference
category: Examples
```

**Best Practices**:
- Use exact capitalization shown above (categories are case-sensitive)
- Stick to the predefined categories for consistency
- If creating a new category, discuss with team first
- Each page should belong to exactly one category

**Common Mistakes**:
- ❌ Lowercase: `category: guides` (won't group correctly)
- ❌ Plural/singular inconsistency: `category: Guide` (should be `Guides`)
- ❌ Made-up category: `category: Tutorials` (not in sidebar config)
- ✅ Correct: `category: Guides`

### `tags` (required)

An array of keywords for discovery and filtering.

**Type**: Array of strings  
**Usage**: Search enhancement, related page discovery, topic filtering  
**Best Practices**:
- Include 3-5 tags per page (not too few, not too many)
- Use lowercase, kebab-case for multi-word tags
- Be specific but reusable across related pages
- Include both broad and specific terms

**Examples**:
```yaml
tags: [docker, installation, setup]
tags: [mcp, api, reference, tools]
tags: [markdown, syntax, writing, tutorial]
tags: [git, workflow, contributing, beginner]
```

**Common Tag Patterns**:

**Technology/Tool tags**:
- `docker`, `git`, `mcp`, `vscode`, `copilot`
- `docusaurus`, `markdown`, `yaml`

**Content type tags**:
- `tutorial`, `guide`, `reference`, `example`
- `quickstart`, `advanced`, `beginner`

**Topic/Feature tags**:
- `installation`, `configuration`, `deployment`
- `search`, `navigation`, `editing`
- `troubleshooting`, `optimization`, `security`

**Common Mistakes**:
- ❌ Too many: `tags: [docker, containers, containerization, deployment, devops, infrastructure, compose, dockerfile, images, volumes, networks]`
- ❌ Too few: `tags: [guide]`
- ❌ Inconsistent case: `tags: [Docker, Git, MCP]` (should be lowercase)
- ❌ Not reusable: `tags: [this-specific-page-only]`
- ✅ Good: `tags: [docker, deployment, beginner, tutorial]`

### `date` (required)

Publication or last update date.

**Type**: String in YYYY-MM-DD format  
**Usage**: Sort order, freshness indicators, changelog tracking  
**Best Practices**:
- Use ISO 8601 format: `YYYY-MM-DD`
- Update when making significant content changes
- Use current date for new pages
- Keep in sync with actual last modification

**Examples**:
```yaml
date: 2025-11-14
date: 2024-12-01
date: 2025-01-15
```

**Common Mistakes**:
- ❌ Wrong format: `date: 11/14/2025` (US format)
- ❌ Wrong format: `date: 14-11-2025` (European format)
- ❌ Wrong format: `date: Nov 14, 2025` (prose format)
- ❌ Future date: `date: 2026-01-01` (unless intentional scheduling)
- ✅ Correct: `date: 2025-11-14`

## Optional Fields

These fields are optional but can enhance your page:

### `slug` (optional)

Custom URL path for the page.

**Type**: String  
**Default**: Auto-generated from filename (`my-guide.md` → `/my-guide`)  
**Usage**: URL structure, permanent links  
**Best Practices**:
- Only specify if you need to override the default
- Use lowercase, kebab-case
- Keep it short and readable
- Avoid changing after publication (breaks links)

**Examples**:
```yaml
slug: /getting-started/install
slug: /guides/mcp
slug: /api/tools
```

**When to use**:
- Simplifying long filenames: `advanced-configuration-reference.md` → `slug: /config`
- Maintaining old URLs after file rename
- Creating readable URLs independent of file location

### `sidebar_label` (optional)

Custom label for the sidebar navigation.

**Type**: String  
**Default**: Uses `title` field  
**Usage**: Sidebar menu text  
**Best Practices**:
- Use when title is too long for sidebar
- Keep very short (1-4 words)
- Still descriptive enough to understand content

**Examples**:
```yaml
title: Advanced Docker Deployment Configuration
sidebar_label: Docker Deployment

title: Model Context Protocol Server Setup
sidebar_label: MCP Setup

title: API Reference - All Available Tools
sidebar_label: API Reference
```

### `sidebar_position` (optional)

Numeric order in the sidebar.

**Type**: Number  
**Default**: Alphabetical order  
**Usage**: Manual control of page order in navigation  
**Best Practices**:
- Use multiples of 10 (10, 20, 30) to allow easy insertion later
- Lower numbers appear first
- Only specify when order matters (tutorials, sequential guides)

**Examples**:
```yaml
# intro.md
sidebar_position: 10

# installation.md
sidebar_position: 20

# quickstart.md
sidebar_position: 30
```

### `keywords` (optional)

Additional search keywords.

**Type**: Array of strings  
**Usage**: Search engine optimization, enhanced search matching  
**Best Practices**:
- Include synonyms and alternate terms users might search
- Don't duplicate title/description words excessively
- Include abbreviations, acronyms, common misspellings

**Examples**:
```yaml
keywords: [k8s, kubernetes, container orchestration]
keywords: [VS Code, Visual Studio Code, IDE, editor]
keywords: [CI/CD, continuous integration, continuous deployment, pipeline]
```

### `image` (optional)

Featured image for the page.

**Type**: String (path to image file)  
**Usage**: Social media previews, page headers, card displays  
**Best Practices**:
- Use relative path from `static/` directory
- Optimal size: 1200x630px for social sharing
- Use descriptive filenames

**Examples**:
```yaml
image: /img/guides/docker-setup.png
image: /img/screenshots/mcp-integration.jpg
```

### `draft` (optional)

Mark page as draft (not published).

**Type**: Boolean  
**Default**: `false`  
**Usage**: Hide pages from production builds  
**Best Practices**:
- Use for work-in-progress content
- Pages with `draft: true` won't appear in production
- Still visible in development mode

**Examples**:
```yaml
draft: true   # Page hidden in production
draft: false  # Page visible (same as omitting field)
```

## Complete Examples

### Minimal Valid Page

The absolute minimum required fields:

```markdown
---
title: Quick Example
description: A minimal page with only required fields
category: Examples
tags: [example, minimal]
date: 2025-11-14
---

# Quick Example

Your content here.
```

### Fully Specified Page

A page using all available fields:

```markdown
---
title: Advanced Docker Deployment Strategies
description: Learn how to deploy AI-Docs using advanced Docker Compose configurations
category: Guides
tags: [docker, deployment, advanced, production]
date: 2025-11-14
slug: /deploy/docker-advanced
sidebar_label: Docker Deployment
sidebar_position: 50
keywords: [containers, compose, orchestration, production deployment]
image: /img/guides/docker-architecture.png
draft: false
---

# Advanced Docker Deployment Strategies

Your content here.
```

### Guide Template

Typical frontmatter for a how-to guide:

```markdown
---
title: How to Configure Search
description: Step-by-step guide to configuring and customizing the wiki search functionality
category: Guides
tags: [search, configuration, tutorial]
date: 2025-11-14
sidebar_position: 40
---

# How to Configure Search

Your tutorial content here.
```

### Reference Page Template

Typical frontmatter for API/configuration reference:

```markdown
---
title: Configuration Reference
description: Complete reference for all docusaurus.config.ts configuration options
category: Reference
tags: [configuration, reference, api, advanced]
date: 2025-11-14
keywords: [config, settings, options, parameters]
---

# Configuration Reference

Your reference documentation here.
```

## Validation Rules

Docusaurus will validate your frontmatter:

### ✅ Valid Frontmatter

```yaml
---
title: My Page
description: This is valid
category: Guides
tags: [example]
date: 2025-11-14
---
```

### ❌ Invalid Frontmatter

**Missing required field**:
```yaml
---
title: My Page
# Missing description, category, tags, date
---
```
**Result**: Build error or page won't render correctly

**Malformed YAML**:
```yaml
---
title: "Unclosed quote
description: Missing end quote causes parse error
category: Guides
---
```
**Result**: YAML parse error, build fails

**Invalid date format**:
```yaml
---
title: My Page
description: Description
category: Guides
tags: [example]
date: 11/14/2025  # Wrong format
---
```
**Result**: May work but causes sorting/display issues

**Wrong type for tags**:
```yaml
---
title: My Page
description: Description
category: Guides
tags: example  # Should be array: [example]
date: 2025-11-14
---
```
**Result**: Tags won't display correctly

## Best Practices Summary

### Do's ✅

- **Include all required fields** in every page
- **Write descriptive titles** that are searchable and clear
- **Keep descriptions concise** - one to two sentences
- **Use standard categories** consistently across the wiki
- **Choose 3-5 relevant tags** that help users discover content
- **Update dates** when making significant content changes
- **Validate YAML syntax** before committing (use a YAML validator)
- **Use the page template** to ensure proper structure

### Don'ts ❌

- **Don't skip required fields** - pages won't render correctly
- **Don't use custom categories** without team discussion
- **Don't overuse tags** - too many dilutes their value
- **Don't use inconsistent capitalization** in categories
- **Don't forget to update dates** when editing content
- **Don't break YAML syntax** - use quotes for special characters
- **Don't make up new field names** - stick to documented fields

## Troubleshooting

### Page Not Appearing in Navigation

**Possible causes**:
1. Missing required frontmatter fields
2. Category name doesn't match sidebar configuration
3. File not in `docs/` directory
4. YAML parse error

**Solution**: Validate frontmatter has all required fields with correct values.

### Search Not Finding Page

**Possible causes**:
1. Missing `title` or `description`
2. Empty page content
3. Search index needs rebuild
4. Page marked as `draft: true`

**Solution**: Ensure title and description are present, rebuild the site.

### Sidebar Shows Wrong Title

**Possible causes**:
1. Very long title overflows sidebar
2. Special characters in title not rendering

**Solution**: Add `sidebar_label` field with shorter version of title.

### Build Fails with YAML Error

**Possible causes**:
1. Unclosed quotes in string values
2. Invalid indentation (YAML is whitespace-sensitive)
3. Special characters not escaped
4. Array syntax wrong: `tags: example` instead of `tags: [example]`

**Solution**: Use a YAML validator, check syntax carefully, use quotes for strings with special characters.

## Tools and Validation

### Online YAML Validators

Validate your frontmatter before committing:
- **YAML Lint**: https://www.yamllint.com/
- **Code Beautify**: https://codebeautify.org/yaml-validator

Copy just the frontmatter block (including the `---` delimiters) to validate.

### VS Code Extensions

Helpful extensions for working with frontmatter:
- **YAML** by Red Hat - Syntax validation and autocomplete
- **Markdown All in One** - Preview with frontmatter rendering
- **Front Matter CMS** - Visual editor for frontmatter fields

### Command Line Validation

Check frontmatter during development:

```bash
# Validate all markdown files have required frontmatter
grep -L "^title:" docs/**/*.md
grep -L "^description:" docs/**/*.md
grep -L "^category:" docs/**/*.md

# Look for common YAML errors
yamllint docs/**/*.md
```

## Related Documentation

- [Git Workflow](./git-workflow.md) - How to create and edit pages
- [Writing Markdown](./writing-markdown.md) - Markdown syntax guide
- [Categories and Tags](./categories-tags.md) - Content organization strategies
- [Page Template](../_templates/page-template.md) - Complete page template

## Summary

Frontmatter provides essential metadata for every wiki page:

**Required fields**:
- `title` - Display name
- `description` - One-sentence summary
- `category` - Top-level section
- `tags` - Discovery keywords (3-5 tags)
- `date` - Publication date (YYYY-MM-DD)

**Optional fields**:
- `slug` - Custom URL
- `sidebar_label` - Short navigation label
- `sidebar_position` - Manual ordering
- `keywords` - Additional search terms
- `image` - Featured image
- `draft` - Hide from production

Properly formatted frontmatter ensures your pages are discoverable, well-organized, and display correctly throughout the wiki.
