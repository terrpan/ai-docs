---
title: Docker Deployment Guide
description: Deploy AI-Docs wiki using Docker and Docker Compose
sidebar_position: 999
category: Wiki-Docs
tags:
  - docker
  - deployment
  - production
  - devops
---

# Docker Deployment Guide

Learn how to deploy AI-Docs using Docker and Docker Compose for production environments.

## Prerequisites

- Docker 20.x or higher
- Docker Compose 2.x or higher
- Git (for cloning the repository)
- At least 1GB RAM available
- Port 3000 available (or configure alternate port)

## Quick Deployment

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ai-docs
```

### 2. Start Services with Docker Compose

```bash
docker compose up -d
```

This command:

- Builds the Docusaurus static site
- Creates an NGINX container to serve the site
- Starts the MCP server
- Runs all services in detached mode (background)

### 3. Verify Deployment

```bash
# Check service status
docker compose ps

# View logs
docker compose logs -f

# Test the wiki
curl http://localhost:3000
```

Access the wiki at: `http://localhost:3000`

## Production Configuration

### Environment Variables

Create a `.env` file in the project root:

```bash
# Site Configuration
SITE_URL=https://your-domain.com
BASE_URL=/

# MCP Server
DOCS_PATH=/app/docs
PORT=3001

# Docker
COMPOSE_PROJECT_NAME=ai-docs
```

### Port Configuration

To use a different port, edit `docker-compose.yml`:

```yaml
services:
  wiki:
    ports:
      - "8080:80" # Change 3000 to 8080
```

### Resource Limits

Add resource constraints for production:

```yaml
services:
  wiki:
    deploy:
      resources:
        limits:
          cpus: "0.5"
          memory: 512M
        reservations:
          cpus: "0.25"
          memory: 256M
```

## Multi-Stage Build Explained

The Dockerfile uses a multi-stage build for efficiency:

### Stage 1: Build (Node.js)

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
```

- Uses Node.js to build the static site
- Installs dependencies
- Generates production build in `build/` directory

### Stage 2: Serve (NGINX)

```dockerfile
FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

- Uses lightweight NGINX Alpine image
- Copies only the build artifacts (not source code)
- Results in ~20MB final image vs ~200MB with Node.js included

## NGINX Configuration

The included `nginx.conf` provides:

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Service Management

### Start Services

```bash
docker compose up -d
```

### Stop Services

```bash
docker compose down
```

### Restart Services

```bash
docker compose restart
```

### View Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f wiki
docker compose logs -f mcp-server
```

### Rebuild After Changes

```bash
docker compose up --build -d
```

### Clean Rebuild

```bash
# Remove containers and volumes
docker compose down -v

# Remove cached images
docker system prune -a

# Rebuild everything
docker compose up --build -d
```

## Health Checks

The wiki service includes health checks:

```yaml
healthcheck:
  test:
    ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:80"]
  interval: 30s
  timeout: 5s
  retries: 3
  start_period: 10s
```

Check health status:

```bash
docker compose ps
```

Healthy services show `healthy` status.

## Automatic Restarts

Services are configured to restart automatically:

```yaml
restart: unless-stopped
```

This ensures the wiki stays running even after:

- Docker daemon restarts
- Server reboots
- Container crashes

## Volume Mounts

### Read-Only Documentation

```yaml
volumes:
  - ./docs:/usr/share/nginx/html/docs:ro
  - ./build:/usr/share/nginx/html:ro
```

The `:ro` flag makes volumes read-only for security.

### MCP Server Volumes

```yaml
volumes:
  - ./docs:/app/docs:ro
```

MCP server reads documentation files directly.

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
    paths:
      - "docs/**"
      - "src/**"
      - "Dockerfile"
      - "docker-compose.yml"

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Build and deploy
        run: |
          docker compose up --build -d

      - name: Verify deployment
        run: |
          curl --fail http://localhost:3000 || exit 1
```

