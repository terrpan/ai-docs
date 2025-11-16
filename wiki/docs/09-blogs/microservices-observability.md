---
slug: microservices-observability
title: Mastering Microservices Observability
description: Building comprehensive observability into distributed systems
date: "2025-11-16"
authors:
  - name: Platform Team
    title: Engineering
tags:
  - observability
  - monitoring
  - microservices
  - prometheus
  - grafana
  - logging
---

# Mastering Microservices Observability

In a microservices architecture, a single user request might traverse dozens of services. When things go wrong, traditional monitoring isn't enough. You need observability.

## The Three Pillars

Modern observability rests on three pillars:

### 1. Metrics

Numerical data over time (CPU, memory, request rate)

### 2. Logs

Discrete events with context

### 3. Traces

Request paths through distributed systems

**The key**: These pillars must be correlated.

## Our Observability Stack

After evaluating options, we standardized on:

- **Metrics**: Prometheus + Grafana
- **Logs**: Loki + Grafana
- **Traces**: Tempo + Grafana
- **Alerting**: Alertmanager
- **Dashboards**: Grafana

All integrated into a unified Grafana interface.

## Implementing Metrics

### Application Instrumentation

We standardize on Prometheus client libraries:

```javascript
// Node.js example
const client = require("prom-client");

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom business metrics
const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.5, 1, 2, 5],
});

register.registerMetric(httpRequestDuration);

// Instrument your code
app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration
      .labels(req.method, req.route.path, res.statusCode)
      .observe(duration);
  });

  next();
});

// Expose metrics endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});
```

### Key Metrics to Track

**RED Method** (for request-driven services):

- **Rate**: Requests per second
- **Errors**: Failed request rate
- **Duration**: Latency distribution

**USE Method** (for resources):

- **Utilization**: % time resource busy
- **Saturation**: Queue depth
- **Errors**: Error count

### Prometheus Configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: "kubernetes-pods"
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep
        regex: true
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
        action: replace
        target_label: __metrics_path__
        regex: (.+)
      - source_labels:
          [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
        action: replace
        regex: ([^:]+)(?::\d+)?;(\d+)
        replacement: $1:$2
        target_label: __address__
```

## Structured Logging

### Log Format Standards

We enforce JSON-structured logs across all services:

```javascript
const winston = require("winston");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: "user-service",
    version: process.env.APP_VERSION,
  },
  transports: [new winston.transports.Console()],
});

// Usage with context
logger.info("User login successful", {
  userId: user.id,
  email: user.email,
  method: "oauth",
  duration: loginDuration,
});

logger.error("Database connection failed", {
  error: err.message,
  host: dbConfig.host,
  retryAttempt: 3,
});
```

### Log Levels Strategy

- **ERROR**: Requires immediate attention
- **WARN**: Potential issues, degraded state
- **INFO**: Important business events
- **DEBUG**: Detailed diagnostic information

**Rule**: Production runs at INFO, DEBUG enabled on-demand.

### Correlation IDs

Every request gets a unique ID that follows it through all services:

```javascript
const { v4: uuidv4 } = require("uuid");

// Middleware to add correlation ID
app.use((req, res, next) => {
  req.correlationId = req.headers["x-correlation-id"] || uuidv4();
  res.setHeader("x-correlation-id", req.correlationId);

  // Add to logger context
  req.logger = logger.child({ correlationId: req.correlationId });

  next();
});

// Use in handlers
app.get("/api/users/:id", async (req, res) => {
  req.logger.info("Fetching user", { userId: req.params.id });

  try {
    const user = await userService.getUser(req.params.id);
    req.logger.info("User fetched successfully", { userId: user.id });
    res.json(user);
  } catch (err) {
    req.logger.error("Failed to fetch user", {
      userId: req.params.id,
      error: err.message,
    });
    res.status(500).json({ error: "Internal server error" });
  }
});
```

## Distributed Tracing

### OpenTelemetry Integration

We migrated to OpenTelemetry for vendor-neutral tracing:

```javascript
const { NodeTracerProvider } = require("@opentelemetry/sdk-trace-node");
const { registerInstrumentations } = require("@opentelemetry/instrumentation");
const { HttpInstrumentation } = require("@opentelemetry/instrumentation-http");
const {
  ExpressInstrumentation,
} = require("@opentelemetry/instrumentation-express");
const { Resource } = require("@opentelemetry/resources");
const {
  SemanticResourceAttributes,
} = require("@opentelemetry/semantic-conventions");
const {
  OTLPTraceExporter,
} = require("@opentelemetry/exporter-trace-otlp-http");
const { BatchSpanProcessor } = require("@opentelemetry/sdk-trace-base");

