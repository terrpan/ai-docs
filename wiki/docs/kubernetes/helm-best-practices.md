---
title: Helm Chart Best Practices
description: ''
sidebar_position: 4
category: Kubernetes
tags:
  - helm
  - kubernetes
  - packaging
  - best-practices
---

# Helm Chart Best Practices

Helm is the standard package manager for Kubernetes workloads at our organization. This guide provides best practices for authoring, maintaining, and deploying Helm charts.

## Chart Structure

### Standard Directory Layout

```
my-service/
├── Chart.yaml
├── values.yaml
├── values-dev.yaml
├── values-staging.yaml
├── values-prod.yaml
├── README.md
├── .helmignore
├── charts/
│   └── # Dependency charts (if any)
├── templates/
│   ├── NOTES.txt
│   ├── _helpers.tpl
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── serviceaccount.yaml
│   ├── hpa.yaml
│   ├── pdb.yaml
│   └── tests/
│       └── test-connection.yaml
└── crds/
    └── # Custom Resource Definitions
```

## Chart.yaml Best Practices

```yaml
apiVersion: v2
name: user-service
description: Enterprise user authentication and authorization service
type: application
version: 1.5.2 # Chart version (follows SemVer)
appVersion: "2.3.1" # Application version

keywords:
  - authentication
  - user-management
  - identity

home: https://github.com/enterprise/user-service
sources:
  - https://github.com/enterprise/user-service
  - https://github.com/enterprise/user-service-helm

maintainers:
  - name: Platform Team
    email: platform-team@enterprise.com
    url: https://wiki.enterprise.com/platform

dependencies:
  - name: postgresql
    version: "12.1.x"
    repository: https://charts.bitnami.com/bitnami
    condition: postgresql.enabled
  - name: redis
    version: "17.3.x"
    repository: https://charts.bitnami.com/bitnami
    condition: redis.enabled

annotations:
  category: Infrastructure
  compliance: "SOC2,PCI-DSS"
```

## values.yaml Structure

