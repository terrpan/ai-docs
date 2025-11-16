FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package.json tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source files
COPY src ./src

# Build TypeScript
RUN npm run build

# Verify build output exists
RUN test -f dist/index.js || (echo "Build failed: dist/index.js not found" && exit 1)

# Expose MCP server port (optional - MCP uses stdio, not network)
EXPOSE 3001

# Start MCP server
CMD ["node", "dist/index.js"]
