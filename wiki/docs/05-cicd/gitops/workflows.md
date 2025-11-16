---
title: GitOps Workflows
description: ''
sidebar_position: 1
category: Cicd
tags:
  - gitops
  - argocd
  - flux
  - deployment
  - automation
---

# GitOps Workflows

GitOps is the standard deployment methodology at our enterprise. This guide covers implementing GitOps workflows using ArgoCD and best practices for managing infrastructure as code.

## GitOps Principles

### Core Tenets

1. **Declarative**: System state described declaratively
2. **Versioned**: State stored in Git with full history
3. **Automated**: Changes applied automatically
4. **Reconciled**: Desired state continuously reconciled with actual state

### Benefits

- **Audit Trail**: Complete history of all changes
- **Rollback**: Easy revert to any previous state
- **Consistency**: Same process across all environments
- **Security**: Git access controls and approval workflows
- **Disaster Recovery**: Entire system recreatable from Git

## Repository Structure

### Monorepo Structure

```
gitops-infrastructure/
├── README.md
├── apps/
│   ├── production/
│   │   ├── api-gateway/
│   │   │   ├── kustomization.yaml
│   │   │   ├── deployment.yaml
│   │   │   ├── service.yaml
│   │   │   └── ingress.yaml
│   │   ├── user-service/
│   │   └── payment-service/
│   ├── staging/
│   └── development/
├── infrastructure/
│   ├── argocd/
│   │   ├── projects.yaml
│   │   ├── applications.yaml
│   │   └── app-of-apps.yaml
│   ├── cert-manager/
│   ├── ingress-nginx/
│   ├── prometheus/
│   └── external-secrets/
└── clusters/
    ├── prod-us-east-1/
    │   ├── cluster-config.yaml
    │   └── applications/
    ├── prod-eu-west-1/
    └── staging/
```

### App-Per-Repo Structure

```
user-service/
├── README.md
├── src/
├── tests/
├── Dockerfile
└── k8s/
    ├── base/
    │   ├── kustomization.yaml
    │   ├── deployment.yaml
    │   ├── service.yaml
    │   └── configmap.yaml
    ├── overlays/
    │   ├── development/
    │   │   ├── kustomization.yaml
    │   │   └── patches/
    │   ├── staging/
    │   │   ├── kustomization.yaml
    │   │   └── patches/
    │   └── production/
    │       ├── kustomization.yaml
    │       ├── patches/
    │       └── secrets/
    └── argocd/
        ├── application.yaml
        └── project.yaml
```

## ArgoCD Configuration

### Installing ArgoCD

```bash
# Create namespace
kubectl create namespace argocd

# Install ArgoCD
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Access ArgoCD UI
kubectl port-forward svc/argocd-server -n argocd 8080:443

# Get initial admin password
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
```

### ArgoCD Project

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AppProject
metadata:
  name: platform-services
  namespace: argocd
