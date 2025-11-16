---
title: CI/CD Pipeline Best Practices
description: ''
sidebar_position: 2
category: Cicd
tags:
  - cicd
  - github-actions
  - gitlab-ci
  - jenkins
  - automation
---

# CI/CD Pipeline Best Practices

This document outlines enterprise standards for implementing continuous integration and continuous delivery pipelines across different CI/CD platforms.

## Pipeline Principles

### Core Requirements

All CI/CD pipelines MUST:

1. **Build Reproducibility**: Same input produces same output
2. **Fast Feedback**: Results within 10 minutes for standard builds
3. **Security First**: Scan for vulnerabilities at every stage
4. **Artifact Management**: Properly version and store artifacts
5. **Environment Parity**: Consistent environments across stages
6. **Automated Testing**: Comprehensive test coverage
7. **Rollback Capability**: Easy revert on failures

### Pipeline Stages

```
┌─────────────┐
│   Commit    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Lint      │ ← Code quality, format checking
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Build     │ ← Compile, bundle
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Test      │ ← Unit, integration tests
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Scan      │ ← Security, dependency vulnerabilities
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Package   │ ← Build container image
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Publish   │ ← Push to registry
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Deploy    │ ← Deploy to environment
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Verify    │ ← Smoke tests, health checks
└─────────────┘
```

## GitHub Actions

### Standard Workflow Structure

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  release:
    types: [published]

env:
  REGISTRY: registry.enterprise.com
  IMAGE_NAME: ${{ github.repository }}

jobs:
  lint:
    name: Code Quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Format check
        run: npm run format:check

      - name: Type check
        run: npm run type-check

  test:
    name: Test
    runs-on: ubuntu-latest
    needs: lint

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: testpassword
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Unit tests
        run: npm run test:unit

      - name: Integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://postgres:testpassword@localhost:5432/testdb

      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json
          flags: unittests

  security:
    name: Security Scan
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v3

      - name: Run Snyk security scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: "fs"
          scan-ref: "."
          format: "sarif"
          output: "trivy-results.sarif"

      - name: Upload Trivy results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: "trivy-results.sarif"

  build:
    name: Build and Push Image
    runs-on: ubuntu-latest
    needs: [test, security]
    permissions:
      contents: read
      packages: write

    outputs:
      image-tag: ${{ steps.meta.outputs.tags }}

    steps:
      - uses: actions/checkout@v3

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2

      - name: Log in to registry
        uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v4
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}
            type=sha,prefix={{branch}}-

      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          build-args: |
            VERSION=${{ github.sha }}
            BUILD_DATE=${{ github.event.repository.updated_at }}

      - name: Scan image
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: ${{ steps.meta.outputs.tags }}
          format: "sarif"
          output: "trivy-image-results.sarif"
          severity: "CRITICAL,HIGH"
          exit-code: 1

  deploy-dev:
    name: Deploy to Development
    runs-on: ubuntu-latest
    needs: build
    if: github.ref == 'refs/heads/develop'
    environment:
      name: development
      url: https://dev.api.enterprise.com

    steps:
      - uses: actions/checkout@v3

      - name: Update Kubernetes manifests
        run: |
          cd k8s/overlays/development
          kustomize edit set image \
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}

      - name: Commit and push
        run: |
          git config user.name "GitHub Actions"
          git config user.email "actions@github.com"
          git add k8s/overlays/development/
          git commit -m "deploy: update development to ${{ github.sha }}"
          git push

      - name: Wait for deployment
        run: |
          kubectl rollout status deployment/api-gateway \
            -n dev-platform-api-gateway \
            --timeout=5m

      - name: Smoke test
        run: |
          curl -f https://dev.api.enterprise.com/health || exit 1

  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: build
    if: github.ref == 'refs/heads/main'
    environment:
      name: staging
      url: https://staging.api.enterprise.com

    steps:
      - uses: actions/checkout@v3

      - name: Deploy via ArgoCD
        run: |
          argocd app set api-gateway-staging \
            --parameter image.tag=${{ github.sha }}
          argocd app sync api-gateway-staging --prune
          argocd app wait api-gateway-staging --timeout 600

  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: deploy-staging
    if: github.event_name == 'release'
    environment:
      name: production
      url: https://api.enterprise.com

    steps:
      - uses: actions/checkout@v3

      - name: Deploy via ArgoCD
        run: |
          argocd app set api-gateway-production \
            --parameter image.tag=${{ github.event.release.tag_name }}
          argocd app sync api-gateway-production --prune
          argocd app wait api-gateway-production --timeout 600

      - name: Run smoke tests
        run: npm run test:smoke -- --env=production

      - name: Notify deployment
        uses: slackapi/slack-github-action@v1
        with:
          payload: |
            {
              "text": "Production deployment complete: ${{ github.event.release.tag_name }}",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "🚀 *Production Deployment*\nVersion: ${{ github.event.release.tag_name }}\nCommit: ${{ github.sha }}"
                  }
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

