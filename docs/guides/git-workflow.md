---
title: Git-Based Content Workflow
description: How to create and edit wiki pages using git commands
category: Guides
tags: [git, workflow, editing, contributing]
date: 2025-11-14
---

# Git-Based Content Workflow

This guide explains how to create and edit wiki pages using the git-based workflow. All content changes are made through git commits, which automatically trigger a site rebuild.

## Overview

The AI-Docs wiki uses a git-based content management approach:

1. **Clone** the repository to your local machine
2. **Create or edit** markdown files in the `docs/` directory
3. **Commit** your changes with a descriptive message
4. **Push** to the repository
5. **Automatic rebuild** happens within 30 seconds
6. **Verify** your changes appear on the live wiki

## Prerequisites

- Git installed on your system
- Repository access (clone URL)
- Text editor (VS Code, Vim, nano, etc.)
- Basic understanding of git commands

## Step-by-Step Workflow

### 1. Clone the Repository

First time setup - clone the repository to your local machine:

```bash
git clone <repository-url>
cd ai-docs
```

### 2. Create a New Page

Create a new markdown file in the appropriate category folder:

```bash
# Create a new guide
touch docs/guides/my-new-guide.md

# Or create a new category
mkdir -p docs/tutorials
touch docs/tutorials/getting-started.md
```

### 3. Add Required Frontmatter

Every page must include YAML frontmatter at the top. Open your file in a text editor:

```markdown
---
title: My New Guide
description: A brief description of what this guide covers
category: Guides
tags: [tutorial, beginner, example]
date: 2025-11-14
---

# My New Guide

Your content goes here...
```

**Required fields:**
- `title`: Page title (displayed in navigation and search)
- `description`: Brief summary (shown in search results)
- `category`: Which section this page belongs to
- `tags`: Array of relevant keywords (3-5 tags recommended)
- `date`: Publication date in YYYY-MM-DD format

See [Frontmatter Guide](./frontmatter-guide.md) for detailed field explanations.

### 4. Write Your Content

Use standard Markdown syntax to write your content:

```markdown
## Section Heading

Regular text with **bold** and *italic* formatting.

- Bullet point
- Another point

1. Numbered list
2. Second item

[Link to another page](./other-page.md)
```

For advanced formatting options, see [Writing Markdown](./writing-markdown.md).

### 5. Edit an Existing Page

To modify an existing page:

```bash
# Open the file in your preferred editor
code docs/guides/existing-page.md
# or
vim docs/guides/existing-page.md
# or
nano docs/guides/existing-page.md
```

Make your changes and save the file.

### 6. Preview Locally (Optional)

You can preview your changes before committing:

```bash
# Install dependencies (first time only)
pnpm install

# Start development server
pnpm start

# Site will open at http://localhost:3000
```

The dev server supports hot reload - changes appear immediately as you save files.

### 7. Commit Your Changes

Stage and commit your changes with a descriptive message:

```bash
# Check what files changed
git status

# Stage your new/modified files
git add docs/guides/my-new-guide.md

# Or stage all changes
git add .

# Commit with a descriptive message
git commit -m "Add guide for X feature"
```

**Commit message tips:**
- Use present tense: "Add guide" not "Added guide"
- Be specific: "Update installation steps for Docker" not "Fix docs"
- Reference issues if applicable: "Add troubleshooting section (fixes #123)"

### 8. Push to Repository

Push your commits to trigger the automatic rebuild:

```bash
# Push to main branch
git push origin main

# Or if you're using a different branch
git push origin your-branch-name
```

### 9. Automatic Site Rebuild

After pushing:

1. **Git hook triggered**: The repository's post-receive hook detects the push
2. **Docker rebuild initiated**: The wiki container automatically rebuilds with new content
3. **Site regenerated**: Static files are regenerated with your changes
4. **Service restarted**: NGINX serves the updated content

**Timeline**: The entire process completes in under 30 seconds.

### 10. Verify Your Changes

Check that your changes appear on the live wiki:

```bash
# Open the wiki in your browser
open http://localhost:3000  # for local Docker setup
# or
open https://your-wiki-domain.com  # for production deployment
```

Navigate to your new/edited page and verify:
- Page renders correctly
- Frontmatter fields appear properly
- Links work
- Images display (if any)
- Page appears in navigation/search

## Common Workflows

### Creating a Page from Template

Use the provided template to ensure proper structure:

```bash
# Copy the template
cp docs/_templates/page-template.md docs/guides/my-page.md

# Edit the copied file
code docs/guides/my-page.md
```

The template includes all required frontmatter fields and example content sections.

### Fixing a Typo

Quick fix workflow:

```bash
# 1. Edit the file
vim docs/guides/existing-page.md

# 2. Commit and push in one go
git add docs/guides/existing-page.md
git commit -m "Fix typo in existing-page.md"
git push
```

### Adding Images

Images go in the `static/img/` directory:

