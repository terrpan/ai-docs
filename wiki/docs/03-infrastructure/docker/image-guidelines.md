---
title: Docker Image Guidelines
description: ""
sidebar_position: 1
category: Docker
tags:
  - docker
  - containers
  - best-practices
  - security
---

# Docker Image Guidelines

This document outlines the enterprise standards for building, securing, and maintaining Docker container images.

## Image Naming Standards

### Naming Convention

All Docker images MUST follow this naming pattern:

```
<registry>/<organization>/<repository>:<tag>
```

Examples:

```
registry.enterprise.com/platform/api-gateway:1.5.2
registry.enterprise.com/data/spark-processor:3.2.1-java11
registry.enterprise.com/frontend/react-app:2.0.0-alpine
```

### Tag Strategy

**Production Images:**

- Use semantic versioning: `1.5.2`
- Include variant suffixes: `1.5.2-alpine`, `1.5.2-slim`
- NEVER use `latest` in production

**Development Images:**

- Use branch-sha format: `feature-auth-a3f7b2c`
- Use environment prefix: `dev-1.5.2`, `staging-1.5.2`

## Dockerfile Best Practices

### Multi-Stage Builds

Use multi-stage builds to minimize image size:

```dockerfile
# Stage 1: Build
FROM maven:3.9-eclipse-temurin-17 AS builder

WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline

COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: Runtime
FROM eclipse-temurin:17-jre-alpine

# Create non-root user
RUN addgroup -g 10000 appuser && \
    adduser -D -u 10000 -G appuser appuser

WORKDIR /app

# Copy only the built artifact
COPY --from=builder /app/target/myapp.jar ./app.jar

# Set ownership
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER 10000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

EXPOSE 8080

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
```

### Node.js Application

```dockerfile
# Stage 1: Dependencies
FROM node:18-alpine AS deps

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && \
    npm cache clean --force

# Stage 2: Build
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 3: Runtime
FROM node:18-alpine

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 10000 nodejs && \
    adduser -D -u 10000 -G nodejs nodejs

WORKDIR /app

# Copy dependencies
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy built application
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --chown=nodejs:nodejs package*.json ./

USER 10000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node healthcheck.js || exit 1

EXPOSE 3000

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
```

### Python Application

```dockerfile
# Stage 1: Builder
FROM python:3.11-slim AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --user --no-cache-dir -r requirements.txt

# Stage 2: Runtime
FROM python:3.11-slim

# Install runtime dependencies only
RUN apt-get update && \
    apt-get install -y --no-install-recommends libpq5 && \
    rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN useradd -m -u 10000 -s /bin/bash appuser

WORKDIR /app

# Copy Python dependencies from builder
COPY --from=builder --chown=appuser:appuser /root/.local /home/appuser/.local

# Copy application code
COPY --chown=appuser:appuser . .

# Update PATH
ENV PATH=/home/appuser/.local/bin:$PATH

USER 10000

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD python healthcheck.py || exit 1

EXPOSE 8000

CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "4", "app:app"]
```

### .NET Application

```dockerfile
# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /src
COPY ["MyApp/MyApp.csproj", "MyApp/"]
RUN dotnet restore "MyApp/MyApp.csproj"

COPY . .
WORKDIR "/src/MyApp"
RUN dotnet build "MyApp.csproj" -c Release -o /app/build

# Stage 2: Publish
FROM build AS publish
RUN dotnet publish "MyApp.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 3: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine

# Create non-root user
RUN addgroup -g 10000 dotnet && \
    adduser -D -u 10000 -G dotnet dotnet

WORKDIR /app
COPY --from=publish --chown=dotnet:dotnet /app/publish .

USER 10000

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

EXPOSE 8080

ENTRYPOINT ["dotnet", "MyApp.dll"]
```

## Security Best Practices

### Base Image Selection

**Approved Base Images:**

| Language | Recommended Base Image                                | Notes                         |
| -------- | ----------------------------------------------------- | ----------------------------- |
| Java     | `eclipse-temurin:17-jre-alpine`                       | OpenJDK, minimal footprint    |
| Node.js  | `node:18-alpine`                                      | LTS version, Alpine Linux     |
| Python   | `python:3.11-slim`                                    | Slim variant for smaller size |
| .NET     | `mcr.microsoft.com/dotnet/aspnet:8.0-alpine`          | ASP.NET runtime               |
| Go       | `golang:1.21-alpine` (build), `alpine:3.18` (runtime) | Static binaries               |
| Nginx    | `nginx:1.25-alpine`                                   | Official Alpine variant       |