// Configure provider
const provider = new NodeTracerProvider({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: "user-service",
    [SemanticResourceAttributes.SERVICE_VERSION]: "1.2.0",
  }),
});

// Configure exporter
const exporter = new OTLPTraceExporter({
  url: "http://tempo:4318/v1/traces",
});

provider.addSpanProcessor(new BatchSpanProcessor(exporter));
provider.register();

// Auto-instrument libraries
registerInstrumentations({
  instrumentations: [new HttpInstrumentation(), new ExpressInstrumentation()],
});
```

### Custom Spans

Add business context to traces:

```javascript
const { trace } = require("@opentelemetry/api");

const tracer = trace.getTracer("user-service");

async function processOrder(orderId) {
  const span = tracer.startSpan("processOrder");
  span.setAttribute("order.id", orderId);

  try {
    // Validate order
    const validateSpan = tracer.startSpan("validateOrder", { parent: span });
    await validateOrder(orderId);
    validateSpan.setAttribute("validation.status", "success");
    validateSpan.end();

    // Process payment
    const paymentSpan = tracer.startSpan("processPayment", { parent: span });
    const payment = await processPayment(orderId);
    paymentSpan.setAttribute("payment.amount", payment.amount);
    paymentSpan.setAttribute("payment.method", payment.method);
    paymentSpan.end();

    span.setAttribute("order.status", "completed");
    return { success: true };
  } catch (err) {
    span.recordException(err);
    span.setAttribute("order.status", "failed");
    throw err;
  } finally {
    span.end();
  }
}
```

## Grafana Dashboards

### Service Dashboard Template

We created standard dashboards for every service:

**Row 1: Golden Signals**

- Request rate (req/s)
- Error rate (%)
- Latency (p50, p95, p99)
- Saturation (CPU, Memory)

**Row 2: Business Metrics**

- Service-specific KPIs
- Success/failure rates
- Queue depths

**Row 3: Infrastructure**

- Pod count and restarts
- Network I/O
- Disk usage

**Row 4: Dependencies**

- Database connection pool
- Cache hit rate
- External API calls

### Dashboard as Code

```json
{
  "dashboard": {
    "title": "User Service Overview",
    "panels": [
      {
        "title": "Request Rate",
        "targets": [
          {
            "expr": "rate(http_requests_total{service=\"user-service\"}[5m])"
          }
        ]
      },
      {
        "title": "Error Rate",
        "targets": [
          {
            "expr": "rate(http_requests_total{service=\"user-service\",status=~\"5..\"}[5m]) / rate(http_requests_total{service=\"user-service\"}[5m])"
          }
        ]
      }
    ]
  }
}
```

We store these in Git and deploy via ConfigMaps.

## Alerting Strategy

### Alert Design Principles

1. **Actionable**: Every alert should have a clear response
2. **Specific**: Include context for quick diagnosis
3. **Prioritized**: Critical vs warning severity
4. **Not noisy**: Tune thresholds carefully

### Example Alert Rules

```yaml
# prometheus-rules.yml
groups:
  - name: user-service-alerts
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: |
          (
            rate(http_requests_total{service="user-service",status=~"5.."}[5m])
            /
            rate(http_requests_total{service="user-service"}[5m])
          ) > 0.05
        for: 5m
        labels:
          severity: critical
          service: user-service
        annotations:
          summary: "High error rate detected"
          description: "User service error rate is {{ $value | humanizePercentage }} (threshold: 5%)"
          runbook: "https://wiki.example.com/runbooks/high-error-rate"

      - alert: HighLatency
        expr: |
          histogram_quantile(0.95,
            rate(http_request_duration_seconds_bucket{service="user-service"}[5m])
          ) > 2
        for: 10m
        labels:
          severity: warning
          service: user-service
        annotations:
          summary: "High latency detected"
          description: "User service p95 latency is {{ $value }}s (threshold: 2s)"

      - alert: PodCrashLooping
        expr: |
          rate(kube_pod_container_status_restarts_total{
            namespace="production",
            pod=~"user-service-.*"
          }[15m]) > 0
        labels:
          severity: critical
        annotations:
          summary: "Pod crash looping"
          description: "Pod {{ $labels.pod }} is crash looping"
