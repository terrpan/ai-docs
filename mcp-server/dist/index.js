#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { createServer } from 'node:http';
import { RAGSearchIndex } from './utils/rag-search-index.js';
import { getArticle } from './tools/get-article.js';
import { listArticles } from './tools/list-articles.js';
import { getCategories } from './tools/get-categories.js';
import { getTags } from './tools/get-tags.js';
import { searchArticles } from './tools/search-articles.js';
/**
 * AI-Docs MCP Server (HTTP Transport)
 * Provides tools for accessing wiki articles via Model Context Protocol over HTTP
 *
 * NOTE: This server queries ChromaDB only. Documents must be indexed
 * separately using: docker compose --profile indexing up indexer
 */
class AIDocsMCPServer {
    server;
    searchIndex;
    constructor() {
        this.server = new Server({
            name: 'ai-docs-mcp-server',
            version: '0.1.0',
        }, {
            capabilities: {
                tools: {},
            },
        });
        // Query-only mode - no file access needed
        this.searchIndex = new RAGSearchIndex('');
        this.setupHandlers();
    }
    setupHandlers() {
        // List available tools
        this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
            tools: [
                {
                    name: 'get_article',
                    description: 'Fetch a single wiki article by title or slug. Returns the full article content with metadata.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            identifier: {
                                type: 'string',
                                description: 'Article slug (e.g., "getting-started") or title (e.g., "Getting Started")',
                            },
                        },
                        required: ['identifier'],
                    },
                },
                {
                    name: 'list_articles',
                    description: 'List all available wiki articles with optional filtering by category or tag. Supports pagination.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            category: {
                                type: 'string',
                                description: 'Filter by category (optional)',
                            },
                            tag: {
                                type: 'string',
                                description: 'Filter by tag (optional)',
                            },
                            limit: {
                                type: 'number',
                                description: 'Maximum number of results (default: 50, max: 100)',
                                default: 50,
                            },
                            offset: {
                                type: 'number',
                                description: 'Pagination offset (default: 0)',
                                default: 0,
                            },
                        },
                    },
                },
                {
                    name: 'search_articles',
                    description: 'Search across all wiki articles using text matching. Ranks results by relevance based on title, description, tags, and content matches.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            query: {
                                type: 'string',
                                description: 'Search query (minimum 2 characters)',
                            },
                            maxResults: {
                                type: 'number',
                                description: 'Maximum number of results (default: 10, max: 50)',
                                default: 10,
                            },
                            categories: {
                                type: 'array',
                                items: { type: 'string' },
                                description: 'Limit search to specific categories (optional)',
                            },
                        },
                        required: ['query'],
                    },
                },
                {
                    name: 'get_categories',
                    description: 'Get all available categories with article counts. Useful for browsing the wiki structure.',
                    inputSchema: {
                        type: 'object',
                        properties: {},
                    },
                },
                {
                    name: 'get_tags',
                    description: 'Get all available tags with article counts. Helps discover topics and filter articles.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            minCount: {
                                type: 'number',
                                description: 'Minimum article count per tag (default: 1)',
                                default: 1,
                            },
                        },
                    },
                },
            ],
        }));
        // Handle tool calls
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            try {
                switch (name) {
                    case 'get_article': {
                        const result = await getArticle(args, this.searchIndex);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: JSON.stringify(result, null, 2),
                                },
                            ],
                        };
                    }
                    case 'list_articles': {
                        const result = await listArticles(args, this.searchIndex);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: JSON.stringify(result, null, 2),
                                },
                            ],
                        };
                    }
                    case 'search_articles': {
                        const result = await searchArticles(args, this.searchIndex);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: JSON.stringify(result, null, 2),
                                },
                            ],
                        };
                    }
                    case 'get_categories': {
                        const result = await getCategories(args, this.searchIndex);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: JSON.stringify(result, null, 2),
                                },
                            ],
                        };
                    }
                    case 'get_tags': {
                        const result = await getTags(args, this.searchIndex);
                        return {
                            content: [
                                {
                                    type: 'text',
                                    text: JSON.stringify(result, null, 2),
                                },
                            ],
                        };
                    }
                    default:
                        throw new Error(`Unknown tool: ${name}`);
                }
            }
            catch (error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                success: false,
                                error: error instanceof Error ? error.message : String(error),
                            }, null, 2),
                        },
                    ],
                    isError: true,
                };
            }
        });
    }
    async start() {
        const port = parseInt(process.env.PORT || '3001', 10);
        console.error('Initializing AI-Docs MCP Server (HTTP)...');
        console.error('NOTE: Documents must be indexed separately using the indexer service');
        console.error(`ChromaDB: ${process.env.CHROMADB_HOST || 'localhost'}:${process.env.CHROMADB_PORT || '8000'}`);
        console.error(`Embedding Service: ${process.env.EMBEDDING_SERVICE_URL || 'http://localhost:8001'}`);
        console.error(`Server will listen on port: ${port}`);
        try {
            // Initialize ChromaDB connection (no file reading)
            await this.searchIndex.initializeQueryOnly();
            // Create HTTP server with MCP transport
            const httpServer = createServer(async (req, res) => {
                // Enable CORS
                res.setHeader('Access-Control-Allow-Origin', '*');
                res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
                res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Session-Id');
                if (req.method === 'OPTIONS') {
                    res.writeHead(204);
                    res.end();
                    return;
                }
                // Health check endpoint
                if (req.url === '/health' && req.method === 'GET') {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ status: 'ok' }));
                    return;
                }
                // MCP endpoint
                if (req.url === '/mcp' || req.url === '/') {
                    // Parse request body for POST requests
                    let body = undefined;
                    if (req.method === 'POST' || req.method === 'DELETE') {
                        const chunks = [];
                        for await (const chunk of req) {
                            chunks.push(chunk);
                        }
                        const bodyText = Buffer.concat(chunks).toString();
                        if (bodyText) {
                            try {
                                body = JSON.parse(bodyText);
                            }
                            catch (e) {
                                res.writeHead(400, { 'Content-Type': 'application/json' });
                                res.end(JSON.stringify({ error: 'Invalid JSON' }));
                                return;
                            }
                        }
                    }
                    // Create transport for this request (stateless mode)
                    const transport = new StreamableHTTPServerTransport({
                        sessionIdGenerator: undefined, // Stateless mode
                    });
                    await this.server.connect(transport);
                    await transport.handleRequest(req, res, body);
                    return;
                }
                // 404 for unknown routes
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Not found' }));
            });
            httpServer.listen(port, () => {
                console.error(`AI-Docs MCP Server ready on port ${port} (HTTP transport, query-only mode)`);
                console.error(`Access at: http://localhost:${port}/mcp`);
            });
        }
        catch (error) {
            console.error('Failed to start server:', error);
            process.exit(1);
        }
    }
}
// Start the server
const server = new AIDocsMCPServer();
server.start().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map