### Reusable Workflows

```yaml
# .github/workflows/reusable-test.yml
name: Reusable Test Workflow

on:
  workflow_call:
    inputs:
      node-version:
        required: true
        type: string
      coverage-threshold:
        required: false
        type: number
        default: 80
    secrets:
      codecov-token:
        required: true

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: ${{ inputs.node-version }}
          cache: "npm"

      - run: npm ci
      - run: npm test

      - name: Check coverage
        run: |
          COVERAGE=$(cat coverage/coverage-summary.json | jq '.total.lines.pct')
          if (( $(echo "$COVERAGE < ${{ inputs.coverage-threshold }}" | bc -l) )); then
            echo "Coverage $COVERAGE% is below threshold ${{ inputs.coverage-threshold }}%"
            exit 1
          fi
```

Usage:

```yaml
# .github/workflows/ci.yml
jobs:
  test:
    uses: ./.github/workflows/reusable-test.yml
    with:
      node-version: "18"
      coverage-threshold: 80
    secrets:
      codecov-token: ${{ secrets.CODECOV_TOKEN }}
```

## GitLab CI/CD

### Complete Pipeline

```yaml
# .gitlab-ci.yml
stages:
  - lint
  - test
  - build
  - scan
  - deploy

variables:
  REGISTRY: registry.enterprise.com
  IMAGE_NAME: ${CI_PROJECT_PATH}
  DOCKER_DRIVER: overlay2
  DOCKER_TLS_CERTDIR: "/certs"

# Templates
.node_template: &node_template
  image: node:18-alpine
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - node_modules/
  before_script:
    - npm ci

.docker_template: &docker_template
  image: docker:24
  services:
    - docker:24-dind
  before_script:
    - echo ${CI_REGISTRY_PASSWORD} | docker login -u ${CI_REGISTRY_USER} --password-stdin ${REGISTRY}

# Lint Stage
lint:code:
  <<: *node_template
  stage: lint
  script:
    - npm run lint
    - npm run format:check
  only:
    - branches
    - merge_requests

lint:dockerfile:
  stage: lint
  image: hadolint/hadolint:latest-debian
  script:
    - hadolint Dockerfile
  only:
    - branches
    - merge_requests

# Test Stage
test:unit:
  <<: *node_template
  stage: test
  services:
    - postgres:15
  variables:
    POSTGRES_DB: testdb
    POSTGRES_USER: testuser
    POSTGRES_PASSWORD: testpassword
    DATABASE_URL: postgresql://testuser:testpassword@postgres:5432/testdb
  script:
    - npm run test:unit
    - npm run test:integration
  coverage: '/Lines\s*:\s*(\d+\.\d+)%/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: coverage/cobertura-coverage.xml
      junit: junit.xml
    paths:
      - coverage/
    expire_in: 30 days

test:e2e:
  <<: *node_template
  stage: test
  script:
    - npm run test:e2e
  only:
    - main
    - merge_requests
  when: manual

# Build Stage
build:image:
  <<: *docker_template
  stage: build
  script:
    - docker build
      --build-arg VERSION=${CI_COMMIT_SHA}
      --build-arg BUILD_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
      --cache-from ${REGISTRY}/${IMAGE_NAME}:latest
      --tag ${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_SHA}
      --tag ${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_REF_SLUG}
      .
    - docker push ${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_SHA}
    - docker push ${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_REF_SLUG}
  only:
    - main
    - develop
    - tags

# Security Scan Stage
scan:dependencies:
  <<: *node_template
  stage: scan
  script:
    - npm audit --production --audit-level=high
  allow_failure: false

scan:secrets:
  stage: scan
  image: trufflesecurity/trufflehog:latest
  script:
    - trufflehog filesystem . --json --fail
  only:
    - branches
    - merge_requests

scan:image:
  stage: scan
  image: aquasec/trivy:latest
  script:
    - trivy image
      --exit-code 1
      --severity CRITICAL,HIGH
      --format json
      --output trivy-report.json
      ${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_SHA}
  artifacts:
    reports:
      container_scanning: trivy-report.json
    expire_in: 30 days
  only:
    - main
    - develop

# Deploy Stage
.deploy_template: &deploy_template
  image: alpine/k8s:1.28.0
  before_script:
    - kubectl config use-context ${KUBE_CONTEXT}

deploy:development:
  <<: *deploy_template
  stage: deploy
  environment:
    name: development
    url: https://dev.api.enterprise.com
    on_stop: stop:development
  script:
    - kubectl set image deployment/api-gateway
      api-gateway=${REGISTRY}/${IMAGE_NAME}:${CI_COMMIT_SHA}
      -n dev-platform-api-gateway
    - kubectl rollout status deployment/api-gateway
      -n dev-platform-api-gateway
      --timeout=5m
  only:
    - develop

deploy:staging:
  <<: *deploy_template
  stage: deploy
  environment:
    name: staging
    url: https://staging.api.enterprise.com
  script:
    - argocd app set api-gateway-staging
      --parameter image.tag=${CI_COMMIT_SHA}
    - argocd app sync api-gateway-staging --prune
    - argocd app wait api-gateway-staging --timeout 600
  only:
    - main
  needs:
    - build:image
    - scan:image

deploy:production:
  <<: *deploy_template
  stage: deploy
  environment:
    name: production
    url: https://api.enterprise.com
  script:
    - argocd app set api-gateway-production
      --parameter image.tag=${CI_COMMIT_TAG}
    - argocd app sync api-gateway-production --prune
    - argocd app wait api-gateway-production --timeout 600
  only:
    - tags
  when: manual

# Cleanup job
stop:development:
  <<: *deploy_template
  stage: deploy
  environment:
    name: development
    action: stop
  script:
    - kubectl delete deployment api-gateway -n dev-platform-api-gateway
  when: manual
  only:
    - develop
```

