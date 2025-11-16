---
slug: helm-best-practices
title: Helm Best Practices from the Trenches
description: Hard-earned lessons from managing production Helm charts
date: '2025-11-16'
authors:
  - name: Platform Team
    title: Engineering
tags:
  - helm
  - kubernetes
  - devops
  - package-management
  - best-practices
---

# Helm Best Practices from the Trenches

Helm is the de facto package manager for Kubernetes, but using it effectively requires more than just `helm install`. Here are the practices that have saved us from countless production headaches.

## Why Helm?

Before Helm, we managed hundreds of YAML files with `sed` and environment variables. It was fragile and error-prone.

**Helm provides**:

- **Templating**: DRY principle for Kubernetes manifests
- **Versioning**: Track and rollback deployments
- **Dependency management**: Reusable, composable charts
- **Release management**: Atomic deployments and rollbacks

## Chart Structure Best Practices

### Standard Layout

```
mychart/
├── Chart.yaml           # Chart metadata
├── values.yaml          # Default values
├── values-prod.yaml     # Environment-specific overrides
├── values-staging.yaml
├── charts/              # Dependency charts
├── templates/           # Kubernetes manifests
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── _helpers.tpl    # Template helpers
│   ├── NOTES.txt       # Post-install notes
│   └── tests/          # Helm tests
│       └── test-connection.yaml
└── README.md
```

### Chart.yaml Best Practices

```yaml
apiVersion: v2
name: myapp
description: A microservice for processing orders
type: application
version: 1.5.0 # Chart version
appVersion: "2.3.1" # Application version

# Maintainer information
maintainers:
  - name: Platform Team
    email: platform@example.com

# Keywords for discoverability
keywords:
  - orders
  - processing
  - payments

# Dependencies
dependencies:
  - name: postgresql
    version: "12.x.x"
    repository: "https://charts.bitnami.com/bitnami"
    condition: postgresql.enabled
  - name: redis
    version: "17.x.x"
    repository: "https://charts.bitnami.com/bitnami"
    condition: redis.enabled
```

## Values.yaml Design

### Principle: Sensible Defaults

```yaml
# values.yaml - Works out of the box for dev
replicaCount: 1

image:
  repository: myapp
  pullPolicy: IfNotPresent
  tag: "" # Defaults to .Chart.AppVersion

imagePullSecrets: []

serviceAccount:
  create: true
  annotations: {}
  name: ""

podAnnotations: {}

podSecurityContext:
  runAsNonRoot: true
  runAsUser: 1000
  fsGroup: 1000

securityContext:
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop:
      - ALL

service:
  type: ClusterIP
  port: 80

ingress:
  enabled: false
  className: "nginx"
  annotations: {}
  hosts:
    - host: chart-example.local
      paths:
        - path: /
          pathType: ImplementationSpecific
  tls: []

resources:
  limits:
    cpu: 200m
    memory: 256Mi
  requests:
    cpu: 100m
    memory: 128Mi

autoscaling:
  enabled: false
  minReplicas: 1
  maxReplicas: 10
  targetCPUUtilizationPercentage: 80

nodeSelector: {}
tolerations: []
affinity: {}

# Application-specific config
config:
  logLevel: info
  database:
    host: ""
    port: 5432
    name: myapp
  redis:
    host: ""
    port: 6379

# Feature flags
features:
  newCheckout: false
  betaApi: false
```

### Environment Overrides

```yaml
# values-prod.yaml
replicaCount: 3

image:
  tag: "2.3.1"
  pullPolicy: Always

resources:
  limits:
    cpu: 1000m
    memory: 1Gi
  requests:
    cpu: 500m
    memory: 512Mi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 20
  targetCPUUtilizationPercentage: 70

ingress:
  enabled: true
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
  hosts:
    - host: api.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: api-tls
      hosts:
        - api.example.com

config:
  logLevel: warn
  database:
    host: prod-db.cluster-abc.us-east-1.rds.amazonaws.com
    name: prod_myapp
```

## Template Best Practices

### 1. Use Named Templates (Helpers)