```yaml
# Default values for user-service
# This is a YAML-formatted file.

## @section Global parameters
## @descriptionStart
## Global configuration that applies to all sub-charts
## @descriptionEnd

global:
  imageRegistry: registry.enterprise.com
  imagePullSecrets:
    - name: regcred
  storageClass: "fast-ssd"

## @section Common parameters

nameOverride: ""
fullnameOverride: ""

## @section Image parameters

image:
  registry: registry.enterprise.com
  repository: user-service
  tag: "2.3.1"
  pullPolicy: IfNotPresent
  pullSecrets: []

## @section Deployment parameters

replicaCount: 3

strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0

## @section Pod configuration

podAnnotations:
  prometheus.io/scrape: "true"
  prometheus.io/port: "8080"
  prometheus.io/path: "/metrics"

podLabels:
  app.kubernetes.io/part-of: user-management

podSecurityContext:
  runAsNonRoot: true
  runAsUser: 10000
  fsGroup: 10000
  seccompProfile:
    type: RuntimeDefault

securityContext:
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop:
      - ALL

## @section Resource management

resources:
  limits:
    cpu: 1000m
    memory: 1Gi
  requests:
    cpu: 500m
    memory: 512Mi

## @section Autoscaling

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 20
  targetCPUUtilizationPercentage: 70
  targetMemoryUtilizationPercentage: 80

## @section High availability

podDisruptionBudget:
  enabled: true
  minAvailable: 2

affinity:
  podAntiAffinity:
    preferredDuringSchedulingIgnoredDuringExecution:
      - weight: 100
        podAffinityTerm:
          labelSelector:
            matchExpressions:
              - key: app.kubernetes.io/name
                operator: In
                values:
                  - user-service
          topologyKey: kubernetes.io/hostname

## @section Health checks

livenessProbe:
  httpGet:
    path: /healthz
    port: http
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /ready
    port: http
  initialDelaySeconds: 10
  periodSeconds: 5
  timeoutSeconds: 3
  failureThreshold: 3

## @section Service configuration

service:
  type: ClusterIP
  port: 80
  targetPort: 8080
  annotations: {}

## @section Ingress configuration

ingress:
  enabled: true
  className: nginx
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/rate-limit: "100"
  hosts:
    - host: auth.enterprise.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: auth-tls-cert
      hosts:
        - auth.enterprise.com

## @section Environment variables

env:
  - name: ENVIRONMENT
    value: "production"
  - name: LOG_LEVEL
    value: "info"
  - name: PORT
    value: "8080"

envFrom:
  - configMapRef:
      name: '{{ include "user-service.fullname" . }}-config'
  - secretRef:
      name: '{{ include "user-service.fullname" . }}-secrets'

## @section Configuration

config:
  database:
    host: postgres.prod.svc.cluster.local
    port: 5432
    name: userdb
    maxConnections: 20
  cache:
    enabled: true
    ttl: 3600
  features:
    newAuthFlow: true
    mfaEnabled: true

## @section Secrets (use external-secrets in production)

secrets:
  # Managed by External Secrets Operator
  externalSecret:
    enabled: true
    secretStore: vault-backend
    data:
      - secretKey: database-password
        remoteRef:
          key: secret/data/prod/userservice
          property: db_password
      - secretKey: jwt-secret
        remoteRef:
          key: secret/data/prod/userservice
          property: jwt_secret

## @section Service Account

serviceAccount:
  create: true
  annotations:
    eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/user-service
  name: ""

## @section Network Policy

networkPolicy:
  enabled: true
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
      ports:
        - protocol: TCP
          port: 5432 # PostgreSQL
        - protocol: TCP
          port: 6379 # Redis
    - to:
        - podSelector: {}
      ports:
        - protocol: TCP
          port: 53 # DNS

## @section Persistence

persistence:
  enabled: false
  storageClass: "fast-ssd"
  accessMode: ReadWriteOnce
  size: 10Gi
  mountPath: /data

## @section Monitoring

serviceMonitor:
  enabled: true
  interval: 30s
  scrapeTimeout: 10s
  labels:
    prometheus: kube-prometheus

## @section Dependencies

postgresql:
  enabled: false
  # When enabled, use these settings
  auth:
    existingSecret: user-service-db-secret
  primary:
    resources:
      requests:
        memory: 256Mi
        cpu: 250m

redis:
  enabled: false
  # When enabled, use these settings
  auth:
    existingSecret: user-service-redis-secret
  master:
    resources:
      requests:
        memory: 256Mi
        cpu: 250m
```

## Template Best Practices

### \_helpers.tpl

```yaml
{{/*
Expand the name of the chart.
*/}}
{{- define "user-service.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "user-service.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "user-service.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "user-service.labels" -}}
helm.sh/chart: {{ include "user-service.chart" . }}
{{ include "user-service.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "user-service.selectorLabels" -}}
app.kubernetes.io/name: {{ include "user-service.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "user-service.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "user-service.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{/*
Return the proper image name
*/}}
{{- define "user-service.image" -}}
{{- $registryName := .Values.image.registry -}}
{{- $repositoryName := .Values.image.repository -}}
{{- $tag := .Values.image.tag | toString -}}
{{- if $registryName }}
{{- printf "%s/%s:%s" $registryName $repositoryName $tag -}}
{{- else }}
{{- printf "%s:%s" $repositoryName $tag -}}
{{- end }}
{{- end }}
```

