---
slug: gitops-journey
title: 'Our Journey to GitOps: Lessons Learned'
description: Real-world insights from implementing GitOps in production
date: '2025-11-16'
authors:
  - name: Platform Team
    title: Engineering
tags:
  - gitops
  - cicd
  - argocd
  - flux
  - devops
  - automation
---

# Our Journey to GitOps: Lessons Learned

GitOps promised us declarative infrastructure, automated deployments, and git-based audit trails. Here's what actually happened when we adopted it in production.

## Why We Chose GitOps

Before GitOps, our deployment process was fragmented:

- Manual kubectl applies in production
- Inconsistent environments
- No clear audit trail
- Risky rollbacks
- Configuration drift between clusters

We needed a better way. GitOps offered a compelling vision: **Git as the single source of truth**.

## The GitOps Principles

We built our strategy around four core principles:

1. **Declarative Configuration**: Everything defined in Git
2. **Version Controlled**: Complete history and auditability
3. **Automated Synchronization**: Changes automatically applied
4. **Continuous Reconciliation**: Drift detection and correction

## Tool Selection: ArgoCD vs Flux

We evaluated both popular options:

### ArgoCD

**Pros:**

- Excellent UI for visualization
- Built-in RBAC integration
- Multi-cluster management
- Easy rollback capability

**Cons:**

- More complex setup
- Higher resource usage
- Additional component to manage

### Flux

**Pros:**

- Lightweight and GitOps-native
- Tight Kubernetes integration
- Strong Helm support
- GitOps Toolkit flexibility

**Cons:**

- Limited UI (requires Weave GitOps)
- Steeper learning curve
- Less mature multi-cluster support

**Our Choice**: We went with ArgoCD for its superior UI and team familiarity, but Flux would have been equally valid.

## Implementation Strategy

### Phase 1: Non-Production Environments (Week 1-2)

Started with development clusters:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: myapp-dev
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/org/k8s-manifests
    targetRevision: main
    path: apps/myapp/dev
  destination:
    server: https://kubernetes.default.svc
    namespace: myapp-dev
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

**Key Learnings**:

- Start with auto-sync disabled
- Test sync windows thoroughly
- Document the git structure clearly

### Phase 2: Staging Environment (Week 3-4)

Introduced promotion workflows:

```
main branch → dev environment
staging branch → staging environment
production branch → production environment
```

**Key Learnings**:

- Branch-based promotion works well initially
- Consider git tags for production later
- Automated testing between environments is crucial

### Phase 3: Production Rollout (Week 5-6)

Enabled production with safeguards:

```yaml
syncPolicy:
  automated:
    prune: false # Manual approval for deletions
    selfHeal: false # Manual sync in production
  syncOptions:
    - CreateNamespace=true
  retry:
    limit: 5
    backoff:
      duration: 5s
      factor: 2
      maxDuration: 3m
```

**Key Learnings**:

- Start conservative (manual sync)
- Enable auto-sync after confidence builds
- Keep prune disabled for production

## Repository Structure

We settled on this structure after several iterations:

```
k8s-manifests/
├── apps/
│   ├── myapp/
│   │   ├── base/
│   │   │   ├── deployment.yaml
│   │   │   ├── service.yaml
│   │   │   └── kustomization.yaml
│   │   ├── dev/
│   │   │   └── kustomization.yaml
│   │   ├── staging/
│   │   │   └── kustomization.yaml
│   │   └── production/
│   │       └── kustomization.yaml
├── infrastructure/
│   ├── ingress-nginx/
│   ├── cert-manager/
│   └── monitoring/
└── argocd/
    ├── projects/
    └── applications/
```

**Why This Works**:

- Clear separation of concerns
- Environment-specific overrides
- Infrastructure as code
- Bootstrap ArgoCD from Git

## Challenges We Faced

### 1. Secret Management

**Problem**: Secrets in Git are a security risk

**Solution**:

- Implemented Sealed Secrets for Kubernetes
- Used External Secrets Operator for cloud secrets
- Never committed plain secrets

