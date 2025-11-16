---
title: Kubernetes Deployment Patterns
description: ''
sidebar_position: 3
category: Kubernetes
tags:
  - kubernetes
  - deployment
  - patterns
  - architecture
---

# Kubernetes Deployment Patterns

This guide covers the recommended deployment patterns and strategies for applications running on our Kubernetes infrastructure.

## Deployment Strategies

### Rolling Deployment (Default)

Best for: Most stateless applications

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-app
spec:
  replicas: 6
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 2 # Can have 2 extra pods during update
      maxUnavailable: 1 # Only 1 pod can be unavailable
  template:
    metadata:
      labels:
        app: web-app
        version: "2.0"
    spec:
      containers:
        - name: web
          image: registry.enterprise.com/web-app:2.0.0
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 8080
            initialDelaySeconds: 10
            periodSeconds: 5
```

**Advantages:**

- Zero downtime
- Gradual rollout reduces risk
- Easy rollback

**Disadvantages:**

- Mixed versions during deployment
- Not suitable for breaking schema changes

### Blue/Green Deployment

Best for: Critical services requiring instant rollback capability

```yaml
# Blue deployment (current production)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payment-service-blue
  labels:
    app: payment-service
    version: blue
spec:
  replicas: 5
  selector:
    matchLabels:
      app: payment-service
      version: blue
  template:
    metadata:
      labels:
        app: payment-service
        version: blue
    spec:
      containers:
        - name: payment
          image: registry.enterprise.com/payment-service:1.5.0
---
# Green deployment (new version)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payment-service-green
  labels:
    app: payment-service
    version: green
spec:
  replicas: 5
  selector:
    matchLabels:
      app: payment-service
      version: green
  template:
    metadata:
      labels:
        app: payment-service
        version: green
    spec:
      containers:
        - name: payment
          image: registry.enterprise.com/payment-service:2.0.0
---
# Service switches between blue and green
apiVersion: v1
kind: Service
metadata:
  name: payment-service
spec:
  selector:
    app: payment-service
    version: blue # Change to 'green' to switch traffic
  ports:
    - port: 80
      targetPort: 8080
```

**Implementation Steps:**

1. Deploy green environment alongside blue
2. Test green environment thoroughly
3. Switch service selector to green
4. Monitor for issues
5. Keep blue running for quick rollback
6. Decommission blue after validation period

**Advantages:**

- Instant rollback
- Full testing before traffic switch
- No mixed version traffic

**Disadvantages:**

- Requires 2x resources during deployment
- Complex for stateful applications

### Canary Deployment

Best for: Risk-averse deployments with gradual traffic shifting

Using Istio for traffic management:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: recommendation-service-stable
spec:
  replicas: 9
  template:
    metadata:
      labels:
        app: recommendation-service
        version: stable
    spec:
      containers:
        - name: app
          image: registry.enterprise.com/recommendation:1.0.0
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: recommendation-service-canary
spec:
  replicas: 1
  template:
    metadata:
      labels:
        app: recommendation-service
        version: canary
    spec:
      containers:
        - name: app
          image: registry.enterprise.com/recommendation:1.1.0
---
apiVersion: v1
kind: Service
metadata:
  name: recommendation-service
spec:
  selector:
    app: recommendation-service
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: recommendation-service
spec:
  hosts:
    - recommendation-service
  http:
    - match:
        - headers:
            x-canary:
              exact: "true"
      route:
        - destination:
            host: recommendation-service
            subset: canary
    - route:
        - destination:
            host: recommendation-service
            subset: stable
          weight: 90
        - destination:
            host: recommendation-service
            subset: canary
          weight: 10
---
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: recommendation-service
spec:
  host: recommendation-service
  subsets:
    - name: stable
      labels:
        version: stable
    - name: canary
      labels:
        version: canary
```

**Progressive Canary Stages:**

1. **Stage 1**: 10% canary traffic, monitor for 1 hour
2. **Stage 2**: 25% canary traffic, monitor for 1 hour
3. **Stage 3**: 50% canary traffic, monitor for 2 hours
4. **Stage 4**: 100% canary traffic, deprecate stable

**Monitoring Requirements:**

- Error rate < 0.1%
- P95 latency < 200ms
- No increase in 5xx errors
- CPU/Memory within expected bounds

### A/B Testing Deployment

Best for: Feature experimentation and user testing