spec:
  description: Platform team services

  # Source repositories
  sourceRepos:
    - "https://github.com/enterprise/gitops-infrastructure"
    - "https://github.com/enterprise/*"
    - "https://charts.bitnami.com/bitnami"

  # Destination clusters and namespaces
  destinations:
    - namespace: "prod-platform-*"
      server: https://kubernetes.default.svc
      name: prod-us-east-1
    - namespace: "staging-platform-*"
      server: https://kubernetes.default.svc
      name: staging

  # Cluster resource allow list
  clusterResourceWhitelist:
    - group: ""
      kind: Namespace
    - group: "rbac.authorization.k8s.io"
      kind: ClusterRole
    - group: "rbac.authorization.k8s.io"
      kind: ClusterRoleBinding

  # Namespace resource allow list
  namespaceResourceWhitelist:
    - group: "*"
      kind: "*"

  # Roles for team access
  roles:
    - name: platform-admin
      description: Platform team admins
      policies:
        - p, proj:platform-services:platform-admin, applications, *, platform-services/*, allow
      groups:
        - platform-team

    - name: platform-developer
      description: Platform team developers
      policies:
        - p, proj:platform-services:platform-developer, applications, get, platform-services/*, allow
        - p, proj:platform-services:platform-developer, applications, sync, platform-services/*, allow
      groups:
        - platform-developers
```

### ArgoCD Application

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: api-gateway
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: platform-services

  source:
    repoURL: https://github.com/enterprise/gitops-infrastructure
    targetRevision: main
    path: apps/production/api-gateway

    # Use Kustomize
    kustomize:
      version: v5.0.0
      commonLabels:
        managed-by: argocd
        environment: production

  destination:
    server: https://kubernetes.default.svc
    namespace: prod-platform-api-gateway

  syncPolicy:
    automated:
      prune: true # Remove resources not in Git
      selfHeal: true # Auto-sync when cluster drift detected
      allowEmpty: false

    syncOptions:
      - CreateNamespace=true
      - PrunePropagationPolicy=foreground
      - PruneLast=true

    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m

  # Health assessment
  ignoreDifferences:
    - group: apps
      kind: Deployment
      jsonPointers:
        - /spec/replicas # Ignore if HPA manages replicas

  # Notifications
  annotations:
    notifications.argoproj.io/subscribe.on-sync-succeeded.slack: platform-deployments
    notifications.argoproj.io/subscribe.on-sync-failed.slack: platform-alerts
```

### App of Apps Pattern

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: production-apps
  namespace: argocd
spec:
  project: default

  source:
    repoURL: https://github.com/enterprise/gitops-infrastructure
    targetRevision: main
    path: clusters/prod-us-east-1/applications

  destination:
    server: https://kubernetes.default.svc
    namespace: argocd

  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

## Kustomize Patterns

### Base Configuration

```yaml
# base/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: default

commonLabels:
  app: user-service
  team: platform

commonAnnotations:
  documentation: "https://wiki.enterprise.com/user-service"

resources:
  - deployment.yaml
  - service.yaml
  - serviceaccount.yaml
  - configmap.yaml

configMapGenerator:
  - name: user-service-config
    literals:
      - LOG_LEVEL=info
      - CACHE_ENABLED=true
    files:
      - config/application.properties

images:
  - name: user-service
    newName: registry.enterprise.com/user-service
    newTag: 1.0.0
```

### Production Overlay

```yaml
# overlays/production/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: prod-platform-user-service

bases:
  - ../../base

commonLabels:
  environment: production

replicas:
  - name: user-service
    count: 10

images:
  - name: user-service
    newTag: 2.3.1 # Override tag

configMapGenerator:
  - name: user-service-config
    behavior: merge
    literals:
      - LOG_LEVEL=warn
      - CACHE_ENABLED=true
      - RATE_LIMIT=1000

patches:
  - path: patches/resources.yaml
  - path: patches/ingress.yaml
  - path: patches/hpa.yaml

resources:
  - pdb.yaml
  - networkpolicy.yaml
```

### Resource Patches

```yaml
# overlays/production/patches/resources.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: user-service
spec:
  template:
    spec:
      containers:
        - name: user-service
          resources:
            requests:
              memory: "1Gi"
              cpu: "500m"
            limits:
              memory: "2Gi"
              cpu: "2000m"
```

## Helm with ArgoCD

### Helm Application

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: postgresql
  namespace: argocd
spec:
  project: platform-services

  source:
    repoURL: https://charts.bitnami.com/bitnami
    chart: postgresql
    targetRevision: 12.1.9

    helm:
      releaseName: postgresql

      values: |
        auth:
          existingSecret: postgresql-secrets

        primary:
          resources:
            requests:
              memory: 2Gi
              cpu: 1000m
            limits:
              memory: 4Gi
              cpu: 2000m

          persistence:
            enabled: true
            size: 100Gi
            storageClass: fast-ssd

        metrics:
          enabled: true
          serviceMonitor:
            enabled: true

      # Or reference values file
      # valueFiles:
      #   - values-production.yaml

  destination:
    server: https://kubernetes.default.svc
    namespace: prod-platform-database

  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

## Workflow Examples

### Feature Branch Workflow

```bash
# 1. Create feature branch
git checkout -b feature/add-caching

# 2. Make changes to manifests
vim apps/development/api-gateway/deployment.yaml

# 3. Test with kustomize
kustomize build apps/development/api-gateway

# 4. Commit and push
git add apps/development/api-gateway/
git commit -m "feat: add Redis caching to API gateway"
git push origin feature/add-caching

# 5. Create PR - ArgoCD will show diff in preview

# 6. After approval, merge to main
# ArgoCD automatically syncs to development

# 7. Promote to staging
git checkout main
git pull
cp -r apps/development/api-gateway apps/staging/
vim apps/staging/api-gateway/kustomization.yaml  # Update tag
git commit -m "promote: API gateway to staging"
git push

# 8. After validation, promote to production
cp -r apps/staging/api-gateway apps/production/
vim apps/production/api-gateway/kustomization.yaml
git commit -m "promote: API gateway to production"
git push
```

### Rollback Workflow

```bash
# Find previous working commit
git log --oneline apps/production/api-gateway/

# Revert to previous version
git revert HEAD
git push

# Or reset to specific commit
git checkout apps/production/api-gateway/deployment.yaml <commit-hash>
git commit -m "rollback: API gateway to version 2.2.1"
git push

# ArgoCD will automatically sync the rollback
```

### Emergency Hotfix

```bash
# 1. Create hotfix branch from production tag
git checkout -b hotfix/security-patch production-v2.3.1

# 2. Apply fix
vim apps/production/api-gateway/deployment.yaml
# Update image tag to 2.3.2

# 3. Fast-track approval
git commit -m "hotfix: security vulnerability patch"
git push origin hotfix/security-patch

# 4. After emergency approval, merge to main
# ArgoCD syncs immediately

# 5. Create release tag
git tag -a production-v2.3.2 -m "Security hotfix"
git push --tags
```

## Progressive Delivery

### Canary Deployment with Argo Rollouts

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: api-gateway
spec:
  replicas: 10

  strategy:
    canary:
      steps:
        - setWeight: 10
        - pause: { duration: 5m }
        - setWeight: 25
        - pause: { duration: 5m }
        - setWeight: 50
        - pause: { duration: 10m }
        - setWeight: 75
        - pause: { duration: 5m }

      # Automated analysis
      analysis:
        templates:
          - templateName: error-rate
          - templateName: latency
        args:
          - name: service-name
            value: api-gateway

      # Automatic rollback on failure
      canaryService: api-gateway-canary
      stableService: api-gateway-stable

  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
        - name: api-gateway
          image: registry.enterprise.com/api-gateway:2.0.0
```

### Analysis Template

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: error-rate
spec:
  args:
    - name: service-name

  metrics:
    - name: error-rate
      interval: 1m
      count: 5
      successCondition: result[0] < 0.01
      failureLimit: 3
      provider:
        prometheus:
          address: http://prometheus:9090
          query: |
            sum(rate(http_requests_total{
              job="{{args.service-name}}",
              status=~"5.."
            }[1m])) /
            sum(rate(http_requests_total{
              job="{{args.service-name}}"
            }[1m]))
```

## Security Best Practices

### Repository Access Control

```yaml
# GitHub CODEOWNERS file
# Production requires platform team approval
/apps/production/ @enterprise/platform-team-leads
/clusters/prod-* @enterprise/platform-team-leads

# Staging requires any platform team member
/apps/staging/ @enterprise/platform-team

# Infrastructure changes require security review
/infrastructure/ @enterprise/platform-team-leads @enterprise/security-team
```

### Branch Protection

```yaml
# .github/workflows/validate.yml
name: Validate Manifests

on:
  pull_request:
    paths:
      - "apps/**"
      - "infrastructure/**"

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Validate Kubernetes manifests
        run: |
          for file in $(find apps/ infrastructure/ -name "*.yaml"); do
            kubectl apply --dry-run=client -f $file
          done

      - name: Kustomize build
        run: |
          for overlay in apps/*/; do
            kustomize build $overlay
          done

      - name: Security scan
        run: |
          kustomize build apps/production/ | \
            kubesec scan -

      - name: Policy validation with OPA
        run: |
          kustomize build apps/production/ | \
            conftest test -p policies/ -
