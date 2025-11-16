# AI-Docs Wiki

This directory contains the Docusaurus-based wiki application for AI-Docs.

## Directory Structure

```
wiki/
├── docs/                    # Markdown content
│   ├── getting-started/    # Introduction and setup
│   ├── guides/             # How-to tutorials
│   ├── reference/          # API and configuration docs
│   ├── examples/           # Code samples
│   ├── blogs/              # Blog posts
│   ├── kubernetes/         # K8s documentation
│   ├── docker/             # Docker documentation
│   ├── cicd/               # CI/CD guides
│   └── _templates/         # Page templates
├── src/                     # Custom React components
│   ├── components/         # Reusable components
│   ├── css/                # Custom styles
│   └── data/               # Static data
├── static/                  # Static assets
│   └── img/                # Images
├── docusaurus.config.ts    # Docusaurus configuration
├── sidebars.ts             # Dynamic sidebar (auto-generates at runtime)
├── standardize-metadata.js # Metadata standardization script
├── check-broken-links.js   # Broken link analyzer
├── fix-links.js            # Link fixing utility (one-time use)
├── package.json            # Dependencies
└── tsconfig.json           # TypeScript config
```

## Adding New Content

### 1. Create a Markdown File

Place your new file in the appropriate directory:

```bash
# For a guide
touch docs/guides/my-new-guide.md

# For reference documentation
touch docs/reference/api-reference.md

# For a blog post
touch docs/blogs/my-blog-post.md
```

### 2. Add Frontmatter

**For documentation pages:**

```markdown
---
title: My New Guide
description: A comprehensive guide to feature X
sidebar_position: 1
category: Guides
tags: [guide, tutorial, feature-x]
---

# My New Guide

Content here...
```

**For blog posts:**

```markdown
---
slug: my-blog-post
title: My Blog Post Title
description: A short description
date: 2025-11-16
authors:
  - name: Your Name
    title: Software Engineer
tags: [engineering, best-practices]
---

Content here...
```

### 3. Build and Preview

```bash
# Development mode with hot reload
pnpm start

# Build for production
pnpm build

# Preview production build
pnpm serve
```

The sidebar will be automatically generated from your directory structure!

## Sidebar Generation

The sidebar is **automatically generated** from the `docs/` directory structure using `generate-sidebars.js`.

### How It Works

1. Scans `docs/` directory recursively
2. Creates categories from directories
3. Adds documents as items
4. Sorts by `sidebar_position` frontmatter field
5. Generates `sidebars.ts`

### Controlling Sidebar

**Position**: Use `sidebar_position` in frontmatter (lower numbers appear first)

```markdown
---
title: Introduction
sidebar_position: 1
---
```

**Hide from sidebar**: Use `sidebar_hidden: true`

```markdown
---
title: Internal Doc
sidebar_hidden: true
---
```

**Manual regeneration** (if needed):

```bash
node generate-sidebars.js
```

**Important**: Do not edit `sidebars.ts` manually - your changes will be overwritten!

## Metadata Standardization

All markdown files should have consistent frontmatter. Run the standardization script:

```bash
node standardize-metadata.js
```

This ensures:

- All required fields are present
- Tags are arrays
- Dates are properly formatted
- Descriptions exist
- Categories are set correctly

## Link Fixing

After moving files or reorganizing, fix internal links:

```bash
node fix-links.js
```

This updates:

- Relative paths to absolute paths
- Removes `.md` extensions
- Updates blog links to use `/blogs/` prefix

## Blog Posts

Blog posts are in `docs/blogs/` but use a separate Docusaurus plugin.

### Blog Frontmatter

```markdown
---
slug: my-post # URL slug
title: Post Title # Display title
description: Brief summary # Meta description
date: 2025-11-16 # Publication date (YYYY-MM-DD)
authors: # Author info
  - name: Author Name
    title: Job Title
    url: https://... # Optional
    image_url: https://... # Optional
tags: [tag1, tag2] # Categories/topics
---
```

### Blog Features

- Pagination
- RSS feed
- Reading time estimation
- Archive pages
- Tag filtering

## Custom Components

Add custom React components in `src/components/`:

```tsx
// src/components/MyComponent.tsx
import React from "react";

export default function MyComponent() {
  return <div>Hello World</div>;
}
```

Use in markdown:

```markdown
import MyComponent from '@site/src/components/MyComponent';

# My Page

<MyComponent />
```

## Styling

Custom CSS in `src/css/custom.css`:

```css
:root {
  --ifm-color-primary: #2e8555;
}

[data-theme="dark"] {
  --ifm-color-primary: #25c2a0;
}
```

## Build Pipeline

### Development

```bash
pnpm start
```

- Runs on http://localhost:3000
- Hot reload enabled
- Auto-generates sidebar on start

### Production

```bash
pnpm build
```

1. Generates sidebar
2. Compiles TypeScript
3. Bundles React app
4. Optimizes assets
5. Outputs to `build/`

### Docker

The Dockerfile uses multi-stage builds:

```dockerfile
# Stage 1: Build
FROM node:20 AS builder
COPY . .
RUN pnpm install && pnpm build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
```

## Search

Search is powered by `@easyops-cn/docusaurus-search-local`:

- Indexes all docs and blog posts
- Client-side search (no server needed)
- Instant results
- Fuzzy matching

Configure in `docusaurus.config.ts`:

```ts
{
  hashed: true,
  language: ['en'],
  indexDocs: true,
  indexBlog: true,
}
```

## Deployment

### Docker Compose

```bash
docker compose up --build wiki
```

### Manual

```bash
pnpm build
pnpm serve
```

### CI/CD

Automated deployments trigger on push to `main`:

1. GitHub Actions builds the site
2. Docker image is created
3. Image pushed to registry
4. Service restarts with new image

## Troubleshooting

### Sidebar not updating

```bash
# Manually regenerate
node generate-sidebars.js

# Clear cache
pnpm clear
```

### Broken links

**Check for broken links:**

```bash
pnpm check-links
```

This shows all missing pages organized by category and source. These are warnings only - the build succeeds with `onBrokenLinks: "warn"` in the config.

**Fix broken links (if needed):**

```bash
# One-time fix for link format issues
node fix-links.js
```

**Note:** Most "broken links" are just placeholders for pages not yet created. Create the most-referenced pages first to improve documentation completeness.

### Metadata errors

```bash
# Standardize all frontmatter
node standardize-metadata.js
```

### Build errors

```bash
# Clear Docusaurus cache
pnpm clear

# Delete node_modules and reinstall
rm -rf node_modules
pnpm install
```

## Scripts Reference

| Script                         | Description                   |
| ------------------------------ | ----------------------------- |
| `pnpm start`                   | Start dev server              |
| `pnpm build`                   | Build for production          |
| `pnpm serve`                   | Preview production build      |
| `pnpm clear`                   | Clear Docusaurus cache        |
| `pnpm check-links`             | Analyze broken links          |
| `node standardize-metadata.js` | Fix metadata                  |
| `node fix-links.js`            | Fix internal links (one-time) |

## Learn More

- [Docusaurus Documentation](https://docusaurus.io/)
- [MDX Documentation](https://mdxjs.com/)
- [React Documentation](https://react.dev/)

## Support

For issues or questions:

- Check the [main README](../README.md)
- Review [guides](docs/guides/)
- Check [examples](docs/examples/)