```

### Alert Routing

```yaml
# alertmanager.yml
route:
  group_by: ["alertname", "service"]
  group_wait: 10s
  group_interval: 5m
  repeat_interval: 4h
  receiver: "slack-notifications"

  routes:
    - match:
        severity: critical
      receiver: "pagerduty"
      continue: true

    - match:
        severity: warning
      receiver: "slack-notifications"

receivers:
  - name: "slack-notifications"
    slack_configs:
      - api_url: "https://hooks.slack.com/services/xxx"
        channel: "#alerts"
        title: "{{ .GroupLabels.alertname }}"
        text: "{{ range .Alerts }}{{ .Annotations.description }}{{ end }}"

  - name: "pagerduty"
    pagerduty_configs:
      - service_key: "xxx"
```

## Debugging Workflows

### Scenario: API Latency Spike

1. **Check dashboard**: Identify affected service
2. **View traces**: Find slow requests
3. **Examine spans**: Identify bottleneck (DB? External API?)
4. **Check logs**: Search by trace ID for errors
5. **Review metrics**: Confirm resource constraints

### Trace → Logs Correlation

Grafana allows clicking a trace span and jumping to related logs:

```
TraceID: abc123def456
  └─ Span: database_query (2.3s)
       └─ Click "Logs" → Filtered logs with traceId=abc123def456
```

## Best Practices

### 1. Cardinality Management

**Problem**: Too many unique label combinations explode Prometheus storage

**Solution**:

- Limit label values (don't use user IDs as labels)
- Use histogram buckets wisely
- Monitor metric cardinality

```promql
# Check cardinality
count by (__name__) ({__name__!=""})
```

### 2. Sampling Strategy

**Problem**: Tracing every request is expensive

**Solution**:

- Sample 1-10% in production
- Always sample errors
- Sample 100% for specific operations

```javascript
const sampler = {
  shouldSample: (context) => {
    // Always sample errors
    if (context.attributes["http.status_code"] >= 500) {
      return { decision: SamplingDecision.RECORD_AND_SAMPLED };
    }
    // 5% sampling for normal requests
    return {
      decision:
        Math.random() < 0.05
          ? SamplingDecision.RECORD_AND_SAMPLED
          : SamplingDecision.NOT_RECORD,
    };
  },
};
```

### 3. Log Retention

Balance cost vs compliance:

- **Hot tier** (7 days): Full-text search, fast queries
- **Warm tier** (30 days): Compressed, slower queries
- **Cold tier** (1 year): Archive, compliance only

## Cost Optimization

Observability can get expensive. We reduced costs by:

1. **Metric aggregation**: Pre-aggregate high-cardinality metrics
2. **Log filtering**: Don't log debug in production
3. **Trace sampling**: Intelligent sampling strategies
4. **Retention policies**: Aggressive cleanup of old data
5. **Resource limits**: Set Prometheus/Loki memory limits

Savings: ~60% reduction in observability infrastructure costs.

## Conclusion

Comprehensive observability is non-negotiable in microservices. The investment pays off the first time you diagnose a production issue in minutes instead of hours.

Start with the basics (metrics, logs, traces), then evolve your practices as complexity grows.

## Related Resources

- [Observability Overview](../observability/overview)
- [Kubernetes Overview](../kubernetes/overview)
- [AWS Observability Architecture](../cloud/aws-architecture)

## Further Reading

- [Prometheus Best Practices](https://prometheus.io/docs/practices/)
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)
- [Grafana Loki](https://grafana.com/docs/loki/latest/)