```

### Secret Management

```yaml
# Use External Secrets Operator, never commit secrets
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: api-gateway-secrets
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-backend
    kind: SecretStore
  target:
    name: api-gateway-secrets
    creationPolicy: Owner
  data:
    - secretKey: database-password
      remoteRef:
        key: secret/data/prod/api-gateway
        property: db_password
```

## Monitoring and Alerting

### ArgoCD Notifications

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: argocd-notifications-cm
  namespace: argocd
data:
  service.slack: |
    token: $slack-token

  template.app-deployed: |
    message: |
      Application {{.app.metadata.name}} has been deployed!
      Revision: {{.app.status.sync.revision}}
      Environment: {{.app.metadata.labels.environment}}

  template.app-health-degraded: |
    message: |
      :warning: Application {{.app.metadata.name}} is degraded!
      Health: {{.app.status.health.status}}

  trigger.on-deployed: |
    - when: app.status.operationState.phase in ['Succeeded']
      send: [app-deployed]

  trigger.on-health-degraded: |
    - when: app.status.health.status == 'Degraded'
      send: [app-health-degraded]
```

### Metrics

```bash
# Key ArgoCD metrics to monitor
- argocd_app_sync_total
- argocd_app_health_status
- argocd_app_reconcile_duration
- argocd_git_request_duration
- argocd_cluster_api_request_duration
```

