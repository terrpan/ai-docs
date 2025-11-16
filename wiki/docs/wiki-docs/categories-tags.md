---
title: Categories and Tags
description: How to organize content with categories and tags
sidebar_position: 2
category: Wiki Docs
tags: [organization, categories, tags, metadata]
---

# Categories and Tags

Organize your documentation with categories and tags.

## Categories vs Tags

### Categories

- Group related pages together
- Shown in sidebar navigation
- One category per page
- Use for broad topics

### Tags

- Add metadata for search and filtering
- Multiple tags per page
- Cross-cutting themes
- Use for specific topics

## Using Categories

Add category to frontmatter in your markdown files.

Categories automatically create sidebar sections.

### Category Best Practices

- Use clear, descriptive names
- Keep category names consistent
- Limit to 5-10 main categories
- Use subcategories with folder structure

## Using Tags

Add multiple tags separated by commas in an array.

### Tag Best Practices

- Use lowercase
- Be specific but not too narrow
- 3-5 tags per page is ideal
- Use common tags consistently

## Example Organization

Your docs folder should have clear structure with folders for each category and markdown files within them.

## Common Tag Examples

- **Skill level**: beginner, intermediate, advanced
- **Topic**: installation, configuration, deployment
- **Technology**: docker, kubernetes, nodejs
- **Content type**: tutorial, guide, reference, example

## Sidebar Configuration

Categories are configured in sidebars.ts using the type category with label and items array.

## Maintenance

- Review categories quarterly
- Merge underused tags
- Ensure consistency across pages
- Update sidebar configuration as needed

## Next Steps

- [Writing Markdown](./writing-markdown) - Content creation
- [Configuration Reference](/wiki-docs/configuration.md) - Customize your site