```yaml
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: checkout-ab-test
spec:
  hosts:
    - checkout.enterprise.com
  http:
    - match:
        - headers:
            user-group:
              regex: "beta-testers"
      route:
        - destination:
            host: checkout-service
            subset: version-b
    - match:
        - headers:
            cookie:
              regex: ".*experiment=new-flow.*"
      route:
        - destination:
            host: checkout-service
            subset: version-b
    - route:
        - destination:
            host: checkout-service
            subset: version-a
          weight: 80
        - destination:
            host: checkout-service
            subset: version-b
          weight: 20
```

## Multi-Region Deployment Patterns

### Active-Active Pattern

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway-us-east
  namespace: prod-api-gateway
  labels:
    region: us-east-1
spec:
  replicas: 10
  template:
    spec:
      affinity:
        nodeAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            nodeSelectorTerms:
              - matchExpressions:
                  - key: topology.kubernetes.io/region
                    operator: In
                    values:
                      - us-east-1
      containers:
        - name: api-gateway
          image: registry.enterprise.com/api-gateway:1.0.0
          env:
            - name: REGION
              value: "us-east-1"
            - name: DB_ENDPOINT
              value: "postgres-us-east.rds.amazonaws.com"
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway-eu-west
  namespace: prod-api-gateway
  labels:
    region: eu-west-1
spec:
  replicas: 10
  template:
    spec:
      affinity:
        nodeAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            nodeSelectorTerms:
              - matchExpressions:
                  - key: topology.kubernetes.io/region
                    operator: In
                    values:
                      - eu-west-1
      containers:
        - name: api-gateway
          image: registry.enterprise.com/api-gateway:1.0.0
          env:
            - name: REGION
              value: "eu-west-1"
            - name: DB_ENDPOINT
              value: "postgres-eu-west.rds.amazonaws.com"
```

### Active-Passive Pattern

Suitable for disaster recovery:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing-service-primary
  labels:
    region: primary
    dr-role: active
spec:
  replicas: 5
  template:
    spec:
      containers:
        - name: billing
          image: registry.enterprise.com/billing:1.0.0
          env:
            - name: ACTIVE_REGION
              value: "true"
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing-service-dr
  labels:
    region: dr
    dr-role: passive
spec:
  replicas: 0 # Scaled to 5 during failover
  template:
    spec:
      containers:
        - name: billing
          image: registry.enterprise.com/billing:1.0.0
          env:
            - name: ACTIVE_REGION
              value: "false"
```

## StatefulSet Patterns

### Database Replicas

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 3
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:15
          ports:
            - containerPort: 5432
              name: postgres
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
          env:
            - name: POSTGRES_REPLICATION_MODE
              value: "slave"
            - name: POSTGRES_MASTER_HOST
              value: "postgres-0.postgres"
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        storageClassName: "fast-ssd"
        resources:
          requests:
            storage: 100Gi
```

## Job and CronJob Patterns

### Batch Processing Job

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: monthly-report-processor
spec:
  parallelism: 5
  completions: 100
  backoffLimit: 3
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: processor
          image: registry.enterprise.com/report-processor:1.0.0
          resources:
            requests:
              memory: "2Gi"
              cpu: "1000m"
            limits:
              memory: "4Gi"
              cpu: "2000m"
```

### Scheduled Maintenance Job

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: cache-warmer
spec:
  schedule: "0 6 * * *" # Daily at 6 AM
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: warmer
              image: registry.enterprise.com/cache-warmer:1.0.0
              env:
                - name: REDIS_HOST
                  value: "redis.prod.svc.cluster.local"
```

## Anti-Patterns to Avoid

### ❌ No Health Checks

```yaml
# BAD - No probes defined
spec:
  containers:
    - name: app
      image: myapp:1.0
```

### ❌ Using latest Tag

```yaml
# BAD - Non-deterministic deployments
spec:
  containers:
    - name: app
      image: myapp:latest
```

### ❌ No Resource Limits

```yaml
# BAD - Can cause node resource exhaustion
spec:
  containers:
    - name: app
      image: myapp:1.0
      # No resources defined
```

### ❌ Privileged Containers

```yaml
# BAD - Security risk
spec:
  containers:
    - name: app
      securityContext:
        privileged: true
```

## Deployment Checklist

Before deploying to production:

- [ ] Resource requests and limits defined
- [ ] Liveness and readiness probes configured
- [ ] Multiple replicas for high availability
- [ ] PodDisruptionBudget created
- [ ] Network policies implemented
- [ ] Monitoring and alerting configured
- [ ] Runbook documentation complete
- [ ] Rollback plan documented
- [ ] Load testing completed
- [ ] Security scan passed

## Related Resources

- [Helm Best Practices](./helm-best-practices)
- [GitOps Workflows](/cicd/gitops-workflows.md)
- [Monitoring Setup](../observability/kubernetes-monitoring)