### deployment.yaml Template

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "user-service.fullname" . }}
  labels:
    {{- include "user-service.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  strategy:
    {{- toYaml .Values.strategy | nindent 4 }}
  selector:
    matchLabels:
      {{- include "user-service.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
        {{- with .Values.podAnnotations }}
        {{- toYaml . | nindent 8 }}
        {{- end }}
      labels:
        {{- include "user-service.selectorLabels" . | nindent 8 }}
        {{- with .Values.podLabels }}
        {{- toYaml . | nindent 8 }}
        {{- end }}
    spec:
      {{- with .Values.image.pullSecrets }}
      imagePullSecrets:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      serviceAccountName: {{ include "user-service.serviceAccountName" . }}
      securityContext:
        {{- toYaml .Values.podSecurityContext | nindent 8 }}
      containers:
      - name: {{ .Chart.Name }}
        securityContext:
          {{- toYaml .Values.securityContext | nindent 12 }}
        image: {{ include "user-service.image" . }}
        imagePullPolicy: {{ .Values.image.pullPolicy }}
        ports:
        - name: http
          containerPort: {{ .Values.service.targetPort }}
          protocol: TCP
        {{- if .Values.livenessProbe }}
        livenessProbe:
          {{- toYaml .Values.livenessProbe | nindent 12 }}
        {{- end }}
        {{- if .Values.readinessProbe }}
        readinessProbe:
          {{- toYaml .Values.readinessProbe | nindent 12 }}
        {{- end }}
        resources:
          {{- toYaml .Values.resources | nindent 12 }}
        {{- with .Values.env }}
        env:
          {{- toYaml . | nindent 12 }}
        {{- end }}
        {{- with .Values.envFrom }}
        envFrom:
          {{- toYaml . | nindent 12 }}
        {{- end }}
        volumeMounts:
        - name: tmp
          mountPath: /tmp
        {{- if .Values.persistence.enabled }}
        - name: data
          mountPath: {{ .Values.persistence.mountPath }}
        {{- end }}
      volumes:
      - name: tmp
        emptyDir: {}
      {{- if .Values.persistence.enabled }}
      - name: data
        persistentVolumeClaim:
          claimName: {{ include "user-service.fullname" . }}
      {{- end }}
      {{- with .Values.nodeSelector }}
      nodeSelector:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.affinity }}
      affinity:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.tolerations }}
      tolerations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
```

## Testing Helm Charts

### Lint and Validate

```bash
# Lint chart
helm lint ./my-service

# Dry-run to validate templates
helm install --dry-run --debug my-service ./my-service

# Template and validate with kubeval
helm template my-service ./my-service | kubeval

# Check for security issues
helm template my-service ./my-service | kubesec scan -
```

### Chart Tests

Create `templates/tests/test-connection.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: "{{ include "user-service.fullname" . }}-test-connection"
  labels:
    {{- include "user-service.labels" . | nindent 4 }}
  annotations:
    "helm.sh/hook": test
    "helm.sh/hook-delete-policy": before-hook-creation,hook-succeeded
spec:
  containers:
  - name: wget
    image: busybox
    command: ['wget']
    args: ['{{ include "user-service.fullname" . }}:{{ .Values.service.port }}/healthz']
  restartPolicy: Never
```

Run tests:

```bash
helm test my-service
```

## Deployment Workflows

### Development

```bash
helm upgrade --install my-service ./my-service \
  --namespace dev-team-myservice \
  --values values-dev.yaml \
  --set image.tag=feature-branch-sha \
  --create-namespace
```

### Staging

```bash
helm upgrade --install my-service ./my-service \
  --namespace staging-team-myservice \
  --values values-staging.yaml \
  --set image.tag=v1.5.2 \
  --wait \
  --timeout 5m
```

### Production

```bash
# Using GitOps (ArgoCD)
# Changes committed to git are automatically deployed

# Manual deployment (emergency only)
helm upgrade --install my-service ./my-service \
  --namespace prod-team-myservice \
  --values values-prod.yaml \
  --set image.tag=v1.5.2 \
  --wait \
  --timeout 10m \
  --atomic \
  --create-namespace
```

## Chart Versioning

Follow Semantic Versioning for chart versions:

- **MAJOR**: Breaking changes to chart API
- **MINOR**: New features, backwards compatible
- **PATCH**: Bug fixes, backwards compatible

```yaml
# Chart.yaml
version: 2.1.3 # Chart version
appVersion: "1.5.2" # Application version
```

## Chart Repository

### Publishing Charts

```bash
# Package chart
helm package ./my-service