```yaml
apiVersion: bitnami.com/v1alpha1
kind: SealedSecret
metadata:
  name: db-credentials
spec:
  encryptedData:
    password: AgBh8sK9... # Encrypted with cluster public key
```

### 2. Initial Sync Performance

**Problem**: Large applications took 10+ minutes to sync

**Solution**:

- Broke monolithic apps into smaller Applications
- Used App of Apps pattern
- Implemented sync waves for dependencies

```yaml
metadata:
  annotations:
    argocd.argoproj.io/sync-wave: "1" # Database first
---
metadata:
  annotations:
    argocd.argoproj.io/sync-wave: "2" # Then application
```

### 3. Configuration Drift

**Problem**: Manual changes in production weren't detected

**Solution**:

- Enabled OutOfSync alerts
- Set up Slack notifications
- Configured auto-heal for most resources

### 4. Rollback Procedures

**Problem**: Rolling back was unclear during incidents

**Solution**:

- Created runbook for emergency rollbacks
- Git revert for controlled rollbacks
- ArgoCD history for quick rollbacks

```bash
# Quick rollback in ArgoCD UI or:
argocd app rollback myapp-prod 42  # Rollback to revision 42
```

## Metrics and Results

After 6 months:

- **Deployment Frequency**: 3x increase (5/day → 15/day)
- **Lead Time**: 60% reduction (2 hours → 48 minutes)
- **Mean Time to Recovery**: 75% reduction (40 min → 10 min)
- **Failed Deployments**: 50% reduction
- **Configuration Drift**: Detected and corrected automatically

## Best Practices We Discovered

### 1. Progressive Delivery

Integrate with tools like Argo Rollouts:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 20
        - pause: { duration: 5m }
        - setWeight: 50
        - pause: { duration: 5m }
```

### 2. Git Commit Standards

Enforce meaningful commits:

```
feat(myapp): update image to v2.3.0

- Includes bug fixes for API timeout
- Updates dependencies
- Improves error handling

Ticket: JIRA-1234
```

### 3. Environment Parity

Keep environments as similar as possible:

- Same namespace structure
- Consistent resource limits (scaled appropriately)
- Identical labels and annotations
- Shared base configurations

### 4. Monitoring and Alerts

Set up comprehensive monitoring:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: argocd-notifications-cm
data:
  trigger.on-sync-failed: |
    - when: app.status.operationState.phase in ['Error', 'Failed']
      send: [slack]
```

## What We'd Do Differently

Looking back:

1. **Start smaller**: We tried to migrate everything at once. Incremental adoption would have been smoother.

2. **Invest in training earlier**: Team onboarding took longer than expected. Early workshops would have helped.

3. **Document the git workflow**: We iterated on git structure multiple times. Better upfront planning would have saved time.

4. **Set up disaster recovery sooner**: We eventually created a backup ArgoCD in another cluster, but should have done this from day one.

## The GitOps Workflow Today

Our current workflow is smooth:

1. Developer creates PR with manifest changes
2. CI runs validation and preview
3. PR approved and merged
4. ArgoCD detects change
5. Automatic sync to target environment
6. Health checks verify deployment
7. Notifications sent to team

All with complete audit trails and easy rollbacks.

## Conclusion

GitOps transformed our deployment process. The initial investment paid off quickly with increased velocity, better reliability, and happier developers.

Is GitOps perfect? No. It requires discipline and tooling investment. But for teams ready to embrace declarative infrastructure, the benefits are substantial.

**Would we do it again? Absolutely.**

## Getting Started

Ready to start your GitOps journey? Check out:

- [GitOps Workflows Guide](/cicd/gitops/workflows)
- [Pipeline Best Practices](/cicd/pipeline-best-practices)
- [Kubernetes Deployment Patterns](/infrastructure/kubernetes/deployment-patterns)

## Further Reading

- [ArgoCD Documentation](https://argo-cd.readthedocs.io/)
- [Flux Documentation](https://fluxcd.io/docs/)
- [GitOps Principles](https://opengitops.dev/)
