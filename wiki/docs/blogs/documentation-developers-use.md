---
slug: documentation-developers-use
title: Building Documentation That Developers Actually Use
description: >-
  Practical strategies for creating and maintaining effective technical
  documentation
date: '2025-11-16'
authors:
  - name: Platform Team
    title: Engineering
tags:
  - documentation
  - docusaurus
  - markdown
  - best-practices
  - developer-experience
---

# Building Documentation That Developers Actually Use

We've all seen it: beautiful documentation sites that nobody reads. After rebuilding our documentation platform with Docusaurus, here's what we learned about creating docs that developers actually use.

## The Documentation Problem

Our previous documentation was spread across:

- Confluence pages (often outdated)
- README files in various repos
- Slack channels (with tribal knowledge)
- Comments in Jira tickets
- People's heads

**Result**: New engineers took weeks to get productive, and even experienced developers constantly asked "how do I...?" questions.

## Why Docusaurus?

We evaluated several options:

| Tool           | Pros                        | Cons                                            |
| -------------- | --------------------------- | ----------------------------------------------- |
| **Confluence** | Easy to edit                | Gets stale, poor search, not version-controlled |
| **GitBook**    | Beautiful UI                | Expensive, limited customization                |
| **MkDocs**     | Simple, Python-based        | Less modern, limited plugins                    |
| **Docusaurus** | React-based, great DX, free | Requires Node.js knowledge                      |

**Our choice**: Docusaurus hit the sweet spot of features, customization, and maintainability.

## Documentation Architecture

### Information Architecture

We organized docs into clear categories:

```
docs/
├── getting-started/     # First-time user journey
├── guides/              # How-to articles
├── reference/           # Technical specifications
├── kubernetes/          # Platform-specific docs
├── docker/              # Container best practices
├── cicd/                # Pipeline documentation
├── blogs/               # Technical blog posts
└── examples/            # Code samples
```

**Principle**: Users should find information in 2 clicks or less.

### Sidebar Navigation

```typescript
const sidebars: SidebarsConfig = {
  docsSidebar: [
    {
      type: "category",
      label: "Getting Started",
      items: [
        "getting-started/intro",
        "getting-started/installation",
        "getting-started/quickstart",
      ],
    },
    // Progressive disclosure: basic to advanced
    // Related items grouped together
    // Clear, descriptive labels
  ],
};
```

## Content Strategy

### The Four Types of Documentation

