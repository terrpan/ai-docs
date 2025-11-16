# AI-Docs Wiki

This directory contains the Docusaurus-based wiki application for AI-Docs.

## Directory Structure

```
wiki/
├── docs/                           # Markdown content
│   ├── 00-about/                  # About the wiki
│   ├── 01-onboarding/             # New engineer onboarding
│   ├── 02-engineering/            # Architecture, languages, testing
│   │   ├── architecture/          # Tech radar, patterns, principles
│   │   └── languages-frameworks/  # Java, Node.js, Python, TypeScript, React
│   ├── 03-infrastructure/         # Cloud, Kubernetes, Docker, databases
│   │   ├── cloud/                 # AWS architecture
│   │   ├── kubernetes/            # K8s standards and patterns
│   │   ├── docker/                # Container guidelines
│   │   ├── databases/             # PostgreSQL, Redis
│   │   └── observability/         # Monitoring and logging
│   ├── 04-security/               # Security policies
│   ├── 05-cicd/                   # CI/CD pipelines and GitOps
│   ├── 06-guides-and-howtos/      # Step-by-step tutorials
│   ├── 07-reference/              # Quick reference materials
│   ├── 08-examples/               # Code samples and templates
│   ├── 09-blogs/                  # Technical articles
│   ├── wiki-docs/                 # Documentation about the wiki system
│   └── _templates/                # Page templates
├── src/                            # Custom React components
│   ├── components/                # Reusable components
│   ├── css/                       # Custom styles
│   └── data/                      # Static data
├── static/                         # Static assets
│   └── img/                       # Images
├── docusaurus.config.ts           # Docusaurus configuration
├── sidebars.ts                    # Dynamic sidebar generation
├── standardize-metadata.js        # Metadata standardization script
├── check-broken-links.js          # Broken link analyzer
├── package.json                   # Dependencies
└── tsconfig.json                  # TypeScript config
```

### Documentation Organization

The docs are organized using **numbered prefixes** (00-09) for consistent ordering:

- **00-about**: Wiki overview and purpose
- **01-onboarding**: Getting started guides for new team members
- **02-engineering**: Architecture, programming languages, frameworks, testing
- **03-infrastructure**: Cloud platforms, Kubernetes, Docker, databases
- **04-security**: Security policies and best practices
- **05-cicd**: CI/CD pipelines, GitOps workflows
- **06-guides-and-howtos**: Practical step-by-step tutorials
- **07-reference**: Quick reference materials and tools
- **08-examples**: Code samples and templates
- **09-blogs**: Technical articles and deep dives

**Note**: Docusaurus automatically strips numbered prefixes from URLs:

- File: `01-onboarding/engineer-onboarding.md`
- URL: `/onboarding/engineer-onboarding`

## Adding New Content

### 1. Create a Markdown File

Place your new file in the appropriate numbered directory:

```bash
# For an engineering guide
touch docs/02-engineering/languages-frameworks/my-language.md

# For infrastructure documentation
touch docs/03-infrastructure/kubernetes/my-k8s-guide.md

# For a how-to guide
touch docs/06-guides-and-howtos/my-tutorial.md

# For a blog post
touch docs/09-blogs/my-blog-post.md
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

The sidebar is **automatically generated** from the `docs/` directory structure at build time.

### How It Works

1. Scans `docs/` directory recursively
2. Creates categories from directories (stripping numbered prefixes)
3. Adds documents as items
4. Sorts by `sidebar_position` frontmatter field
5. Builds navigation tree dynamically

### URL Structure

Docusaurus **strips numbered prefixes** from URLs automatically:

| File Path                                   | URL                                    |
| ------------------------------------------- | -------------------------------------- |
| `02-engineering/sdlc.md`                    | `/engineering/sdlc`                    |
| `03-infrastructure/kubernetes/overview.md`  | `/infrastructure/kubernetes/overview`  |
| `02-engineering/architecture/tech-radar.md` | `/engineering/architecture/tech-radar` |

This provides:

- ✅ **Ordering control** via numbered prefixes in filesystem
- ✅ **Clean URLs** without numbers for users
- ✅ **Logical grouping** in directory structure

### Controlling Sidebar

**Position**: Use `sidebar_position` in frontmatter (lower numbers appear first within a category)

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

**Important**: The numbered directory prefixes control top-level ordering. Within each directory, use `sidebar_position` for fine-grained control.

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

## Internal Links

When creating internal links in markdown files:

**Use absolute paths without numbered prefixes:**

```markdown
<!-- ✅ Correct -->

[Tech Radar](/engineering/architecture/tech-radar)
[Kubernetes Guide](/infrastructure/kubernetes/overview)
[PostgreSQL Setup](/infrastructure/databases/postgresql)

<!-- ❌ Incorrect -->

[Tech Radar](/02-engineering/architecture/tech-radar)
[Kubernetes Guide](../kubernetes/overview.md)
```

**Important**: Always use the URL path (without numbered prefixes), not the file path.

## Blog Posts

Blog posts are in `docs/09-blogs/` and are treated as regular documentation pages.

**URL**: Blog posts are accessible at `/blogs/` (numbered prefix stripped)

### Blog Frontmatter

```markdown
---
title: Post Title # Display title
description: Brief summary # Meta description
sidebar_position: 1 # Order in sidebar
category: Blogs # Category classification
tags: [tag1, tag2, tag3] # Topics
---
```

### Blog Organization

Blogs appear in the main navigation at `/blogs/` and include technical articles, deep dives, and case studies. Use descriptive titles and comprehensive tags for discoverability.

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
# Clear Docusaurus cache
pnpm clear

# Rebuild from scratch
rm -rf .docusaurus build
pnpm build
```

### Broken links

**Check for broken links:**

```bash
pnpm build 2>&1 | grep "Broken link"
```

This shows all missing pages. These are warnings only - the build succeeds with `onBrokenLinks: "warn"` in the config.

**Common causes:**

1. Using numbered prefixes in links (e.g., `/02-engineering/` instead of `/engineering/`)
2. Referencing pages that don't exist yet
3. Using `.md` extensions in links

**Fix broken links:**

- Use absolute paths without numbered prefixes
- Remove `.md` extensions from links
- Create missing pages or remove references

**Note:** Most "broken links" are placeholders for pages not yet created. Create the most-referenced pages first to improve documentation completeness.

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

| Script                         | Description                      |
| ------------------------------ | -------------------------------- |
| `pnpm start`                   | Start dev server (port 3000)     |
| `pnpm build`                   | Build for production             |
| `pnpm serve`                   | Preview production build         |
| `pnpm clear`                   | Clear Docusaurus cache           |
| `node standardize-metadata.js` | Standardize frontmatter metadata |
| `node check-broken-links.js`   | Analyze broken links             |

## Learn More

- [Docusaurus Documentation](https://docusaurus.io/)
- [MDX Documentation](https://mdxjs.com/)
- [React Documentation](https://react.dev/)

## Support

For issues or questions:

- Check the [main README](../README.md)
- Review [guides](docs/guides/)
- Check [examples](docs/examples/)
