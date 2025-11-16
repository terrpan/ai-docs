---
title: Basic Page Example
description: Template and examples for writing well-formatted pages
sidebar_position: 1
category: Examples
tags: [example, template, reference]
---

# Basic Page Example

This page demonstrates the structure and formatting of a well-organized documentation page.

## Page Structure

Every good documentation page should have:

1. **Frontmatter**: Metadata at the top
2. **H1 Title**: Main page heading (one per page)
3. **Introduction**: Brief overview paragraph
4. **Sections**: Organized with H2 headings
5. **Examples**: Code blocks and demonstrations
6. **Links**: Related content references

## Frontmatter Example

Every page starts with YAML frontmatter containing title, description, sidebar_position, category, and tags.

## Content Sections

### Introduction Section

Start with a brief introduction that explains what this page covers. Keep it concise - one or two paragraphs maximum.

### Main Content

Break content into logical sections using H2 and H3 headings.

#### Subsections

Use H3 for subsections when needed.

##### Deep Nesting

Avoid going deeper than H4 if possible.

## Code Examples

### Simple Code Block

Use triple backticks for code blocks with language identifiers like bash, typescript, javascript, python, etc.

### Code with Explanation

Add comments within code blocks to explain what the code does.

## Tables

Use tables for structured data showing commands, descriptions, and examples.

## Lists

### Feature Lists

- Clear and descriptive bullet points
- One concept per bullet
- Keep it scannable
- Use nested lists sparingly

### Process Lists

1. First step in the process
2. Second step builds on first
3. Third step completes the task
4. Final verification step

## Links and References

Internal links reference other pages within the docs folder. External links point to resources outside the site.

## Admonitions

Docusaurus supports note, tip, info, caution, and danger admonition boxes.

## Images

When adding images, use descriptive alt text and place images in static/img directory.

## Next Steps

After completing this page, readers should know:

- What they learned
- Where to go next
- Related resources

### Suggested Reading

- [Writing Markdown](/wiki-docs/writing-markdown.md) - Full syntax guide
- [Categories and Tags](/wiki-docs/categories-tags.md) - Content organization
- [Configuration Reference](/wiki-docs/configuration.md) - Advanced options

## Page Template

Use this structure as a template for new pages with frontmatter, H1 title, introduction, sections, and next steps.

## Best Practices

1. **One H1 per page**: Use for the main title only
2. **Logical hierarchy**: H2 for sections, H3 for subsections
3. **Consistent formatting**: Follow project conventions
4. **Test all links**: Ensure internal links work
5. **Preview changes**: Use pnpm start to verify
6. **Proofread**: Check spelling and grammar
7. **Update frontmatter**: Keep metadata accurate

## Conclusion

Well-structured pages make documentation easier to navigate, understand, and maintain. Use this example as a reference when creating new pages.