```bash
# 1. Add your image file
cp ~/Downloads/screenshot.png static/img/guides/screenshot.png

# 2. Reference in markdown
echo "![Screenshot](../../img/guides/screenshot.png)" >> docs/guides/my-guide.md

# 3. Commit both files
git add static/img/guides/screenshot.png docs/guides/my-guide.md
git commit -m "Add screenshot to my-guide"
git push
```

### Working with Branches

For larger changes, use a feature branch:

```bash
# 1. Create and switch to a new branch
git checkout -b feature/new-tutorial-series

# 2. Make your changes
# ... create/edit files ...

# 3. Commit changes
git add .
git commit -m "Add tutorial series on advanced topics"

# 4. Push branch
git push origin feature/new-tutorial-series

# 5. Create pull request for review (via GitHub/GitLab)
# 6. Merge when approved - triggers automatic rebuild
```

## Troubleshooting

### Changes Don't Appear After Push

**Possible causes:**

1. **Build error**: Check Docker logs for build failures
   ```bash
   docker compose logs wiki
   ```

2. **Cache issue**: Clear your browser cache or try incognito mode

3. **Wrong branch**: Verify you pushed to the correct branch
   ```bash
   git branch -a
   ```

4. **Frontmatter error**: Invalid YAML can prevent page from rendering
   - Check for proper indentation
   - Verify all required fields present
   - Ensure tag arrays use proper syntax: `[tag1, tag2]`

### Git Push Rejected

If your push is rejected:

```bash
# Pull latest changes first
git pull --rebase origin main

# Resolve any conflicts if needed
# ... edit conflicting files ...
git add .
git rebase --continue

# Push again
git push origin main
```

### Page Not Appearing in Navigation

Navigation is based on folder structure and frontmatter:

1. Verify file is in `docs/` directory (not in subdirectory like `static/`)
2. Check that category matches an existing category
3. Ensure frontmatter is properly formatted
4. Rebuild the site: `pnpm build`

### Search Not Finding New Page

Search index updates after each build:

1. Wait 30 seconds for automatic rebuild to complete
2. Clear browser cache
3. Verify page has `title` and `description` in frontmatter
4. Check that content is not empty

## Best Practices

### Content Organization

- **Use categories**: Group related pages in the same folder
  - `docs/getting-started/` for intro material
  - `docs/guides/` for how-to content
  - `docs/reference/` for API/config documentation
  - `docs/examples/` for code samples

- **Descriptive filenames**: Use kebab-case names that reflect content
  - ✅ `docker-deployment-guide.md`
  - ❌ `guide1.md`

- **Consistent tagging**: Reuse common tags across related pages
  - `tutorial`, `beginner`, `advanced`
  - `docker`, `git`, `mcp`
  - `configuration`, `troubleshooting`

### Writing Style

- **Clear titles**: Make titles descriptive and searchable
- **Concise descriptions**: One sentence that explains page purpose
- **Scannable content**: Use headings, lists, and code blocks
- **Link between pages**: Reference related content with internal links

### Commit Hygiene

- **Atomic commits**: One logical change per commit
- **Descriptive messages**: Explain what and why, not just what
- **Test before pushing**: Preview locally when making significant changes
- **Small, frequent commits**: Better than large, infrequent ones

### Collaboration

- **Pull before editing**: Always sync latest changes before starting work
- **Use branches**: For larger changes or when collaborating
- **Communicate**: Let team know about major content reorganization
- **Review changes**: Use pull requests for team review on important updates

## Advanced Topics

### Concurrent Edits

If multiple people edit the same file simultaneously:

1. **Git will detect conflicts** when the second person tries to push
2. **Resolve conflicts manually**: Edit the file to combine both changes
3. **Commit the resolution**: Mark conflict as resolved and push
4. **Last write wins**: The most recent push determines final content

For critical pages, coordinate edits to avoid conflicts.

### Content Migration

To move pages between categories:

```bash
# Move file to new category folder
git mv docs/guides/old-page.md docs/tutorials/new-location.md

# Update internal links that reference this page
# ... edit files that link to old-page.md ...

# Commit the move
git add .
git commit -m "Move old-page to tutorials category"
git push
```

Git preserves file history across moves.

### Bulk Updates

For changes across many files (e.g., updating a common term):

```bash
# Use find and sed for batch updates
find docs/ -name "*.md" -exec sed -i 's/old-term/new-term/g' {} +

# Review changes
git diff

# Commit if correct
git add .
git commit -m "Update terminology: old-term → new-term"
git push
```

**Caution**: Always review changes before committing bulk updates.

## Next Steps

- [Frontmatter Guide](./frontmatter-guide.md) - Detailed frontmatter field reference
- [Writing Markdown](./writing-markdown.md) - Markdown syntax and features
- [Categories and Tags](./categories-tags.md) - Content organization strategies
- [Page Template](../_templates/page-template.md) - Use this template for new pages

## Summary

The git-based workflow provides:

- **Version control**: Full history of all changes
- **Collaboration**: Multiple contributors can work simultaneously
- **Automation**: No manual rebuild steps required
- **Simplicity**: Standard git commands familiar to developers
- **Flexibility**: Work offline, preview locally, use any editor

Start contributing to the wiki today!
