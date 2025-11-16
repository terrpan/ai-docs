---
title: Configuration Reference
description: Complete reference for configuring AI-Docs
sidebar_position: 7
category: Wiki Docs
tags: [configuration, reference, advanced]
---

# Configuration Reference

Complete guide to configuring your AI-Docs site.

## Docusaurus Configuration

Main configuration is in docusaurus.config.ts.

### Site Metadata

Basic site information includes title, tagline, url, baseUrl, favicon, organizationName, and projectName.

### Theme Configuration

Customize appearance with navbar, logo, items, and theme settings.

### Footer

Add footer links with style, links array, and copyright information.

## Sidebar Configuration

Edit sidebars.ts to control navigation using category type with label, collapsed state, and items array.

### Sidebar Options

- type: category, doc, or link
- label: Display name
- collapsed: Start collapsed (true/false)
- items: Array of doc IDs or subcategories

## Docker Configuration

### docker-compose.yml

Service configuration defines wiki and mcp-server services with ports, volumes, and restart policies.

### Dockerfile

Multi-stage build uses Node.js for building and NGINX for serving static files.

## MCP Server Configuration

Configuration for AI integration in mcp-server directory.

### Server Options

- Port: 3001 (default)
- Docs path: ./docs
- Tool capabilities: list, search, get, categories, tags

## Environment Variables

Create .env file with site configuration, MCP server settings, and build options.

## Package Scripts

Available in package.json for start, build, serve, and deploy commands.

## Best Practices

1. Keep configuration in version control
2. Use environment variables for secrets
3. Test configuration locally before deploying
4. Document custom configuration
5. Review Docusaurus updates for breaking changes

## Resources

- Docusaurus Configuration
- Docker Compose Reference
- NGINX Configuration
