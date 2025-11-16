---
title: Writing Markdown
description: Complete guide to markdown syntax for AI-Docs
sidebar_position: 1
category: Wiki Docs
tags: [markdown, syntax, writing]
---

# Writing Markdown

Learn markdown syntax for writing great documentation.

## Frontmatter

Every markdown file should start with frontmatter containing title, description, sidebar_position, category, tags, and date.

## Text Formatting

### Basic Formatting

- **Bold text** - Use double asterisks or underscores
- _Italic text_ - Use single asterisks or underscores
- `Inline code` - Use backticks
- ~~Strikethrough~~ - Use double tildes

### Headings

Use hash symbols for headings from H1 to H4.

Use H1 for the page title (one per page) and H2-H4 for sections.

## Lists

### Unordered Lists

Use hyphens or asterisks for bullet points. Indent for nested items.

### Ordered Lists

Use numbers followed by periods.

## Links

Internal links use relative paths. External links use full URLs.

## Images

Place images in the static/img directory and reference them with alt text.

## Code Examples

### Inline Code

Use backticks for inline code.

### Code Blocks with Syntax Highlighting

Use triple backticks with language identifier for TypeScript, Python, Bash, and other languages.

## Tables

Use pipes and hyphens for tables with headers and rows.

## Blockquotes

Use angle brackets for quoted text.

## Admonitions

Docusaurus supports special note boxes for note, tip, info, caution, and danger.

## Best Practices

1. **One topic per page**: Keep pages focused
2. **Use descriptive headings**: Help readers scan
3. **Add frontmatter**: Enables search and organization
4. **Link related content**: Help navigation
5. **Use code blocks**: Better than inline for multi-line code
6. **Alt text for images**: Accessibility and SEO
7. **Preview before commit**: Test with pnpm start

## Common Mistakes

- Forgetting frontmatter (pages won't appear correctly)
- Broken relative links (test navigation)
- Missing code language in blocks (no syntax highlighting)
- Too many H1 headers (use only one per page)
- Images in wrong location (must be in static/)

## Resources

- Markdown Guide
- Docusaurus Markdown Features
- MDX Format
