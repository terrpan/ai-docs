---
title: Kubernetes Cluster Standards
description: ''
sidebar_position: 2
category: Kubernetes
tags:
  - kubernetes
  - standards
  - best-practices
  - governance
---

# Kubernetes Cluster Standards

This document defines the mandatory standards and best practices for all Kubernetes workloads in our enterprise environment.

## Namespace Standards

### Naming Convention

Namespaces MUST follow this pattern:

```
<environment>-<team>-<product>
```

Examples:

- `prod-platform-api-gateway`
- `dev-data-analytics-pipeline`
- `staging-mobile-user-service`

### Namespace Labels

All namespaces MUST include these labels:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: prod-platform-api-gateway
  labels:
    environment: production
    team: platform
    product: api-gateway
    cost-center: "engineering-1234"
    compliance-tier: "pci-dss"
```

## Resource Quotas

Every namespace MUST have a ResourceQuota configured:

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: namespace-quota
spec:
  hard:
    requests.cpu: "100"
    requests.memory: 200Gi
    limits.cpu: "200"
    limits.memory: 400Gi
    persistentvolumeclaims: "10"
    services.loadbalancers: "5"
```

## Pod Standards

### Required Resource Definitions

All Pods MUST define resource requests and limits:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: example-app
spec:
  containers:
    - name: app
      image: registry.enterprise.com/example-app:1.0.0
      resources:
        requests:
          memory: "256Mi"
          cpu: "250m"
        limits:
          memory: "512Mi"
          cpu: "500m"
```

### Security Context

Production workloads MUST use restrictive security contexts:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: secure-app
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10000
    fsGroup: 10000
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: app
      image: registry.enterprise.com/secure-app:1.0.0
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop:
            - ALL
```

### Liveness and Readiness Probes

All long-running containers MUST define health checks:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: example-app
spec:
  containers:
    - name: app
      image: registry.enterprise.com/example-app:1.0.0
      livenessProbe:
        httpGet:
          path: /healthz
          port: 8080
        initialDelaySeconds: 30
        periodSeconds: 10
        timeoutSeconds: 5
        failureThreshold: 3
      readinessProbe:
        httpGet:
          path: /ready
          port: 8080
        initialDelaySeconds: 10
        periodSeconds: 5
        timeoutSeconds: 3
        failureThreshold: 3
```

## Deployment Standards

### Replica Count

- **Development**: Minimum 1 replica
- **Staging**: Minimum 2 replicas
- **Production**: Minimum 3 replicas (spread across availability zones)

### Rolling Update Strategy

Use appropriate rolling update configurations:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: example-app
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    spec:
      containers:
        - name: app
          image: registry.enterprise.com/example-app:1.0.0
```

### Pod Disruption Budgets

Production deployments MUST have PodDisruptionBudgets:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: example-app-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: example-app
```

## Service Standards

### Service Types

- **ClusterIP**: Default for internal services
- **LoadBalancer**: Only for services requiring external access (requires approval)
- **NodePort**: Not permitted in production

### Service Annotations

External-facing services MUST include monitoring annotations:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: example-app
  annotations:
    prometheus.io/scrape: "true"
    prometheus.io/port: "8080"
    prometheus.io/path: "/metrics"
spec:
  selector:
    app: example-app
  ports:
    - port: 80
      targetPort: 8080
```

## Network Policies

All production namespaces MUST implement NetworkPolicies:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-app-traffic
spec:
  podSelector:
    matchLabels:
      app: example-app
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              environment: production
        - podSelector:
            matchLabels:
              app: api-gateway
      ports:
        - protocol: TCP
          port: 8080
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              environment: production
        - podSelector:
            matchLabels:
              app: database
      ports:
        - protocol: TCP
          port: 5432
```

## Labels and Annotations

### Required Labels

All resources MUST include these labels:

```yaml
metadata:
  labels:
    app: "example-app"
    version: "1.0.0"
    component: "backend"
    part-of: "user-management-system"
    managed-by: "helm"
    environment: "production"
    team: "platform"
```

### Recommended Annotations

```yaml
metadata:
  annotations:
    description: "User authentication service"
    maintainer: "platform-team@enterprise.com"
    documentation: "https://wiki.enterprise.com/user-auth"
    incident-runbook: "https://runbooks.enterprise.com/user-auth"
```

## ConfigMaps and Secrets

### ConfigMap Standards

- Store non-sensitive configuration only
- Use descriptive names
- Version your ConfigMaps

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: example-app-config-v1
data:
  app.properties: |
    log.level=INFO
    feature.newui=true
    cache.ttl=3600
```

### Secret Management

- NEVER commit secrets to Git
- Use External Secrets Operator to sync from HashiCorp Vault
- Rotate secrets quarterly (minimum)

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: example-app-secrets
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-backend
    kind: SecretStore
  target:
    name: example-app-secrets
    creationPolicy: Owner
  data:
    - secretKey: database-password
      remoteRef:
        key: secret/data/prod/database
        property: password
```

## Ingress Standards

All external-facing services MUST use our ingress controller:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: example-app
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/rate-limit: "100"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - api.enterprise.com
      secretName: api-tls-cert
  rules:
    - host: api.enterprise.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: example-app
                port:
                  number: 80
```

## Compliance Requirements

### PCI-DSS Workloads

Workloads handling payment card data MUST:

- Use dedicated namespaces with strict network policies
- Enable audit logging for all API calls
- Implement encryption at rest and in transit
- Use private node pools

### SOC 2 Requirements

- All production changes must go through GitOps
- Enable pod security admission controller
- Implement automated vulnerability scanning
- Maintain audit trails for all cluster access

## Enforcement

These standards are enforced through:

- **Admission Controllers**: OPA Gatekeeper policies block non-compliant resources
- **CI/CD Validation**: Pipeline checks validate manifests before deployment
- **Regular Audits**: Automated scans identify non-compliant workloads
- **Namespace Quotas**: Resource limits prevent overallocation

## Exceptions

To request an exception to these standards:

1. Create a ticket in ServiceNow
2. Provide business justification
3. Document compensating controls
4. Obtain approval from Security and Platform teams