## Troubleshooting

### Application Out of Sync

```bash
# Check application status
argocd app get api-gateway

# View diff
argocd app diff api-gateway

# Hard refresh (bypass cache)
argocd app get api-gateway --hard-refresh

# Force sync
argocd app sync api-gateway --force
```

### Sync Failures

```bash
# Check sync logs
argocd app logs api-gateway --follow

# View recent sync history
argocd app history api-gateway

# Rollback to previous version
argocd app rollback api-gateway <history-id>
```

### Resource Pruning Issues

```yaml
# Prevent resource from being pruned
apiVersion: v1
kind: ConfigMap
metadata:
  name: legacy-config
  annotations:
    argocd.argoproj.io/sync-options: Prune=false
data:
  key: value
```

## Best Practices

### DO

✅ Use declarative configurations
✅ Store everything in Git
✅ Implement branch protection
✅ Use automated syncing with caution
✅ Enable self-healing for production
✅ Implement progressive delivery
✅ Monitor sync health and duration
✅ Use app-of-apps pattern for organization
✅ Separate config by environment
✅ Implement proper RBAC

### DON'T

❌ Make manual changes to clusters
❌ Store secrets in Git
❌ Use `kubectl apply` in production
❌ Skip code review for production changes
❌ Auto-sync without testing
❌ Ignore sync failures
❌ Deploy without health checks
❌ Use latest tags
❌ Skip validation pipelines

## Migration from Imperative

### Phase 1: Documentation

```bash
# Export existing resources
kubectl get all -n production -o yaml > current-state.yaml

# Organize into logical applications
mkdir -p apps/production/
# Split current-state.yaml into separate files
```

### Phase 2: GitOps Setup

```bash
# Initialize Git repository
git init gitops-infrastructure
cd gitops-infrastructure

# Commit current state
git add apps/
git commit -m "Initial commit: current production state"
git push
```

### Phase 3: ArgoCD Installation

```bash
# Install ArgoCD
kubectl apply -n argocd -f argocd-install.yaml

# Create applications
argocd app create api-gateway \
  --repo https://github.com/enterprise/gitops-infrastructure \
  --path apps/production/api-gateway \
  --dest-server https://kubernetes.default.svc \
  --dest-namespace prod-platform-api-gateway \
  --sync-option CreateNamespace=true
```

### Phase 4: Enable Automation

```yaml
# Start with manual sync
spec:
  syncPolicy: {}

# After validation, enable automated sync
spec:
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

## Related Documentation

- [Kubernetes Deployment Patterns](/infrastructure/kubernetes/deployment-patterns)
- [CI/CD Pipeline Setup](./pipeline-setup)
- [Helm Best Practices](/infrastructure/kubernetes/helm-best-practices)
- [Security Guidelines](../security/devsecops)
