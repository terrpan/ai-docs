---
title: Advanced Markdown Features
description: 'MDX components, custom styling, and advanced Docusaurus features'
sidebar_position: 999
category: Examples
tags:
  - advanced
  - mdx
  - components
  - customization
---

# Advanced Markdown Features

Explore advanced features available in AI-Docs using MDX and Docusaurus components.

## MDX Components

MDX allows you to use React components directly in markdown. For examples of Tabs, custom components, and interactive elements, see the [Docusaurus MDX documentation](https://docusaurus.io/docs/markdown-features/react).

### Admonitions

Highlight important information with styled callouts:

:::note
This is a **note** admonition with _markdown_ support.
:::

:::tip Pro Tip
Use admonitions to make key information stand out.
:::

:::info Did you know?
AI-Docs supports all standard Docusaurus admonition types.
:::

:::warning Heads Up
Be careful when modifying production configuration files.
:::

:::danger Critical
Never commit sensitive credentials to git repositories!
:::

**Source code**:

```markdown
:::note
This is a **note** admonition with _markdown_ support.
:::

:::tip Pro Tip
Use admonitions to make key information stand out.
:::

:::info Did you know?
AI-Docs supports all standard Docusaurus admonition types.
:::

:::warning Heads Up
Be careful when modifying production configuration files.
:::

:::danger Critical
Never commit sensitive credentials to git repositories!
:::
```

### Custom Admonition Titles

:::note Custom Title
You can override the default admonition title.
:::

```markdown
:::note Custom Title
You can override the default admonition title.
:::
```

## Code Block Features

### Line Highlighting

Highlight specific lines to focus attention:

```typescript {2,5-7}
function calculateTotal(items: Item[]): number {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0); // highlighted
  const tax = subtotal * 0.08;
  const shipping = 5.99;
  const total = subtotal + tax + shipping; // highlighted
  console.log(`Total: $${total.toFixed(2)}`); // highlighted
  return total; // highlighted
}
```

**Source**:

````markdown
```typescript {2,5-7}
function calculateTotal(items: Item[]): number {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const tax = subtotal * 0.08;
  const shipping = 5.99;
  const total = subtotal + tax + shipping;
  console.log(`Total: $${total.toFixed(2)}`);
  return total;
}
```
````

### Line Numbers

Show line numbers for reference:

```typescript showLineNumbers
interface Article {
  slug: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  date: string;
}

function findArticle(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}
```

**Source**:

````markdown
```typescript showLineNumbers
interface Article {
  slug: string;
  title: string;
  content: string;
}
```
````

### Code Block Title

Add descriptive titles to code blocks:

```typescript title="mcp-server/src/types/article.ts"
export interface Article {
  slug: string;
  title: string;
  content: string;
  description: string;
  category: string;
  tags: string[];
  date: string;
  lastModified: string;
  path: string;
}
```

**Source**:

````markdown
```typescript title="mcp-server/src/types/article.ts"
export interface Article {
  slug: string;
  title: string;
  content: string;
}
```
````

### Multiple Features Combined

```typescript title="utils/search.ts" showLineNumbers {4-6,10}
interface SearchResult {
  article: Article;
  relevance: number;
  matchType: "title" | "description" | "content" | "tag"; // highlighted
  snippet: string; // highlighted
} // highlighted

function search(query: string): SearchResult[] {
  const results: SearchResult[] = [];
  const lowerQuery = query.toLowerCase(); // highlighted

  for (const article of articles) {
    const relevance = calculateRelevance(article, lowerQuery);
    if (relevance > 0) {
      results.push({ article, relevance });
    }
  }

  return results.sort((a, b) => b.relevance - a.relevance);
}
```

## Interactive Elements

### Details/Summary (Collapsible)

<details>
  <summary>Click to expand advanced configuration</summary>

```typescript
const config = {
  title: "AI-Docs",
  tagline: "Advanced wiki platform",
  url: "https://ai-docs.example.com",
  baseUrl: "/",
  themeConfig: {
    navbar: {
      hideOnScroll: true,
    },
    colorMode: {
      defaultMode: "dark",
      respectPrefersColorScheme: true,
    },
  },
};
```

</details>

**Source**:

```markdown
<details>
  <summary>Click to expand</summary>

Your content here...

</details>
```

## Tables

### Basic Table

| Feature         | Status      | Priority |
| --------------- | ----------- | -------- |
| Markdown Wiki   | ✅ Complete | P1       |
| MCP Integration | ✅ Complete | P4       |
| Search          | ✅ Complete | P3       |
| Git Workflow    | ✅ Complete | P2       |

### Aligned Columns

| Left Aligned | Center Aligned | Right Aligned |
| :----------- | :------------: | ------------: |
| Left         |     Center     |         Right |
| Text         |      Text      |          Text |
| 123          |      456       |           789 |

**Source**:

```markdown
| Left Aligned | Center Aligned | Right Aligned |
| :----------- | :------------: | ------------: |
| Left         |     Center     |         Right |
```

## Math Equations

Math equations require additional Docusaurus plugins. See the [Docusaurus Math Equations documentation](https://docusaurus.io/docs/markdown-features/math-equations) for setup instructions.

## Mermaid Diagrams

```mermaid
graph TD
    A[User Request] --> B{MCP Server}
    B --> C[Search Index]
    B --> D[File Reader]
    C --> E[Return Results]
    D --> E
    E --> F[Display in VS Code]
```

**Source**:

````markdown
```mermaid
graph TD
    A[User Request] --> B{MCP Server}
    B --> C[Search Index]
    B --> D[File Reader]
```
````

## Embedded Content

### YouTube Videos

```markdown
[![Video Title](https://img.youtube.com/vi/VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=VIDEO_ID)
```

### GitHub Gists

```markdown
<script src="https://gist.github.com/username/gist-id.js"></script>
```

## Custom Styling

### Inline HTML

Use HTML for advanced styling:

<div style={{
  backgroundColor: '#1e2a3a',
  padding: '20px',
  borderRadius: '8px',
  color: '#ffffff',
  marginBottom: '16px'
}}>
  <h3 style={{marginTop: 0}}>Custom Styled Container</h3>
  <p>You can use inline styles or CSS classes for custom formatting.</p>
</div>

**Source**:

```markdown
<div style={{
  backgroundColor: '#1e2a3a',
  padding: '20px',
  borderRadius: '8px',
  color: '#ffffff'
}}>
  <h3>Custom Styled Container</h3>
  <p>Custom content here.</p>
</div>
```

## Lists

### Task Lists

- [x] Complete Phase 1: Setup
- [x] Complete Phase 2: Foundation
- [x] Complete Phase 3: User Story 1
- [ ] Add more documentation
- [ ] Configure CI/CD

**Source**:

```markdown
- [x] Completed task
- [ ] Pending task
```

### Definition Lists

Term 1
: Definition for term 1

Term 2
: Definition for term 2
: Can have multiple definitions

**Source**:

```markdown
Term 1
: Definition for term 1

Term 2
: Definition for term 2
```

## Footnotes

Here's a statement that needs a citation[^1].

Another statement with a longer footnote[^bignote].

[^1]: This is a simple footnote.
[^bignote]: This is a longer footnote with multiple paragraphs.

    You can include code blocks:

    ```js
    const example = "in footnotes";
    ```

**Source**:

```markdown
Statement with citation[^1].

[^1]: This is a footnote.
```

## Images

### Basic Image

![AI-Docs Logo](/img/logo.svg)

### Themed Images

You can show different images for light/dark mode using special URL fragments. See the [Docusaurus Themed Images documentation](https://docusaurus.io/docs/markdown-features/assets#themed-images) for details.

### Image with Link

[![Clickable Image](/img/logo.svg)](https://docusaurus.io)

## Keyboard Keys

Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to copy.

Use <kbd>⌘</kbd> + <kbd>V</kbd> on Mac.

**Source**:

```markdown
Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to copy.
```

## Emoji

You can use emoji directly: 🎉 🚀 ✅ 📝 🔍

Or use emoji codes: :rocket: :tada: :memo:

## Front Matter Features

### Hide Table of Contents

```yaml
---
title: My Page
hide_table_of_contents: true
---
```

### Custom Edit URL

```yaml
---
title: My Page
custom_edit_url: https://github.com/user/repo/edit/main/docs/page.md
---
```

### Pagination

```yaml
---
title: My Page
pagination_next: null
pagination_prev: guides/intro
---
```

## Best Practices

### Do's

✅ Use admonitions for important information
✅ Add code block titles for clarity
✅ Highlight relevant code lines
✅ Use tabs for multi-option instructions
✅ Include collapsible sections for optional content
✅ Add alt text to all images
✅ Use tables for structured data
✅ Include inline code for technical terms

### Don'ts

❌ Don't overuse custom HTML (prefer markdown)
❌ Don't nest tabs inside tabs (confusing)
❌ Don't use too many admonitions (loses impact)
❌ Don't forget to test MDX components locally
❌ Don't use large images without optimization
❌ Don't hardcode absolute URLs for internal links

## Performance Tips

1. **Lazy Load Images**: Use `loading="lazy"` attribute
2. **Optimize Images**: Compress before adding to `static/img/`
3. **Minimize Custom Components**: More complexity = slower builds
4. **Use Static Assets**: Avoid dynamic content where possible
5. **Test Build Times**: Run `pnpm build` regularly

## Troubleshooting

### MDX Parse Errors

If you see "Could not parse expression", check:

- Matching opening/closing tags
- Proper import statements
- Valid JSX syntax

### Component Not Found

Ensure imports are correct:

```markdown
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

### Styling Issues

Check:

- Valid CSS syntax in inline styles
- No conflicting class names
- Dark mode compatibility

## Resources

- [MDX Documentation](https://mdxjs.com/)
- [Docusaurus Markdown Features](https://docusaurus.io/docs/markdown-features)
- [React Components](https://react.dev/learn)
- [Mermaid Diagrams](https://mermaid.js.org/)

---

**Related**:

- [Writing Markdown](/wiki-docs/writing-markdown.md)
- [Docusaurus Reference](/wiki-docs/docusaurus.md)
- [Basic Page Example](./basic-page)
