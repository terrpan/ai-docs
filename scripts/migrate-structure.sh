#!/bin/bash

# File migration script for wiki restructure
# This script moves files systematically to the new numbered structure

set -e

DOCS_DIR="/Users/danielterry/git/ai-docs/wiki/docs"
cd "$DOCS_DIR"

echo "Starting file migration..."
echo "Working directory: $DOCS_DIR"
echo ""

# Move files systematically by category

# 1. Onboarding
echo "==> Moving onboarding files..."
[ -f "onboarding/engineer-onboarding.md" ] && mv "onboarding/engineer-onboarding.md" "01-onboarding/"

# 2. Engineering
echo "==> Moving engineering files..."
[ -f "engineering/sdlc.md" ] && mv "engineering/sdlc.md" "02-engineering/"
[ -f "engineering/java-guidelines.md" ] && mv "engineering/java-guidelines.md" "02-engineering/languages-frameworks/java.md"
[ -f "languages-frameworks/nodejs-guidelines.md" ] && mv "languages-frameworks/nodejs-guidelines.md" "02-engineering/languages-frameworks/nodejs.md"
[ -f "languages-frameworks/python-guidelines.md" ] && mv "languages-frameworks/python-guidelines.md" "02-engineering/languages-frameworks/python.md"
[ -f "languages-frameworks/typescript-guidelines.md" ] && mv "languages-frameworks/typescript-guidelines.md" "02-engineering/languages-frameworks/typescript.md"
[ -f "frontend/react-guidelines.md" ] && mv "frontend/react-guidelines.md" "02-engineering/languages-frameworks/react.md"
[ -f "testing/overview.md" ] && mv "testing/overview.md" "02-engineering/testing.md"

# Architecture files
[ -f "tech-radar/overview.md" ] && mv "tech-radar/overview.md" "02-engineering/architecture/tech-radar.md"
[ -f "tech-radar/interactive.md" ] && mv "tech-radar/interactive.md" "02-engineering/architecture/interactive.md"
[ -f "reference/architecture.md" ] && mv "reference/architecture.md" "02-engineering/architecture/overview.md"

# 3. Infrastructure - Cloud
echo "==> Moving cloud files..."
[ -f "cloud/aws-architecture.md" ] && mv "cloud/aws-architecture.md" "03-infrastructure/cloud/aws-overview.md"

# 4. Infrastructure - Kubernetes
echo "==> Moving kubernetes files..."
[ -f "kubernetes/overview.md" ] && mv "kubernetes/overview.md" "03-infrastructure/kubernetes/"
[ -f "kubernetes/cluster-standards.md" ] && mv "kubernetes/cluster-standards.md" "03-infrastructure/kubernetes/"
[ -f "kubernetes/deployment-patterns.md" ] && mv "kubernetes/deployment-patterns.md" "03-infrastructure/kubernetes/"
[ -f "kubernetes/helm-best-practices.md" ] && mv "kubernetes/helm-best-practices.md" "03-infrastructure/kubernetes/"

# 5. Infrastructure - Docker
echo "==> Moving docker files..."
[ -f "docker/image-guidelines.md" ] && mv "docker/image-guidelines.md" "03-infrastructure/docker/"
[ -f "docker/optimization.md" ] && mv "docker/optimization.md" "03-infrastructure/docker/"

# 6. Infrastructure - Databases
echo "==> Moving database files..."
[ -f "databases/postgresql-guide.md" ] && mv "databases/postgresql-guide.md" "03-infrastructure/databases/postgresql.md"
[ -f "databases/redis-guide.md" ] && mv "databases/redis-guide.md" "03-infrastructure/databases/redis.md"

# 7. Infrastructure - Observability
echo "==> Moving observability files..."
[ -f "observability/overview.md" ] && mv "observability/overview.md" "03-infrastructure/observability/"

# 8. Security
echo "==> Moving security files..."
[ -f "security/overview.md" ] && mv "security/overview.md" "04-security/"

# 9. CI/CD
echo "==> Moving CI/CD files..."
[ -f "cicd/pipeline-best-practices.md" ] && mv "cicd/pipeline-best-practices.md" "05-cicd/"
[ -f "cicd/gitops-workflows.md" ] && mv "cicd/gitops-workflows.md" "05-cicd/gitops/workflows.md"

# 10. Guides
echo "==> Moving guide files..."
[ -f "guides/docker-deploy.md" ] && mv "guides/docker-deploy.md" "06-guides-and-howtos/"
[ -f "guides/mcp-setup.md" ] && mv "guides/mcp-setup.md" "06-guides-and-howtos/"

# 11. Reference
echo "==> Moving reference files..."
[ -f "reference/mcp-tools.md" ] && mv "reference/mcp-tools.md" "07-reference/tools.md"

# 12. Examples
echo "==> Moving example files..."
[ -f "examples/basic-page.md" ] && mv "examples/basic-page.md" "08-examples/"
[ -f "examples/advanced.md" ] && mv "examples/advanced.md" "08-examples/"
[ -f "examples/test-workflow.md" ] && mv "examples/test-workflow.md" "08-examples/"

# 13. Blogs
echo "==> Moving blog files..."
[ -f "blogs/index.md" ] && mv "blogs/index.md" "09-blogs/"
[ -f "blogs/aws-architecture-patterns.md" ] && mv "blogs/aws-architecture-patterns.md" "09-blogs/"
[ -f "blogs/docker-best-practices.md" ] && mv "blogs/docker-best-practices.md" "09-blogs/"
[ -f "blogs/documentation-developers-use.md" ] && mv "blogs/documentation-developers-use.md" "09-blogs/"
[ -f "blogs/gitops-journey.md" ] && mv "blogs/gitops-journey.md" "09-blogs/"
[ -f "blogs/helm-best-practices.md" ] && mv "blogs/helm-best-practices.md" "09-blogs/"
[ -f "blogs/kubernetes-debugging-tips.md" ] && mv "blogs/kubernetes-debugging-tips.md" "09-blogs/"
[ -f "blogs/microservices-observability.md" ] && mv "blogs/microservices-observability.md" "09-blogs/"

# 14. Wiki docs (documentation about the wiki itself)
echo "==> Handling wiki-docs..."
# These stay in wiki-docs/ or could move to 00-about
if [ -d "wiki-docs" ]; then
    echo "Note: wiki-docs/ directory contains meta-documentation. Consider moving to 00-about/ if needed."
fi

echo ""
echo "File migration complete!"
echo "Moved files to numbered directory structure."
