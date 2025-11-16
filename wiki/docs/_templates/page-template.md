---
title: Page Title Here
description: Brief one-sentence summary of what this page covers
sidebar_position: 999
category: Guides
tags:
  - keyword1
  - keyword2
  - keyword3
---

# Page Title Here

Brief introduction paragraph explaining what this page is about and what the reader will learn.

## Overview

Provide a high-level overview of the topic. What problem does this solve? Who is this for?

## Prerequisites

List any requirements or prior knowledge needed:

- Item 1
- Item 2
- Item 3

## Main Content Section

Break your content into logical sections with clear headings.

### Subsection 1

Detailed explanation with examples.

```bash
# Example command
command --option value
```

### Subsection 2

More detailed content.

**Key Points**:

- Important point 1
- Important point 2
- Important point 3

## Code Examples

Show practical examples when applicable:

```typescript
// Example TypeScript code
function example(): void {
  console.log("Hello, AI-Docs!");
}
```

```markdown
---
title: Example Frontmatter
description: Shows proper frontmatter structure
category: Examples
tags: [example, template]
date: 2025-11-14
---

# Example Content
```

## Common Use Cases

### Use Case 1: Scenario Name

Step-by-step instructions:

1. First step
2. Second step
3. Third step

**Result**: What you should see after completing these steps.

### Use Case 2: Another Scenario

More examples and use cases.

## Troubleshooting

### Issue 1: Problem Description

**Symptoms**: What the user sees when this happens.

**Cause**: Why this issue occurs.

**Solution**:

```bash
# Commands to fix the issue
fix-command --flag
```

### Issue 2: Another Problem

Continue with additional troubleshooting scenarios.

## Best Practices

List recommended approaches:

✅ **Do**:

- Best practice 1
- Best practice 2
- Best practice 3

❌ **Don't**:

- Anti-pattern 1
- Anti-pattern 2
- Anti-pattern 3

## Advanced Topics

Optional section for more advanced usage or edge cases.

### Advanced Feature 1

Detailed explanation for advanced users.

### Advanced Feature 2

More advanced content.

## Related Documentation

Link to related pages that readers might find helpful:

- [Related Page 1](./related-page-1)
- [Related Page 2](./related-page-2)
- [External Resource](https://example.com)

## Summary

Recap the key points covered in this page:

- Summary point 1
- Summary point 2
- Summary point 3

## Next Steps

Guide readers on what to do next:

1. Suggested next action
2. Another recommended step
3. Further reading

---

## Frontmatter Field Reference

Use this guide when filling out the frontmatter above:

### `title` (required)

- **Type**: String
- **Purpose**: Display title shown in navigation and browser tab
- **Best Practice**: 3-8 words, title case, descriptive
- **Example**: `Getting Started with Docker`

### `description` (required)

- **Type**: String
- **Purpose**: One-sentence summary for search results and previews
- **Best Practice**: 10-20 words, complete sentence, include key terms
- **Example**: `Learn how to deploy AI-Docs using Docker Compose in under 5 minutes`

### `category` (required)

- **Type**: String
- **Purpose**: Top-level section for navigation sidebar
- **Valid Values**: `Getting Started`, `Guides`, `Reference`, `Examples`
- **Best Practice**: Use exact capitalization, choose most appropriate section
- **Example**: `Guides`

### `tags` (required)

- **Type**: Array of strings
- **Purpose**: Keywords for search and discovery
- **Best Practice**: 3-5 tags, lowercase, reuse common tags across pages
- **Example**: `[docker, deployment, tutorial, beginner]`

### `date` (required)

- **Type**: String (YYYY-MM-DD format)
- **Purpose**: Publication or last update date
- **Best Practice**: Use ISO format, update when making significant changes
- **Example**: `2025-11-14`

### `slug` (optional)

- **Type**: String
- **Purpose**: Custom URL path (overrides filename-based URL)
- **Best Practice**: Only use if you need specific URL structure
- **Example**: `slug: /deploy/docker`

### `sidebar_label` (optional)

- **Type**: String
- **Purpose**: Shorter label for sidebar (if title is too long)
- **Best Practice**: 1-4 words, still descriptive
- **Example**: `sidebar_label: Docker Setup`

### `sidebar_position` (optional)

- **Type**: Number
- **Purpose**: Control page order in sidebar
- **Best Practice**: Use multiples of 10 (10, 20, 30) for easy reordering
- **Example**: `sidebar_position: 20`

### `draft` (optional)

- **Type**: Boolean
- **Purpose**: Hide page from production builds
- **Best Practice**: Set to `true` for work-in-progress content
- **Example**: `draft: true`

---

## Markdown Syntax Quick Reference

### Headings

```markdown
# H1 - Page Title (use once at top)

## H2 - Major Section

### H3 - Subsection

#### H4 - Minor Subsection
```

### Text Formatting

```markdown
**Bold text**
_Italic text_
**_Bold and italic_**
`Inline code`
~~Strikethrough~~
```

### Lists

```markdown
- Unordered list item
- Another item
  - Nested item
  - Another nested item

1. Ordered list item
2. Second item
3. Third item
```

### Links

```markdown
[Link text](https://example.com)
[Internal link](./other-page)
[Link with title](https://example.com "Tooltip text")
```

### Images

```markdown
![Alt text](../../static/img/screenshot.png)
![Image with title](../../static/img/diagram.png "Diagram showing architecture")
```

### Code Blocks

````markdown
```bash
# Bash commands
echo "Hello, world!"
```

```typescript
// TypeScript code
const greeting: string = "Hello, AI-Docs!";
```

```json
{
  "key": "value",
  "array": [1, 2, 3]
}
```
````

### Tables

```markdown
| Header 1 | Header 2 | Header 3 |
| -------- | -------- | -------- |
| Cell 1   | Cell 2   | Cell 3   |
| Cell 4   | Cell 5   | Cell 6   |
```

### Blockquotes

```markdown
> This is a blockquote.
> It can span multiple lines.
>
> > Nested blockquote
```

### Admonitions (Docusaurus feature)

```markdown
:::note
This is a note admonition.
:::

:::tip
This is a helpful tip!
:::

:::info
Additional information here.
:::

:::caution
Be careful with this!
:::

:::danger
This is dangerous - pay attention!
:::
```

### Horizontal Rules

```markdown
---

---

---
```

---

## Usage Instructions

1. **Copy this template**:

   ```bash
   cp docs/_templates/page-template.md docs/category/your-new-page.md
   ```

2. **Fill in the frontmatter** with your page's information

3. **Replace placeholder content** with your actual content

4. **Remove unused sections** (e.g., if you don't need "Advanced Topics")

5. **Delete this "Frontmatter Field Reference" section** and below (or keep for reference)

6. **Preview locally**:

   ```bash
   pnpm start
   ```

7. **Commit and push**:
   ```bash
   git add docs/category/your-new-page.md
   git commit -m "Add new page: Your Page Title"
   git push
   ```

For more details, see:

- [Git Workflow Guide](/wiki-docs/git-workflow.md)
- [Frontmatter Guide](/wiki-docs/frontmatter-guide.md)
- [Writing Markdown](/wiki-docs/writing-markdown.md)