```yaml
{{/* templates/_helpers.tpl */}}

{{/*
Expand the name of the chart.
*/}}
{{- define "myapp.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a fully qualified app name.
*/}}
{{- define "myapp.fullname" -}}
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
Common labels
*/}}
{{- define "myapp.labels" -}}
helm.sh/chart: {{ include "myapp.chart" . }}
{{ include "myapp.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "myapp.selectorLabels" -}}
app.kubernetes.io/name: {{ include "myapp.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

### 2. Template Deployment with Best Practices

```yaml
{{/* templates/deployment.yaml */}}
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "myapp.fullname" . }}
  labels:
    {{- include "myapp.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      {{- include "myapp.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
        {{- with .Values.podAnnotations }}
        {{- toYaml . | nindent 8 }}
        {{- end }}
      labels:
        {{- include "myapp.selectorLabels" . | nindent 8 }}
    spec:
      {{- with .Values.imagePullSecrets }}
      imagePullSecrets:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      serviceAccountName: {{ include "myapp.serviceAccountName" . }}
      securityContext:
        {{- toYaml .Values.podSecurityContext | nindent 8 }}
      containers:
      - name: {{ .Chart.Name }}
        securityContext:
          {{- toYaml .Values.securityContext | nindent 12 }}
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
        imagePullPolicy: {{ .Values.image.pullPolicy }}
        ports:
        - name: http
          containerPort: 3000
          protocol: TCP
        env:
        - name: NODE_ENV
          value: "production"
        - name: LOG_LEVEL
          value: {{ .Values.config.logLevel }}
        {{- if .Values.config.database.host }}
        - name: DB_HOST
          value: {{ .Values.config.database.host }}
        - name: DB_PORT
          value: {{ .Values.config.database.port | quote }}
        - name: DB_NAME
          value: {{ .Values.config.database.name }}
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: {{ include "myapp.fullname" . }}-db
              key: password
        {{- end }}
        livenessProbe:
          httpGet:
            path: /health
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
        resources:
          {{- toYaml .Values.resources | nindent 12 }}
        volumeMounts:
        - name: tmp
          mountPath: /tmp
        {{- if .Values.extraVolumeMounts }}
        {{- toYaml .Values.extraVolumeMounts | nindent 8 }}
        {{- end }}
      volumes:
      - name: tmp
        emptyDir: {}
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

### 3. Configuration Rollout Automation

Note the `checksum/config` annotation - this forces pod restart when ConfigMap changes:

```yaml
annotations:
  checksum/config:
    { { include (print $.Template.BasePath "/configmap.yaml") . | sha256sum } }
  checksum/secret:
    { { include (print $.Template.BasePath "/secret.yaml") . | sha256sum } }
```

## Dependency Management

### Chart.yaml Dependencies

```yaml
dependencies:
  - name: postgresql
    version: "12.1.0"
    repository: "https://charts.bitnami.com/bitnami"
    condition: postgresql.enabled
    tags:
      - database
  - name: redis
    version: "17.4.0"
    repository: "https://charts.bitnami.com/bitnami"
    condition: redis.enabled
    tags:
      - cache
```

### Override Subchart Values

```yaml
# values.yaml
postgresql:
  enabled: true
  auth:
    username: myapp
    database: myapp
    existingSecret: myapp-db-secret # Don't hardcode passwords!
  primary:
    persistence:
      enabled: true
      size: 10Gi
  metrics:
    enabled: true

redis:
  enabled: true
  auth:
    enabled: true
    existingSecret: myapp-redis-secret
  master:
    persistence:
      enabled: true
      size: 8Gi
  metrics:
    enabled: true
```

### Update Dependencies

```bash
# Update Chart.lock and download dependencies
helm dependency update

# Build dependencies
helm dependency build
```

## Secrets Management

### NEVER commit secrets to values.yaml

**Bad**:

```yaml
# DON'T DO THIS!
database:
  password: "super-secret-password"
```

**Good Options**:

#### 1. External Secrets Operator

```yaml
# templates/external-secret.yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: {{ include "myapp.fullname" . }}-db
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: aws-secrets-manager
    kind: SecretStore
  target:
    name: {{ include "myapp.fullname" . }}-db
    creationPolicy: Owner
  data:
  - secretKey: password
    remoteRef:
      key: prod/myapp/db-password
```

#### 2. Sealed Secrets

```bash
# Encrypt secret
echo -n "my-secret-password" | kubectl create secret generic myapp-db \
  --dry-run=client --from-file=password=/dev/stdin -o yaml | \
  kubeseal -o yaml > sealed-secret.yaml
```

#### 3. Helm Secrets Plugin

```bash
# Install plugin
helm plugin install https://github.com/jkroepke/helm-secrets

# Create encrypted values
helm secrets enc values-prod.yaml

# Install with encrypted values
helm secrets install myapp . -f values-prod.yaml
```

## Testing Helm Charts

### Unit Tests with helm test

```yaml
# templates/tests/test-connection.yaml
apiVersion: v1
kind: Pod
metadata:
  name: "{{ include "myapp.fullname" . }}-test-connection"
  labels:
    {{- include "myapp.labels" . | nindent 4 }}
  annotations:
    "helm.sh/hook": test
spec:
  containers:
  - name: wget
    image: busybox
    command: ['wget']
    args: ['{{ include "myapp.fullname" . }}:{{ .Values.service.port }}']
  restartPolicy: Never
```

```bash
# Run tests
helm test myapp
```

### Template Validation

```bash
# Lint chart
helm lint .

# Dry run with debug
helm install myapp . --dry-run --debug

# Template locally
helm template myapp . > output.yaml

# Validate against cluster
helm template myapp . | kubectl apply --dry-run=server -f -
```

### CI/CD Integration

```yaml
# .github/workflows/helm-test.yml
name: Helm Chart Tests

on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Set up Helm
        uses: azure/setup-helm@v3
        with:
          version: "3.12.0"

      - name: Lint chart
        run: helm lint charts/myapp

      - name: Template chart
        run: helm template test charts/myapp > /dev/null

      - name: Install chart-testing
        uses: helm/chart-testing-action@v2

      - name: Run chart-testing
        run: ct lint-and-install --charts charts/myapp
```

## Deployment Strategies

### 1. Basic Install

```bash
helm install myapp ./myapp \
  --namespace production \
  --create-namespace \
  --values values-prod.yaml \
  --set image.tag=v2.3.1
```

### 2. Atomic Deployments

```bash
# Rollback automatically on failure
helm upgrade myapp ./myapp \
  --atomic \
  --timeout 5m \
  --values values-prod.yaml
```

### 3. Wait for Readiness

```bash
helm upgrade myapp ./myapp \
  --wait \
  --wait-for-jobs \
  --timeout 10m
```

### 4. Diff Before Apply

```bash
# Install diff plugin
helm plugin install https://github.com/databus23/helm-diff

# Preview changes
helm diff upgrade myapp ./myapp -f values-prod.yaml
```

## Helm Hooks for Complex Deployments

### Pre-install Database Migration

```yaml
# templates/hooks/migration.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: "{{ include "myapp.fullname" . }}-migration"
  labels:
    {{- include "myapp.labels" . | nindent 4 }}
  annotations:
    "helm.sh/hook": pre-upgrade,pre-install
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": before-hook-creation
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: migration
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        command: ["npm", "run", "migrate"]
        env:
        - name: DB_HOST
          value: {{ .Values.config.database.host }}
```

### Hook Weights for Ordering

```yaml
# Hooks execute in order of weight (lowest first)
annotations:
  "helm.sh/hook": pre-install
  "helm.sh/hook-weight": "-10" # Runs first
---
annotations:
  "helm.sh/hook": pre-install
  "helm.sh/hook-weight": "-5" # Runs second
---
annotations:
  "helm.sh/hook": pre-install
  "helm.sh/hook-weight": "0" # Runs third
```

## Helm Release Management

### View Releases

```bash
# List all releases
helm list -A

# Show release history
helm history myapp -n production

# Get release values
helm get values myapp -n production

# Get rendered manifests
helm get manifest myapp -n production
```

### Rollback Strategy

```bash
# Rollback to previous version
helm rollback myapp

# Rollback to specific revision
helm rollback myapp 5

# Dry run rollback
helm rollback myapp --dry-run
```

## Repository Management

### Host Your Own Chart Repository

```bash
# Package chart
helm package myapp/

# Create repository index
helm repo index . --url https://charts.example.com

# Upload to S3/GCS/HTTP server
aws s3 sync . s3://helm-charts-bucket/ --acl public-read
```

### Use Private Repositories

```bash
# Add authenticated repository
helm repo add myrepo https://charts.example.com \
  --username myuser \
  --password mypass

# Use OCI registries (Helm 3+)
helm registry login registry.example.com
helm push myapp-1.0.0.tgz oci://registry.example.com/charts
```

## Common Pitfalls

### 1. Not Using Helm Upgrades

**Bad**: `helm delete` + `helm install`

- Loses release history
- Can cause downtime

**Good**: `helm upgrade --install`

- Preserves history
- Enables rollbacks

### 2. Hardcoded Values in Templates

**Bad**:

```yaml
env:
  - name: API_URL
    value: "https://api.example.com" # Hardcoded!
```

**Good**:

```yaml
env:
  - name: API_URL
    value: { { .Values.config.apiUrl } }
```

### 3. Ignoring Resource Limits

Always set limits to prevent resource exhaustion:

```yaml
resources:
  limits:
    cpu: 500m
    memory: 512Mi
  requests:
    cpu: 250m
    memory: 256Mi
```

### 4. No Validation

Use JSON Schema for values validation:

```yaml
# values.schema.json
{
  "$schema": "https://json-schema.org/draft-07/schema#",
  "properties":
    {
      "replicaCount": { "type": "integer", "minimum": 1 },
      "image": { "type": "object", "required": ["repository", "tag"] },
    },
}
```

## Advanced Tips

### 1. Use Ranges for Loops

```yaml
{{- range $key, $value := .Values.env }}
- name: {{ $key }}
  value: {{ $value | quote }}
{{- end }}
```

### 2. Conditional Resources

```yaml
{{- if .Values.ingress.enabled }}
apiVersion: networking.k8s.io/v1
kind: Ingress
# ...
{{- end }}
```

### 3. Include External Files

```yaml
data:
  config.json: { { .Files.Get "config.json" | quote } }
```

## Conclusion

Helm is powerful but requires discipline. Follow these practices to build maintainable, secure, and reliable Helm charts.

Start simple, add complexity only when needed, and always test before deploying to production.

## Related Resources

- [Helm Best Practices](/infrastructure/kubernetes/helm-best-practices)
- [Kubernetes Deployment Patterns](/infrastructure/kubernetes/deployment-patterns)
- [GitOps Workflows](/cicd/gitops/workflows)

## Further Reading

- [Official Helm Documentation](https://helm.sh/docs/)
- [Helm Chart Best Practices](https://helm.sh/docs/chart_best_practices/)