**Requirements:**

- Use specific version tags (not `latest`)
- Prefer Alpine or slim variants
- Use official images from verified publishers
- Keep base images updated

### Security Hardening

```dockerfile
FROM node:18-alpine

# Update packages and remove vulnerabilities
RUN apk update && \
    apk upgrade && \
    apk add --no-cache dumb-init && \
    rm -rf /var/cache/apk/*

# Create non-root user with no shell
RUN addgroup -g 10000 -S appgroup && \
    adduser -u 10000 -S -G appgroup -s /sbin/nologin appuser

# Set up application directory with proper permissions
WORKDIR /app
COPY --chown=appuser:appgroup . .

# Remove unnecessary files
RUN find /app -name "*.md" -type f -delete && \
    find /app -name "test" -type d -exec rm -rf {} + || true

# Drop all capabilities
USER 10000

# Read-only root filesystem (requires tmpfs mounts)
# Set in Kubernetes deployment
```

### Secrets Management

**❌ NEVER do this:**

```dockerfile
# BAD - Hardcoded secrets
ENV DATABASE_PASSWORD=secretpassword123

# BAD - Copying secrets into image
COPY .env /app/.env

# BAD - Downloading with hardcoded credentials
RUN curl -u admin:password https://artifacts.enterprise.com/package.zip
```

**✅ Do this instead:**

```dockerfile
# GOOD - Use build arguments for build-time secrets
ARG ARTIFACT_TOKEN
RUN --mount=type=secret,id=artifact_token \
    curl -H "Authorization: Bearer $(cat /run/secrets/artifact_token)" \
    https://artifacts.enterprise.com/package.zip -o package.zip

# GOOD - Runtime secrets passed via environment or mounted volumes
# (configured in Kubernetes, not in Dockerfile)
```

## Image Optimization

### Layer Caching

Order Dockerfile instructions from least to most frequently changed:

```dockerfile
FROM node:18-alpine

# 1. System dependencies (rarely change)
RUN apk add --no-cache dumb-init

# 2. Application dependencies (change occasionally)
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# 3. Application code (changes frequently)
COPY . .

# Build step
RUN npm run build
```

### Size Optimization

```dockerfile
FROM python:3.11-slim

# Combine RUN commands to reduce layers
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        gcc \
        libpq-dev && \
    pip install --no-cache-dir -r requirements.txt && \
    apt-get remove -y gcc && \
    apt-get autoremove -y && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Use .dockerignore to exclude unnecessary files
```

### .dockerignore Template

```
# Version control
.git
.gitignore
.gitattributes

# CI/CD
.github
.gitlab-ci.yml
Jenkinsfile

# Documentation
*.md
docs/
LICENSE

# Development files
.vscode
.idea
*.swp
*.swo
*~

# Test files
test/
tests/
**/*_test.go
**/*.test.js
coverage/
.coverage

# Dependencies (handled by dependency managers)
node_modules/
venv/
__pycache__/
*.pyc
target/
bin/
obj/

# Build artifacts (except what's needed)
dist/
build/
*.log

# Environment files
.env
.env.local
*.key
*.pem
```

## Image Scanning

### Mandatory Scanning

All images MUST be scanned before deployment:

```bash
# Trivy scan (integrated in CI/CD)
trivy image --severity HIGH,CRITICAL registry.enterprise.com/myapp:1.0.0

# Fail build if HIGH or CRITICAL vulnerabilities found
trivy image --exit-code 1 --severity HIGH,CRITICAL registry.enterprise.com/myapp:1.0.0
```

### Scanning in CI/CD

```yaml
# GitHub Actions example
name: Build and Scan

jobs:
  build-and-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Build image
        run: docker build -t myapp:${{ github.sha }} .

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: myapp:${{ github.sha }}
          format: "sarif"
          output: "trivy-results.sarif"
          severity: "CRITICAL,HIGH"
          exit-code: 1

      - name: Upload Trivy results to GitHub Security
        uses: github/codeql-action/upload-sarif@v2
        if: always()
        with:
          sarif_file: "trivy-results.sarif"
```

## Container Registry Standards

### Registry Hierarchy

