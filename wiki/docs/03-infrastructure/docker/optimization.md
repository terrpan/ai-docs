---
title: Docker Image Optimization
description: ""
sidebar_position: 2
category: Docker
tags:
  - docker
  - optimization
  - performance
  - best-practices
---

# Docker Image Optimization

This guide provides advanced techniques for optimizing Docker images to reduce size, improve build times, and enhance security.

## Image Size Reduction

### Choosing the Right Base Image

**Size Comparison:**

| Base Image        | Size  | Use Case                  |
| ----------------- | ----- | ------------------------- |
| `ubuntu:22.04`    | 77 MB | Full-featured, many tools |
| `debian:11-slim`  | 31 MB | Debian minimal            |
| `alpine:3.18`     | 7 MB  | Smallest, musl libc       |
| `distroless/base` | 20 MB | No shell, ultra-secure    |
| `scratch`         | 0 MB  | Static binaries only      |

### Alpine Linux Optimization

```dockerfile
FROM alpine:3.18

# Best practice: Combine commands and clean up in same layer
RUN apk add --no-cache \
        ca-certificates \
        tzdata \
    && addgroup -g 10000 appuser \
    && adduser -D -u 10000 -G appuser appuser

# If build dependencies needed, install and remove in one layer
RUN apk add --no-cache --virtual .build-deps \
        gcc \
        musl-dev \
        linux-headers \
    && pip install --no-cache-dir -r requirements.txt \
    && apk del .build-deps

COPY --chown=appuser:appuser . /app
WORKDIR /app
USER 10000

CMD ["./app"]
```

### Distroless Images

Distroless images contain only your application and runtime dependencies:

```dockerfile
# Build stage
FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY go.* ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o main .

# Runtime stage
FROM gcr.io/distroless/static-debian11

COPY --from=builder /app/main /app/main
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/

USER nonroot:nonroot

ENTRYPOINT ["/app/main"]
```

**Benefits:**

- No shell (improved security)
- Minimal attack surface
- Very small size
- Still includes ca-certificates and timezone data

### Multi-Architecture Images

Build for multiple platforms:

```bash
# Setup buildx
docker buildx create --use --name multiarch

# Build for multiple architectures
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --tag registry.enterprise.com/myapp:1.0.0 \
  --push \
  .
```

Dockerfile optimization for multi-arch:

```dockerfile
FROM --platform=$BUILDPLATFORM golang:1.21-alpine AS builder

ARG TARGETPLATFORM
ARG BUILDPLATFORM
ARG TARGETOS
ARG TARGETARCH

WORKDIR /app
COPY go.* ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH \
    go build -ldflags="-w -s" -o main .

FROM alpine:3.18
COPY --from=builder /app/main /app/main
ENTRYPOINT ["/app/main"]
```

## Build Performance Optimization

### BuildKit Features

Enable BuildKit for faster builds:

```bash
# Enable BuildKit
export DOCKER_BUILDKIT=1

# Or in daemon.json
{
  "features": {
    "buildkit": true
  }
}
```

### Cache Mounting

Use BuildKit cache mounts to persist cache between builds:

```dockerfile
# Go modules
FROM golang:1.21-alpine AS builder

WORKDIR /app

# Cache Go modules
COPY go.* ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download

COPY . .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go build -o main .
```

```dockerfile
# npm packages
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

COPY . .
RUN --mount=type=cache,target=/root/.npm \
    npm run build
```

```dockerfile
# Python packages
FROM python:3.11-slim AS builder

WORKDIR /app

COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt
```

### Secret Mounting

Securely pass secrets at build time without embedding them:

```dockerfile
FROM alpine:3.18

# Mount secret at build time
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    npm install private-package

# Secret is not stored in any layer
```

Build command:

```bash
docker build \
  --secret id=npmrc,src=$HOME/.npmrc \
  -t myapp:1.0.0 .
```

### Parallel Builds

Optimize for parallel execution:

```dockerfile
FROM node:18-alpine AS deps-production
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine AS deps-development
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM deps-development AS builder
COPY . .
RUN npm run build

# Final stage combines results
FROM node:18-alpine
WORKDIR /app
COPY --from=deps-production /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package*.json ./

CMD ["node", "dist/main.js"]
```

## Layer Optimization

### Understanding Layers

