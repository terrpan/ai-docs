# AI-Docs

A markdown-based wiki platform with MCP server integration for seamless documentation access through GitHub Copilot in VS Code.

## Features

- 📝 **Markdown Wiki**: Static site generation using Docusaurus 3.x
- 🔍 **Smart Search**: Full-text search across all documentation
- 🏷️ **Organization**: Categories and tags for content organization
- 🔄 **Git-Based Workflow**: Edit content by pushing markdown files via git
- 🤖 **MCP Integration**: Access wiki articles directly in VS Code through GitHub Copilot
- 🐳 **Docker Ready**: One-command deployment with Docker Compose

## Quick Start

### Prerequisites

- Node.js 20 LTS or higher
- pnpm 8.x or higher
- Docker and Docker Compose (for containerized deployment)

### Local Development

1. **Clone the repository**:

   ```bash
   git clone <repository-url>
   cd ai-docs
   ```

2. **Install dependencies**:

   ```bash
   corepack enable
   corepack prepare pnpm@latest --activate
   pnpm install
   ```

3. **Start the development server**:

   ```bash
   pnpm start
   ```

   The wiki will be available at http://localhost:3000

### Docker Deployment

1. **Build and run with Docker Compose**:

   ```bash
   docker compose up --build
   ```

2. **Access the wiki**:
   - Wiki site: http://localhost:3000
   - MCP server: Running on configured port

## Project Structure

```
ai-docs/
├── docs/              # Markdown content (wiki pages)
├── src/               # Custom Docusaurus components (optional)
├── static/            # Static assets (images, files)
├── mcp-server/        # MCP server for VS Code integration
├── docusaurus.config.ts  # Docusaurus configuration
├── sidebars.ts        # Sidebar navigation structure
└── package.json       # Dependencies and scripts
```

## Git-Based Content Workflow

AI-Docs uses a git-based workflow for all content changes. Simply edit markdown files, commit, and push - the site automatically rebuilds.

### Basic Workflow

1. **Clone the repository** (first time only):

   ```bash
   git clone <repository-url>
   cd ai-docs
   ```

2. **Create or edit markdown** in `docs/` directory:

   ```bash
   # Create a new guide
   touch docs/guides/my-guide.md
   
   # Or edit existing content
   vim docs/guides/existing-guide.md
   ```

3. **Add required frontmatter**:

   ```markdown
   ---
   title: My New Guide
   description: A step-by-step guide for beginners
   category: Guides
   tags: [tutorial, beginner, example]
   date: 2025-11-14
   ---

   # My New Guide

   Your content here...
   ```

4. **Commit and push your changes**:

   ```bash
   git add docs/guides/my-guide.md
   git commit -m "Add guide for new feature"
   git push origin main
   ```

5. **Automatic rebuild** (Docker deployment only):
   - Git post-receive hook detects docs/ changes
   - Docker container automatically restarts
   - Site regenerates with new content
   - **Timeline**: Complete within 30 seconds

6. **Verify your changes**:

   ```bash
   # Local dev: http://localhost:3000
   # Production: your-wiki-domain.com
   open http://localhost:3000
   ```

### Setup Git Hook (For Production Deployments)

Enable automatic rebuilds on git push:

```bash
# Copy post-receive hook to your git repository
cp scripts/post-receive .git/hooks/post-receive

# Make it executable
chmod +x .git/hooks/post-receive
```

The hook triggers on any push that modifies the `docs/` directory.

### Content Organization

**Categories** (top-level sections):
- `Getting Started` - Introductory content, installation
- `Guides` - How-to tutorials and step-by-step instructions  
- `Reference` - API documentation, configuration options
- `Examples` - Code samples and templates

**File Structure**:
```
docs/
├── getting-started/
│   ├── intro.md
│   ├── installation.md
│   └── quickstart.md
├── guides/
│   ├── writing-markdown.md
│   ├── git-workflow.md
│   └── mcp-setup.md
├── reference/
│   ├── configuration.md
│   └── mcp-tools.md
└── examples/
    └── basic-page.md
```

### Page Templates

Use the provided template for consistent structure:

```bash
# Copy template for new page
cp docs/_templates/page-template.md docs/guides/my-new-page.md

# Edit with your content
code docs/guides/my-new-page.md
```

The template includes all required frontmatter fields and common content sections.

### Best Practices

- **Descriptive titles**: Make titles searchable and clear
- **One-sentence descriptions**: Summarize the page purpose
- **3-5 tags per page**: Use common tags consistently
- **Update dates**: Change date when making significant edits
- **Test locally**: Run `pnpm start` to preview before pushing
- **Atomic commits**: One logical change per commit
- **Clear commit messages**: Describe what and why

For detailed instructions, see [Git Workflow Guide](docs/guides/git-workflow.md) and [Frontmatter Guide](docs/guides/frontmatter-guide.md)

## MCP Server Integration

See [MCP Setup Guide](docs/guides/mcp-setup.md) for instructions on connecting the MCP server to VS Code and GitHub Copilot.

## Documentation

- [Installation Guide](docs/getting-started/installation.md)
- [Quick Start Guide](docs/getting-started/quickstart.md)
- [Writing Markdown](docs/guides/writing-markdown.md)
- [Git Workflow](docs/guides/git-workflow.md)
- [MCP Tools Reference](docs/reference/mcp-tools.md)

## Technology Stack

- **Static Site Generator**: [Docusaurus 3.x](https://docusaurus.io/)
- **Runtime**: Node.js 20 LTS
- **Package Manager**: pnpm 8.x
- **Language**: TypeScript
- **MCP Framework**: [Mastra.ai](https://mastra.ai/)
- **Containerization**: Docker with multi-stage builds
- **Web Server**: NGINX (production)

## Constitution Principles

This project follows the AI-Docs Constitution:

1. **Quick Start Priority**: Get running in < 5 minutes with Docker
2. **Simple Documentation**: Example-driven with working demos
3. **Minimal Dependencies**: Each dependency provides significant value

## Contributing

1. Create a new branch for your feature
2. Add or edit markdown files in `docs/`
3. Test locally with `pnpm start`
4. Commit and push your changes
5. The site will regenerate automatically

## License

MIT