We follow the [Diátaxis framework](https://diataxis.fr/):

#### 1. Tutorials (Learning-oriented)

**Goal**: Get users started

```markdown
# Getting Started with Kubernetes

In this tutorial, you'll deploy your first application to our cluster.

**What you'll learn**:

- How to connect to the cluster
- How to deploy an application
- How to check deployment status

**Prerequisites**:

- kubectl installed
- Cluster access credentials

Let's get started!
```

#### 2. How-To Guides (Task-oriented)

**Goal**: Solve specific problems

```markdown
# How to Set Up Automated Rollbacks

**Problem**: You want automatic rollback on deployment failures.

**Solution**: Configure Argo Rollouts with analysis templates.

**Steps**:

1. Create AnalysisTemplate...
2. Update Rollout spec...
3. Test the configuration...
```

#### 3. Reference (Information-oriented)

**Goal**: Technical accuracy

````markdown
# Deployment Configuration Reference

## spec.replicas

- Type: `integer`
- Default: `1`
- Range: `1-100`

Number of pod replicas to maintain.

Example:
​`yaml
spec:
  replicas: 3
​`
````

#### 4. Explanations (Understanding-oriented)

**Goal**: Deepen understanding

```markdown
# Understanding GitOps

GitOps is a paradigm shift in how we think about infrastructure...

**Core Principles**:

1. Declarative configuration...
2. Version control as source of truth...

**Why This Matters**: Traditional imperative deployments...
```

## Writing Best Practices

### 1. Start with Why

**Bad**:

```markdown
Run `kubectl apply -f deployment.yaml` to deploy.
```

**Good**:

````markdown
We use declarative deployments because they're:

- Reproducible across environments
- Version-controlled in Git
- Easy to review in PRs

To deploy, run:
​`bash
kubectl apply -f deployment.yaml
​`
````

### 2. Show, Don't Just Tell

Include:

- **Code examples**: Real, runnable code
- **Screenshots**: For UI-heavy tasks
- **Expected output**: What success looks like
- **Common errors**: What failure looks like

````markdown
## Deploying Your First App

​`bash
kubectl apply -f deployment.yaml
​`

**Expected output**:
​`
deployment.apps/myapp created
service/myapp created
​`

If you see `Error: connection refused`, check that...
````

### 3. Use Consistent Formatting

We enforce standards with linting:

```yaml
# .markdownlint.json
{
  "default": true,
  "MD013": false, # Allow long lines
  "MD033": false, # Allow inline HTML
  "MD041": false, # Allow non-h1 first heading
}
```

### 4. Make It Scannable

Use:

- **Short paragraphs**: 2-3 sentences max
- **Bullet lists**: For scannability
- **Bold for emphasis**: Key terms stand out
- **Code blocks**: With syntax highlighting
- **Admonitions**: For important notes

```markdown
:::tip
Use `--dry-run=client` to validate YAML before applying.
:::

:::warning
Never apply manifests directly to production without review.
:::

:::danger
Deleting a namespace is **permanent** and **immediate**.
:::
```

## Search Optimization

### Built-in Search

Docusaurus includes local search by default, but we enhanced it:

```typescript
// docusaurus.config.ts
export default {
  themeConfig: {
    algolia: {
      appId: "YOUR_APP_ID",
      apiKey: "YOUR_SEARCH_API_KEY",
      indexName: "YOUR_INDEX_NAME",
      contextualSearch: true, // Scope search to current version
      searchParameters: {
        facetFilters: ["language:en", "version:current"],
      },
    },
  },
};
```

### MCP-Powered Semantic Search

We built a custom MCP (Model Context Protocol) server for semantic search:

```typescript
// Example: Search for concepts, not just keywords
query: "how to automatically rollback failed deployments";
// Returns: GitOps workflows, Argo Rollouts docs, CD pipelines
// Even if those exact words don't appear in the docs
```

This dramatically improved discoverability.

## Maintenance Strategy

### Documentation as Code

Everything in Git with the same review process as code:

1. **PR for changes**: Every doc change reviewed
2. **CI validation**: Broken links, linting, build tests
3. **Preview deployments**: Verify changes before merge
4. **Automated deployment**: Push to main = deploy

```yaml
# .github/workflows/docs.yml
name: Documentation CI

on: [pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install dependencies
        run: pnpm install
      - name: Lint markdown
        run: pnpm lint:md
      - name: Check links
        run: pnpm check:links
      - name: Build docs
        run: pnpm build
```

### Ownership and Freshness

Every doc has an owner:

```markdown
---
title: Kubernetes Deployment Guide
description: How to deploy applications to our clusters
sidebar_position: 1
last_update:
  date: 2025-11-15
  author: John Doe
tags: [kubernetes, deployment]
---
```

We run monthly "freshness reviews":

```bash
# Find docs not updated in 6 months
find docs -name "*.md" -mtime +180
```

### Contribution Guidelines

Make it easy for anyone to contribute:

```markdown
# Contributing to Docs

Found a typo? See outdated info? We welcome contributions!

## Quick Fixes

Click "Edit this page" at the bottom of any doc to propose changes.

## Larger Changes

1. Open an issue to discuss
2. Fork the repo
3. Make changes
4. Submit PR with clear description

## Style Guide

- Use present tense
- Use second person ("you")
- Keep it conversational
- Include code examples
```

## Measuring Success

### Metrics We Track

1. **Page views**: What's actually being read?
2. **Search queries**: What are people looking for?
3. **Time on page**: Are they reading or bouncing?
4. **Feedback**: Thumbs up/down on each page
5. **Slack questions**: Has it decreased?

```typescript
// Feedback widget on every page
export function FeedbackWidget() {
  return (
    <div>
      Was this page helpful?
      <button onClick={() => trackFeedback("positive")}>👍</button>
      <button onClick={() => trackFeedback("negative")}>👎</button>
    </div>
  );
}
```

### Results After 6 Months

- **Onboarding time**: 3 weeks → 1 week
- **Repeat questions in Slack**: Down 70%
- **Doc contributions**: 12 contributors (was 2)
- **Page views**: 50,000/month (was 5,000)
- **Search success rate**: 85% find what they need

## Advanced Features

### Custom Components

React components make docs interactive:

```tsx
// Interactive configuration builder
import ConfigGenerator from "@site/src/components/ConfigGenerator";

<ConfigGenerator
  service="myapp"
  environment="production"
  onChange={(config) => console.log(config)}
/>;
```

### Code Tabs

Show examples in multiple languages:

````mdx
import Tabs from "@theme/Tabs";
import TabItem from "@theme/TabItem";

<Tabs>
  <TabItem value="js" label="JavaScript">
    ​```javascript const config = require('./config.json'); ​```
  </TabItem>
  <TabItem value="py" label="Python">
    ​```python import json with open('config.json') as f: config = json.load(f)
    ​```
  </TabItem>
</Tabs>
````

### Versioned Docs

Support multiple versions:

```bash
npm run docusaurus docs:version 2.0.0
```

Creates `versioned_docs/version-2.0.0/` with a snapshot.

### Dark Mode

Built-in theme switching improves readability:

```typescript
export default {
  themeConfig: {
    colorMode: {
      defaultMode: "light",
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
  },
};
```

## Common Pitfalls to Avoid

### 1. Over-Engineering

**Bad**: Complex custom components, intricate build pipelines

**Good**: Use Docusaurus defaults, customize only what's needed

### 2. Writing for Yourself

**Bad**: Assuming deep technical knowledge

**Good**: Write for someone 6 months newer than you

### 3. Documentation Debt

**Bad**: "We'll document it later" (never happens)

**Good**: Doc updates in the same PR as code changes

### 4. No Search Strategy

**Bad**: Relying on sidebar navigation only

**Good**: Optimize for search, use clear headings

### 5. Ignoring Feedback

**Bad**: Set-and-forget documentation

**Good**: Regular reviews based on metrics and feedback

## The Documentation Culture

Technical excellence requires documentation excellence. We made it part of our culture:

- **Definition of Done** includes updated docs
- **Code reviews** check for doc updates
- **Quarterly doc sprints**: Entire team improves docs
- **Doc champions**: Rotating role to advocate for docs
- **Recognition**: Celebrate great doc contributions

## Getting Started with Your Own Docs

1. **Audit existing docs**: What exists? Where are gaps?
2. **Set up Docusaurus**: Get the foundation right
3. **Migrate incrementally**: Don't try to do everything at once
4. **Start with high-impact pages**: Onboarding, common tasks
5. **Iterate based on feedback**: Use metrics to guide improvements

## Conclusion

Great documentation isn't written once—it's cultivated over time. With the right tools, processes, and culture, you can build documentation that developers actually use and appreciate.

The investment pays dividends: faster onboarding, fewer interruptions, and a more productive team.

## Related Resources

- [Writing Markdown Guide](/wiki-docs/writing-markdown.md)
- [Frontmatter Reference](/wiki-docs/frontmatter-guide.md)
- [Search Tips](/wiki-docs/search-tips.md)
- [MCP Setup Guide](/guides/mcp-setup.md)

## Further Reading

- [Docusaurus Documentation](https://docusaurus.io/)
- [Diátaxis Framework](https://diataxis.fr/)
- [Google Technical Writing Course](https://developers.google.com/tech-writing)