Each instruction creates a layer. Minimize layers while maintaining cacheability:

**❌ Bad - Too many layers:**

```dockerfile
RUN apt-get update
RUN apt-get install -y curl
RUN apt-get install -y wget
RUN apt-get install -y git
RUN rm -rf /var/lib/apt/lists/*
```

**✅ Good - Optimized layers:**

```dockerfile
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        curl \
        wget \
        git && \
    rm -rf /var/lib/apt/lists/*
```

### Layer Ordering

Order instructions by frequency of change:

```dockerfile
# 1. Base image and system packages (rarely change)
FROM node:18-alpine
RUN apk add --no-cache dumb-init

# 2. Application dependencies (change occasionally)
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# 3. Application code (changes frequently)
COPY . .
RUN npm run build

# 4. Runtime configuration (rarely changes)
USER node
EXPOSE 3000
CMD ["dumb-init", "node", "dist/main.js"]
```

### Copy Optimization

Use specific COPY instructions for better caching:

```dockerfile
# Copy only what's needed in each stage
COPY package.json package-lock.json ./
RUN npm ci

COPY src/ ./src/
COPY tsconfig.json ./
RUN npm run build

# Don't copy everything at once if not needed
# COPY . .  # This invalidates cache on any file change
```

## Runtime Optimization

### Resource Limits

Set appropriate resource limits in Dockerfile metadata:

```dockerfile
FROM node:18-alpine

# Document expected resources
LABEL resource.cpu.min="100m" \
      resource.cpu.max="1000m" \
      resource.memory.min="256Mi" \
      resource.memory.max="1Gi"

# Optimize Node.js memory
ENV NODE_OPTIONS="--max-old-space-size=768"

CMD ["node", "app.js"]
```

### JVM Optimization

```dockerfile
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app
COPY target/myapp.jar ./app.jar

# Container-aware JVM settings
ENV JAVA_OPTS="-XX:+UseContainerSupport \
               -XX:MaxRAMPercentage=75.0 \
               -XX:InitialRAMPercentage=50.0 \
               -XX:+UseG1GC \
               -XX:+UseStringDeduplication \
               -XX:+OptimizeStringConcat"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
```

### Startup Time Optimization

```dockerfile
FROM python:3.11-slim

# Precompile Python bytecode
COPY . /app
WORKDIR /app
RUN python -m compileall .

# Use optimized Python
CMD ["python", "-O", "app.py"]
```

## Advanced Techniques

### Using Scratch for Go

```dockerfile
FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY . .

# Static compilation
RUN CGO_ENABLED=0 GOOS=linux go build \
    -ldflags="-w -s -extldflags '-static'" \
    -a -installsuffix cgo \
    -o main .

# Minimal runtime - just the binary
FROM scratch

# Copy CA certificates for HTTPS
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=builder /app/main /main

ENTRYPOINT ["/main"]
```

### Dependency Vendoring

```dockerfile
# Go vendoring
FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
RUN go mod vendor

COPY . .
RUN go build -mod=vendor -o main .
```

### Binary Stripping

Remove debug symbols to reduce size:

```dockerfile
FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY . .

# Build with flags to reduce size
RUN go build \
    -ldflags="-w -s" \
    -trimpath \
    -o main .

# Strip further if needed
RUN apk add --no-cache upx && \
    upx --best --lzma main
```

## Size Analysis

### Dive Tool

Analyze layer sizes with dive:

```bash
# Install dive
curl -OL https://github.com/wagoodman/dive/releases/download/v0.11.0/dive_0.11.0_linux_amd64.tar.gz
tar -xvf dive_0.11.0_linux_amd64.tar.gz

# Analyze image
dive registry.enterprise.com/myapp:1.0.0
```

### Docker History

```bash
# View layer sizes
docker history --no-trunc registry.enterprise.com/myapp:1.0.0

# View only size column
docker history --format "{{.Size}}\t{{.CreatedBy}}" registry.enterprise.com/myapp:1.0.0
```

### Size Comparison Script

```bash
#!/bin/bash
# compare-image-sizes.sh

echo "Image,Size,Layers"

for image in "$@"; do
  size=$(docker images --format "{{.Size}}" $image)
  layers=$(docker history $image | wc -l)
  echo "$image,$size,$layers"
done
```

Usage:

```bash
./compare-image-sizes.sh \
  myapp:unoptimized \
  myapp:multi-stage \
  myapp:alpine \
  myapp:distroless
```

## Build Time Benchmarking

### Build Performance Test

```bash
#!/bin/bash
# benchmark-build.sh

IMAGE=$1
DOCKERFILE=${2:-Dockerfile}

# Clean build
echo "=== Clean Build ==="
docker builder prune -af
time docker build -t $IMAGE -f $DOCKERFILE .

# Cached build (no changes)
echo "=== Cached Build ==="
time docker build -t $IMAGE -f $DOCKERFILE .

# Cached build (code change only)
echo "=== Code Change Build ==="
touch src/app.js
time docker build -t $IMAGE -f $DOCKERFILE .
```

### BuildKit Statistics

```bash
# Enable BuildKit progress output
docker build \
  --progress=plain \
  --no-cache \
  -t myapp:1.0.0 \
  . 2>&1 | tee build.log

# Analyze build log
grep "DONE" build.log | awk '{print $3, $4, $5}'
```

## CI/CD Integration

### GitHub Actions with Cache

```yaml
name: Optimized Docker Build

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2

      - name: Cache Docker layers
        uses: actions/cache@v3
        with:
          path: /tmp/.buildx-cache
          key: ${{ runner.os }}-buildx-${{ github.sha }}
          restore-keys: |
            ${{ runner.os }}-buildx-

      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: .
          push: true
          tags: registry.enterprise.com/myapp:${{ github.sha }}
          cache-from: type=local,src=/tmp/.buildx-cache
          cache-to: type=local,dest=/tmp/.buildx-cache-new,mode=max

      - name: Move cache
        run: |
          rm -rf /tmp/.buildx-cache
          mv /tmp/.buildx-cache-new /tmp/.buildx-cache
```

### GitLab CI with Kaniko

```yaml
build:
  stage: build
  image:
    name: gcr.io/kaniko-project/executor:debug
    entrypoint: [""]
  script:
    - mkdir -p /kaniko/.docker
    - echo "{\"auths\":{\"$CI_REGISTRY\":{\"auth\":\"$(printf "%s:%s" "${CI_REGISTRY_USER}" "${CI_REGISTRY_PASSWORD}" | base64 | tr -d '\n')\"}}}" > /kaniko/.docker/config.json
    - >-
      /kaniko/executor
      --context "${CI_PROJECT_DIR}"
      --dockerfile "${CI_PROJECT_DIR}/Dockerfile"
      --destination "${CI_REGISTRY_IMAGE}:${CI_COMMIT_SHA}"
      --cache=true
      --cache-ttl=168h
      --snapshot-mode=redo
```

## Optimization Checklist

Image size:

- [ ] Using smallest appropriate base image
- [ ] Multi-stage build implemented
- [ ] Build dependencies removed
- [ ] Unnecessary files excluded (.dockerignore)
- [ ] Layers combined where appropriate
- [ ] Binary stripped if applicable

Build performance:

- [ ] BuildKit enabled
- [ ] Cache mounts used for dependencies
- [ ] Layer ordering optimized
- [ ] Parallel stages utilized
- [ ] CI/CD cache configured

Security:

- [ ] Running as non-root user
- [ ] No secrets embedded
- [ ] Minimal attack surface
- [ ] Latest security patches applied

Runtime:

- [ ] Health checks defined
- [ ] Resource limits documented
- [ ] Startup time optimized
- [ ] Runtime configuration appropriate

## Measurement Goals

### Size Targets

| Application Type  | Target Size | Maximum Size |
| ----------------- | ----------- | ------------ |
| Go microservice   | < 20 MB     | 50 MB        |
| Node.js API       | < 150 MB    | 300 MB       |
| Python API        | < 200 MB    | 400 MB       |
| Java microservice | < 250 MB    | 500 MB       |
| .NET API          | < 200 MB    | 400 MB       |

### Build Time Targets

| Build Type           | Target Time  |
| -------------------- | ------------ |
| Cached (no changes)  | < 10 seconds |
| Cached (code change) | < 30 seconds |
| Clean build          | < 5 minutes  |

## Related Documentation

- [Docker Image Guidelines](./image-guidelines)
- [Container Security](../security/container-security)
- [CI/CD Pipeline Optimization](/cicd/pipeline-optimization.md)