## Jenkins Pipeline

### Declarative Pipeline

```groovy
// Jenkinsfile
@Library('enterprise-shared-library') _

pipeline {
    agent {
        kubernetes {
            yaml '''
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: node
    image: node:18-alpine
    command: ['cat']
    tty: true
  - name: docker
    image: docker:24
    command: ['cat']
    tty: true
    volumeMounts:
    - name: docker-sock
      mountPath: /var/run/docker.sock
  - name: kubectl
    image: bitnami/kubectl:latest
    command: ['cat']
    tty: true
  volumes:
  - name: docker-sock
    hostPath:
      path: /var/run/docker.sock
'''
        }
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        timestamps()
    }

    environment {
        REGISTRY = 'registry.enterprise.com'
        IMAGE_NAME = "${env.JOB_NAME}"
        IMAGE_TAG = "${env.GIT_COMMIT.take(8)}"
        SLACK_CHANNEL = '#platform-ci'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_COMMIT_MSG = sh(
                        script: 'git log -1 --pretty=%B',
                        returnStdout: true
                    ).trim()
                }
            }
        }

        stage('Lint') {
            steps {
                container('node') {
                    sh '''
                        npm ci
                        npm run lint
                        npm run format:check
                    '''
                }
            }
        }

        stage('Test') {
            parallel {
                stage('Unit Tests') {
                    steps {
                        container('node') {
                            sh 'npm run test:unit'
                        }
                    }
                }

                stage('Integration Tests') {
                    steps {
                        container('node') {
                            sh 'npm run test:integration'
                        }
                    }
                }
            }
            post {
                always {
                    junit 'test-results/**/*.xml'
                    publishHTML([
                        reportDir: 'coverage',
                        reportFiles: 'index.html',
                        reportName: 'Coverage Report'
                    ])
                }
            }
        }

        stage('Security Scan') {
            parallel {
                stage('Dependency Scan') {
                    steps {
                        container('node') {
                            sh 'npm audit --production --audit-level=high'
                        }
                    }
                }

                stage('Secret Scan') {
                    steps {
                        sh 'trufflehog filesystem . --json --fail'
                    }
                }
            }
        }

        stage('Build Image') {
            steps {
                container('docker') {
                    script {
                        docker.withRegistry("https://${REGISTRY}", 'docker-registry-credentials') {
                            def image = docker.build(
                                "${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}",
                                "--build-arg VERSION=${GIT_COMMIT} ."
                            )
                            image.push()
                            image.push('latest')
                        }
                    }
                }
            }
        }

        stage('Scan Image') {
            steps {
                sh """
                    trivy image \
                        --exit-code 1 \
                        --severity CRITICAL,HIGH \
                        ${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}
                """
            }
        }

        stage('Deploy to Dev') {
            when {
                branch 'develop'
            }
            steps {
                container('kubectl') {
                    sh """
                        kubectl set image deployment/api-gateway \
                            api-gateway=${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG} \
                            -n dev-platform-api-gateway
                        kubectl rollout status deployment/api-gateway \
                            -n dev-platform-api-gateway
                    """
                }
            }
        }

        stage('Deploy to Staging') {
            when {
                branch 'main'
            }
            steps {
                container('kubectl') {
                    sh """
                        argocd app set api-gateway-staging \
                            --parameter image.tag=${IMAGE_TAG}
                        argocd app sync api-gateway-staging --prune
                        argocd app wait api-gateway-staging --timeout 600
                    """
                }
            }
        }

        stage('Deploy to Production') {
            when {
                tag pattern: 'v\\d+\\.\\d+\\.\\d+', comparator: 'REGEXP'
            }
            steps {
                timeout(time: 1, unit: 'HOURS') {
                    input message: 'Deploy to production?', submitter: 'platform-leads'
                }

                container('kubectl') {
                    sh """
                        argocd app set api-gateway-production \
                            --parameter image.tag=${TAG_NAME}
                        argocd app sync api-gateway-production --prune
                        argocd app wait api-gateway-production --timeout 600
                    """
                }
            }
        }
    }

    post {
        success {
            slackSend(
                channel: env.SLACK_CHANNEL,
                color: 'good',
                message: "✅ Build succeeded: ${env.JOB_NAME} #${env.BUILD_NUMBER}\n${env.GIT_COMMIT_MSG}"
            )
        }
        failure {
            slackSend(
                channel: env.SLACK_CHANNEL,
                color: 'danger',
                message: "❌ Build failed: ${env.JOB_NAME} #${env.BUILD_NUMBER}\n${env.GIT_COMMIT_MSG}"
            )
        }
        always {
            cleanWs()
        }
    }
}
```