# Generate/update index
helm repo index . --url https://charts.enterprise.com

# Upload to chart repository (S3, ChartMuseum, Harbor)
aws s3 cp my-service-2.1.3.tgz s3://enterprise-helm-charts/
aws s3 cp index.yaml s3://enterprise-helm-charts/
```

### Using Charts

```bash
# Add repository
helm repo add enterprise https://charts.enterprise.com

# Update repositories
helm repo update

# Search for charts
helm search repo enterprise/

# Install from repository
helm install my-service enterprise/user-service --version 2.1.3
```

## Common Patterns

### Conditional Resources

```yaml
{{- if .Values.serviceMonitor.enabled }}
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: {{ include "user-service.fullname" . }}
spec:
  # ...
{{- end }}
```

### Multiple Environments

```yaml
# values-prod.yaml
replicaCount: 10
resources:
  requests:
    cpu: 1000m
    memory: 2Gi

# values-dev.yaml
replicaCount: 1
resources:
  requests:
    cpu: 100m
    memory: 256Mi
```

### Secret Management

Never store secrets in values files. Use:

1. **External Secrets Operator** (recommended)
2. **Sealed Secrets**
3. **SOPS with Helm Secrets plugin**

```yaml
# Use External Secrets Operator
{{- if .Values.secrets.externalSecret.enabled }}
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: {{ include "user-service.fullname" . }}-secrets
spec:
  secretStoreRef:
    name: {{ .Values.secrets.externalSecret.secretStore }}
    kind: SecretStore
  target:
    name: {{ include "user-service.fullname" . }}-secrets
  data:
    {{- range .Values.secrets.externalSecret.data }}
    - secretKey: {{ .secretKey }}
      remoteRef:
        key: {{ .remoteRef.key }}
        property: {{ .remoteRef.property }}
    {{- end }}
{{- end }}
```

## Chart Documentation

### README.md Template

```markdown
# User Service Helm Chart

## Prerequisites

- Kubernetes 1.24+
- Helm 3.8+
- PV provisioner support in the underlying infrastructure (if persistence is enabled)

## Installing the Chart

\`\`\`bash
helm repo add enterprise https://charts.enterprise.com
helm install my-service enterprise/user-service
\`\`\`

## Uninstalling the Chart

\`\`\`bash
helm uninstall my-service
\`\`\`

## Parameters

| Parameter                 | Description        | Default                   |
| ------------------------- | ------------------ | ------------------------- |
| `replicaCount`            | Number of replicas | `3`                       |
| `image.registry`          | Image registry     | `registry.enterprise.com` |
| `image.repository`        | Image repository   | `user-service`            |
| `image.tag`               | Image tag          | `2.3.1`                   |
| `resources.limits.cpu`    | CPU limit          | `1000m`                   |
| `resources.limits.memory` | Memory limit       | `1Gi`                     |

## Configuration Examples

### High Availability Setup

\`\`\`yaml
replicaCount: 5
autoscaling:
enabled: true
minReplicas: 5
maxReplicas: 20
podDisruptionBudget:
enabled: true
minAvailable: 3
\`\`\`
```

## Best Practices Checklist

- [ ] Use semantic versioning for chart versions
- [ ] Include comprehensive README.md
- [ ] Define resource requests and limits
- [ ] Use helpers for common labels and names
- [ ] Include health check probes
- [ ] Support horizontal pod autoscaling
- [ ] Define pod disruption budgets
- [ ] Implement network policies
- [ ] Use external secret management
- [ ] Include Helm tests
- [ ] Document all values with comments
- [ ] Pin dependency versions
- [ ] Use checksums to trigger rolling updates
- [ ] Validate with helm lint and dry-run

## Related Documentation

- [Kubernetes Cluster Standards](./cluster-standards)
- [Deployment Patterns](./deployment-patterns)
- [GitOps Workflows](/cicd/gitops-workflows.md)