```
registry.enterprise.com/
├── platform/          # Platform team services
├── data/              # Data engineering
├── frontend/          # Frontend applications
├── backend/           # Backend services
├── ml/                # Machine learning models
└── infrastructure/    # Infrastructure tooling
```

### Image Lifecycle

**Retention Policy:**

- Development images: 30 days
- Staging images: 90 days
- Production images: 2 years
- Latest 10 tags per repository: Always retained

**Cleanup Script:**

```bash
#!/bin/bash
# cleanup-old-images.sh

REGISTRY="registry.enterprise.com"
REPO="$1"
DAYS_OLD=30

# List all tags older than DAYS_OLD
OLD_TAGS=$(curl -s -X GET "https://${REGISTRY}/v2/${REPO}/tags/list" | \
  jq -r '.tags[]' | \
  while read tag; do
    CREATED=$(crane manifest ${REGISTRY}/${REPO}:${tag} | \
      jq -r '.created')
    if [ $(date -d "$CREATED" +%s) -lt $(date -d "${DAYS_OLD} days ago" +%s) ]; then
      echo $tag
    fi
  done)

# Delete old tags
for tag in $OLD_TAGS; do
  echo "Deleting ${REGISTRY}/${REPO}:${tag}"
  crane delete ${REGISTRY}/${REPO}:${tag}
done
```

## Image Signing

### Cosign Integration

All production images MUST be signed:

```bash
# Sign image
cosign sign --key cosign.key registry.enterprise.com/myapp:1.0.0

# Verify signature
cosign verify --key cosign.pub registry.enterprise.com/myapp:1.0.0
```

### Admission Controller Policy

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: cosign-policy
data:
  policy.rego: |
    package cosign

    deny[msg] {
      input.request.kind.kind == "Pod"
      image := input.request.object.spec.containers[_].image
      not image_signed(image)
      msg := sprintf("Image %v is not signed", [image])
    }

    image_signed(image) {
      # Check if image is signed with our key
      # Implementation depends on admission controller
    }
```

## Troubleshooting

### Image Build Failures

```bash
# Build with detailed output
docker build --progress=plain --no-cache -t myapp:debug .

# Inspect intermediate layers
docker build --target builder -t myapp:builder .
docker run -it myapp:builder /bin/sh

# Check layer sizes
docker history myapp:1.0.0
```

### Security Scan Failures

```bash
# Generate detailed report
trivy image --format json --output results.json registry.enterprise.com/myapp:1.0.0

# Ignore specific vulnerabilities (use sparingly)
trivy image --ignorefile .trivyignore registry.enterprise.com/myapp:1.0.0
```

## Image Testing

### Automated Tests

```bash
#!/bin/bash
# test-image.sh

IMAGE=$1

# Test 1: Image can start
docker run -d --name test-container $IMAGE
sleep 5
if [ $(docker ps -q -f name=test-container | wc -l) -eq 0 ]; then
  echo "FAIL: Container failed to start"
  exit 1
fi

# Test 2: Health check passes
docker exec test-container wget -q --spider http://localhost:8080/health
if [ $? -ne 0 ]; then
  echo "FAIL: Health check failed"
  exit 1
fi

# Test 3: Running as non-root
USER=$(docker exec test-container id -u)
if [ "$USER" == "0" ]; then
  echo "FAIL: Container running as root"
  exit 1
fi

# Test 4: No high/critical vulnerabilities
trivy image --exit-code 1 --severity HIGH,CRITICAL $IMAGE

# Cleanup
docker rm -f test-container

echo "SUCCESS: All tests passed"
```

## Compliance Checklist

Before promoting an image to production:

- [ ] Built from approved base image
- [ ] Multi-stage build used to minimize size
- [ ] Runs as non-root user (UID > 10000)
- [ ] No secrets embedded in image
- [ ] Health check defined
- [ ] Security scan passed (no HIGH/CRITICAL vulnerabilities)
- [ ] Image signed with Cosign
- [ ] Tagged with semantic version
- [ ] Documentation updated
- [ ] Tested in staging environment

## Related Documentation

- [Container Security Guidelines](../security/container-security)
- [Docker Optimization Techniques](./optimization)
- [Kubernetes Deployment Standards](/infrastructure/kubernetes/cluster-standards)
- [CI/CD Pipeline Configuration](/cicd/pipeline-setup.md)