## Artifact Management

### Versioning Strategy

```bash
# Semantic versioning for releases
v1.2.3

# Branch-based for development
develop-a3f7b2c

# PR-based for pull requests
pr-123-a3f7b2c

# Date-based for nightly builds
nightly-2024-01-15
```

### Artifact Retention

| Environment       | Retention Period | Policy         |
| ----------------- | ---------------- | -------------- |
| Development       | 7 days           | Rolling window |
| Feature branches  | 30 days          | After PR close |
| Staging           | 90 days          | Keep last 20   |
| Production        | 2 years          | All versions   |
| Latest N versions | Forever          | Keep last 10   |

## Pipeline Optimization

### Caching Strategies

```yaml
# GitHub Actions - Cache dependencies
- uses: actions/cache@v3
  with:
    path: ~/.npm
    key: ${{ runner.os }}-node-${{ hashFiles('**/package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-node-

# GitLab CI - Cache node_modules
cache:
  key:
    files:
      - package-lock.json
  paths:
    - node_modules/

# Docker layer caching
- uses: docker/build-push-action@v4
  with:
    cache-from: type=gha
    cache-to: type=gha,mode=max
```

### Parallel Execution

```yaml
# Run independent jobs in parallel
jobs:
  lint:
    # ...

  test-unit:
    # ...

  test-integration:
    # ...

  security-scan:
    # ...
# All run simultaneously
```

### Conditional Execution

```yaml
# Only run expensive tests on main branch
test-e2e:
  script: npm run test:e2e
  only:
    - main
    - tags

# Skip CI for documentation changes
workflow_run:
  if: |
    !contains(github.event.head_commit.message, '[skip ci]') &&
    !contains(github.event.head_commit.message, '[ci skip]')
```

## Best Practices

### DO

✅ Fail fast - run quick checks first
✅ Use caching for dependencies
✅ Run security scans on every build
✅ Implement automated rollbacks
✅ Tag images with commit SHA
✅ Run tests in parallel
✅ Use immutable build agents
✅ Implement progressive delivery
✅ Monitor pipeline metrics
✅ Store artifacts properly

### DON'T

❌ Run long tests on every commit
❌ Store secrets in pipeline code
❌ Deploy without health checks
❌ Skip security scans
❌ Use mutable tags (latest)
❌ Deploy on pipeline failures
❌ Ignore flaky tests
❌ Over-cache everything
❌ Deploy without testing
❌ Ignore pipeline performance

## Metrics and Monitoring

### Key Metrics

```
- Build success rate
- Average build duration
- Time to deploy
- Deployment frequency
- Mean time to recovery (MTTR)
- Change failure rate
```

### Alerting

```yaml
# Alert on pipeline failures
- name: Pipeline Failure Rate
  expr: |
    (sum(rate(pipeline_runs_failed_total[1h])) /
     sum(rate(pipeline_runs_total[1h]))) > 0.1
  annotations:
    summary: "Pipeline failure rate above 10%"
```

## Related Documentation

- [GitOps Workflows](./gitops-workflows)
- [Docker Image Guidelines](/infrastructure/docker/image-guidelines)
- [Security Scanning](../security/devsecops)
- [Kubernetes Deployment](/infrastructure/kubernetes/deployment-patterns)