### GitLab CI Example

```yaml
deploy:
  stage: deploy
  script:
    - docker compose up --build -d
  only:
    - main
```

## Monitoring

### Container Stats

```bash
# Real-time stats
docker stats

# Specific service
docker stats ai-docs-wiki
```

### Disk Usage

```bash
# Docker system usage
docker system df

# Clean unused data
docker system prune -a
```

### Logs Rotation

Configure log limits in `docker-compose.yml`:

```yaml
services:
  wiki:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

## Security Considerations

### Run as Non-Root User

Add to Dockerfile:

```dockerfile
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs
```

### Security Headers

Add to `nginx.conf`:

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
```

### Network Isolation

Use Docker networks to isolate services:

```yaml
networks:
  frontend:
    driver: bridge
  backend:
    driver: bridge

services:
  wiki:
    networks:
      - frontend
  mcp-server:
    networks:
      - backend
```

## Backup Strategy

### Backup Documentation

```bash
# Create backup
tar -czf ai-docs-backup-$(date +%Y%m%d).tar.gz docs/

# Restore backup
tar -xzf ai-docs-backup-20251115.tar.gz
```

### Backup Docker Volumes

```bash
# Export volume
docker run --rm -v ai-docs_data:/data -v $(pwd):/backup alpine tar czf /backup/volume-backup.tar.gz /data

# Restore volume
docker run --rm -v ai-docs_data:/data -v $(pwd):/backup alpine tar xzf /backup/volume-backup.tar.gz
```

## Scaling

### Horizontal Scaling

```yaml
services:
  wiki:
    deploy:
      replicas: 3
```

Use a load balancer (nginx, HAProxy) to distribute traffic.

### Reverse Proxy

Configure Traefik or NGINX as reverse proxy:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.wiki.rule=Host(`docs.example.com`)"
  - "traefik.http.services.wiki.loadbalancer.server.port=80"
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker compose logs wiki

# Check container events
docker events

# Inspect container
docker inspect ai-docs-wiki
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port in docker-compose.yml
```

### Build Fails

```bash
# Clear build cache
docker builder prune -a

# Rebuild without cache
docker compose build --no-cache
```

### Out of Disk Space

```bash
# Remove unused images
docker image prune -a

# Remove unused volumes
docker volume prune

# Complete cleanup
docker system prune -a --volumes
```

### Performance Issues

```bash
# Check resource usage
docker stats

# Increase resources in Docker Desktop settings
# Mac: Docker Desktop → Preferences → Resources
# Linux: Edit /etc/docker/daemon.json
```

## Performance Tuning

### Build Optimization

Use `.dockerignore` to exclude unnecessary files:

```
node_modules/
.git/
*.log
.env*
README.md
docs/
```

### Multi-Platform Builds

For ARM and x86 support:

```bash
docker buildx build --platform linux/amd64,linux/arm64 -t ai-docs:latest .
```

### Layer Caching

Order Dockerfile commands from least to most frequently changing:

```dockerfile
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
```

## Production Checklist

Before deploying to production:

- [ ] Update `SITE_URL` in configuration
- [ ] Configure HTTPS/TLS certificates
- [ ] Set up automated backups
- [ ] Enable log rotation
- [ ] Configure monitoring/alerts
- [ ] Test health checks
- [ ] Verify resource limits
- [ ] Review security headers
- [ ] Test automatic restart
- [ ] Document rollback procedure
- [ ] Set up CI/CD pipeline
- [ ] Test recovery from failure

## Next Steps

- Configure HTTPS with Let's Encrypt
- Set up automated backups
- Configure monitoring with Prometheus/Grafana
- Implement blue-green deployments
- Add CDN for static assets

## Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [NGINX Documentation](https://nginx.org/en/docs/)
- [Docker Security Best Practices](https://docs.docker.com/develop/security-best-practices/)

---

**Deployment Time**: < 2 minutes from clone to running ✅
