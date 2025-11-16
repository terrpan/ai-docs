---
title: Installation
description: How to install and set up AI-Docs
sidebar_position: 2
category: Getting Started
tags: [installation, setup, docker]
---

# Installation

Get started with AI-Docs in minutes using Docker or set up a local development environment.

## Prerequisites

- Docker and Docker Compose (for containerized deployment)
- Node.js 20 LTS (for local development)
- pnpm (for package management)
- Git (for version control)

## Method 1: Docker

The fastest way to get started is using Docker.

Clone the repository, change into the directory, and start with Docker Compose.

The Docker setup includes:

- Docusaurus wiki server (port 3000)
- MCP server for AI integration (port 3001)
- NGINX for production serving

## Method 2: Local Development

For active development, clone the repository, enable pnpm, install dependencies, and start the development server.

The development server will start at http://localhost:3000 with hot reload enabled.

## Verify Installation

Once running, open http://localhost:3000 and you should see this welcome page.

## Next Steps

- [Quick Start Guide](./quickstart) - Create your first page
- [Writing Markdown](/wiki-docs/writing-markdown.md) - Learn markdown syntax
- [Configuration Reference](/wiki-docs/configuration.md) - Customize your wiki
