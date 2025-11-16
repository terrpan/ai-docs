---
title: Observability Best Practices
description: ''
sidebar_position: 1
category: Observability
tags:
  - observability
  - monitoring
  - logging
  - metrics
  - tracing
---

# Observability Best Practices

Comprehensive observability is critical for operating reliable, scalable systems. This guide covers the three pillars of observability: metrics, logs, and traces.

## The Three Pillars

### Metrics

- **What**: Numerical measurements over time
- **When**: Performance monitoring, alerting, capacity planning
- **Examples**: CPU usage, request rate, error rate, latency

### Logs

- **What**: Discrete events with context
- **When**: Debugging, audit trails, compliance
- **Examples**: Application logs, access logs, error logs

### Traces

- **What**: Request flow through distributed systems
- **When**: Understanding dependencies, identifying bottlenecks
- **Examples**: HTTP request traces, database query traces

## Metrics

### Prometheus Configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    cluster: production
    environment: prod

alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - alertmanager:9093

rule_files:
  - /etc/prometheus/rules/*.yml

scrape_configs:
  # Kubernetes service discovery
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
      - action: labelmap
        regex: __meta_kubernetes_pod_label_(.+)
      - source_labels: [__meta_kubernetes_namespace]
        action: replace
        target_label: kubernetes_namespace
      - source_labels: [__meta_kubernetes_pod_name]
        action: replace
        target_label: kubernetes_pod_name

  # Application metrics
  - job_name: "api-gateway"
    static_configs:
      - targets: ["api-gateway:8080"]
        labels:
          service: "api-gateway"
          environment: "production"
```

### Application Metrics (Node.js)

```javascript
// metrics.js
const promClient = require("prom-client");

// Create a Registry
const register = new promClient.Registry();

// Add default metrics (CPU, memory, etc.)
promClient.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5, 10],
});

const httpRequestTotal = new promClient.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
});

const activeConnections = new promClient.Gauge({
  name: "active_connections",
  help: "Number of active connections",
});

const businessMetrics = new promClient.Counter({
  name: "business_transactions_total",
  help: "Total business transactions",
  labelNames: ["type", "status"],
});

// Register metrics
register.registerMetric(httpRequestDuration);
register.registerMetric(httpRequestTotal);
register.registerMetric(activeConnections);
register.registerMetric(businessMetrics);

// Middleware for Express
function metricsMiddleware(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path;

    httpRequestDuration.observe(
      { method: req.method, route, status_code: res.statusCode },
      duration
    );

    httpRequestTotal.inc({
      method: req.method,
      route,
      status_code: res.statusCode,
    });
  });

  next();
}

// Metrics endpoint
function metricsEndpoint(req, res) {
  res.set("Content-Type", register.contentType);
  register.metrics().then((metrics) => {
    res.end(metrics);
  });
}

module.exports = {
  metricsMiddleware,
  metricsEndpoint,
  businessMetrics,
  activeConnections,
};
```

### Application Metrics (Java)

```java
// MetricsConfig.java
package com.enterprise.myservice.config;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MetricsConfig {

    @Bean
    public Counter businessTransactionCounter(MeterRegistry registry) {
        return Counter.builder("business.transactions.total")
                .description("Total business transactions")
                .tags("type", "payment")
                .register(registry);
    }

    @Bean
    public Timer databaseQueryTimer(MeterRegistry registry) {
        return Timer.builder("database.query.duration")
                .description("Database query duration")
                .publishPercentiles(0.5, 0.95, 0.99)
                .register(registry);
    }
}

// Using metrics
@Service
public class PaymentService {

    private final Counter transactionCounter;
    private final Timer queryTimer;

    public PaymentService(Counter transactionCounter, Timer queryTimer) {
        this.transactionCounter = transactionCounter;
        this.queryTimer = queryTimer;
    }

    public void processPayment(Payment payment) {
        transactionCounter.increment();

        queryTimer.record(() -> {
            // Database operation
            paymentRepository.save(payment);
        });
    }
}
```

### Grafana Dashboard

```json
{
  "dashboard": {
    "title": "API Gateway Metrics",
    "panels": [
      {
        "title": "Request Rate",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total[5m])) by (service)",
            "legendFormat": "{{service}}"
          }
        ],
        "type": "graph"
      },
      {
        "title": "Error Rate",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total{status_code=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))",
            "legendFormat": "Error Rate"
          }
        ],
        "type": "graph"
      },
      {
        "title": "P95 Latency",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route))",
            "legendFormat": "{{route}}"
          }
        ],
        "type": "graph"
      },
      {
        "title": "Active Connections",
        "targets": [
          {
            "expr": "active_connections",
            "legendFormat": "Connections"
          }
        ],
        "type": "graph"
      }
    ]
  }
}
```

## Logging

### Structured Logging (Node.js)

```javascript
// logger.js
const winston = require("winston");
const { format } = winston;

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.json()
  ),
  defaultMeta: {
    service: process.env.SERVICE_NAME || "api-gateway",
    environment: process.env.NODE_ENV,
    version: process.env.APP_VERSION,
  },
  transports: [
    new winston.transports.Console({
      format: format.combine(
        format.colorize(),
        format.printf(({ timestamp, level, message, ...meta }) => {
          return `${timestamp} [${level}]: ${message} ${
            Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ""
          }`;
        })
      ),
    }),
  ],
});

// Request logging middleware
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;

    logger.info("HTTP Request", {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      userAgent: req.get("user-agent"),
      ip: req.ip,
      userId: req.user?.id,
    });
  });

  next();
}

// Business event logging
function logBusinessEvent(eventType, data) {
  logger.info("Business Event", {
    event_type: eventType,
    ...data,
  });
}

// Error logging
function logError(error, context = {}) {
  logger.error("Application Error", {
    message: error.message,
    stack: error.stack,
    ...context,
  });
}

module.exports = { logger, requestLogger, logBusinessEvent, logError };
```

### Structured Logging (Java)

```java
// LoggingConfig.java
package com.enterprise.myservice.config;

import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.contrib.json.classic.JsonLayout;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;

@Configuration
public class LoggingConfig {

    @PostConstruct
    public void configureJsonLogging() {
        LoggerContext context = (LoggerContext) LoggerFactory.getILoggerFactory();
        JsonLayout jsonLayout = new JsonLayout();
        jsonLayout.setContext(context);
        jsonLayout.start();
    }
}

// Using structured logging
@Service
@Slf4j
public class UserService {

    public void createUser(UserRequest request) {
        MDC.put("user_email", request.getEmail());
        MDC.put("operation", "create_user");

        try {
            log.info("Creating new user");

            User user = userRepository.save(new User(request));

            log.info("User created successfully",
                    kv("user_id", user.getId()),
                    kv("email", user.getEmail()));
        } catch (Exception e) {
            log.error("Failed to create user",
                    kv("error", e.getMessage()),
                    e);
            throw e;
        } finally {
            MDC.clear();
        }
    }
}
```

### Log Aggregation with Loki

```yaml
# loki-config.yaml
auth_enabled: false

server:
  http_listen_port: 3100

ingester:
  lifecycler:
    address: 127.0.0.1
    ring:
      kvstore:
        store: inmemory
      replication_factor: 1
  chunk_idle_period: 5m
  chunk_retain_period: 30s

schema_config:
  configs:
    - from: 2023-01-01
      store: boltdb-shipper
      object_store: s3
      schema: v11
      index:
        prefix: loki_index_
        period: 24h

storage_config:
  boltdb_shipper:
    active_index_directory: /loki/index
    cache_location: /loki/cache
    shared_store: s3
  aws:
    s3: s3://us-east-1/loki-data
    s3forcepathstyle: true

limits_config:
  enforce_metric_name: false
  reject_old_samples: true
  reject_old_samples_max_age: 168h
  ingestion_rate_mb: 10
  ingestion_burst_size_mb: 20

chunk_store_config:
  max_look_back_period: 0s

table_manager:
  retention_deletes_enabled: true
  retention_period: 2160h # 90 days
```

### Promtail Configuration

```yaml
# promtail-config.yaml
server:
  http_listen_port: 9080
  grpc_listen_port: 0

positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: kubernetes-pods
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_label_app]
        target_label: app
      - source_labels: [__meta_kubernetes_namespace]
        target_label: namespace
      - source_labels: [__meta_kubernetes_pod_name]
        target_label: pod
      - source_labels: [__meta_kubernetes_pod_container_name]
        target_label: container
    pipeline_stages:
      - json:
          expressions:
            level: level
            message: message
            timestamp: timestamp
      - labels:
          level:
      - timestamp:
          source: timestamp
          format: RFC3339Nano
```

## Distributed Tracing

### OpenTelemetry (Node.js)

```javascript
// tracing.js
const { NodeSDK } = require("@opentelemetry/sdk-node");
const {
  getNodeAutoInstrumentations,
} = require("@opentelemetry/auto-instrumentations-node");
const {
  OTLPTraceExporter,
} = require("@opentelemetry/exporter-trace-otlp-http");
const { Resource } = require("@opentelemetry/resources");
const {
  SemanticResourceAttributes,
} = require("@opentelemetry/semantic-conventions");

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: "api-gateway",
    [SemanticResourceAttributes.SERVICE_VERSION]: process.env.APP_VERSION,
    environment: process.env.NODE_ENV,
  }),
  traceExporter: new OTLPTraceExporter({
    url:
      process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "http://jaeger:4318/v1/traces",
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-fs": {
        enabled: false,
      },
    }),
  ],
});

sdk.start();

// Custom spans
const { trace } = require("@opentelemetry/api");

async function processOrder(orderId) {
  const tracer = trace.getTracer("order-processor");
  const span = tracer.startSpan("processOrder");

  span.setAttribute("order.id", orderId);

  try {
    // Validate order
    const validationSpan = tracer.startSpan("validateOrder", {
      parent: span,
    });
    await validateOrder(orderId);
    validationSpan.end();

    // Process payment
    const paymentSpan = tracer.startSpan("processPayment", {
      parent: span,
    });
    await processPayment(orderId);
    paymentSpan.end();

    span.setStatus({ code: 1 }); // OK
  } catch (error) {
    span.recordException(error);
    span.setStatus({ code: 2, message: error.message }); // ERROR
    throw error;
  } finally {
    span.end();
  }
}
```

### OpenTelemetry (Java)

```java
// TracingConfig.java
package com.enterprise.myservice.config;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.trace.Tracer;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.trace.SdkTracerProvider;
import io.opentelemetry.sdk.trace.export.BatchSpanProcessor;
import io.opentelemetry.exporter.otlp.trace.OtlpGrpcSpanExporter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TracingConfig {

    @Bean
    public OpenTelemetry openTelemetry() {
        OtlpGrpcSpanExporter spanExporter = OtlpGrpcSpanExporter.builder()
                .setEndpoint("http://jaeger:4317")
                .build();

        SdkTracerProvider tracerProvider = SdkTracerProvider.builder()
                .addSpanProcessor(BatchSpanProcessor.builder(spanExporter).build())
                .build();

        return OpenTelemetrySdk.builder()
                .setTracerProvider(tracerProvider)
                .buildAndRegisterGlobal();
    }

    @Bean
    public Tracer tracer(OpenTelemetry openTelemetry) {
        return openTelemetry.getTracer("api-gateway", "1.0.0");
    }
}

// Using tracing
@Service
public class OrderService {

    private final Tracer tracer;

    public OrderService(Tracer tracer) {
        this.tracer = tracer;
    }

    public Order processOrder(String orderId) {
        Span span = tracer.spanBuilder("processOrder")
                .setAttribute("order.id", orderId)
                .startSpan();

        try (Scope scope = span.makeCurrent()) {
            // Validate order
            validateOrder(orderId);

            // Process payment
            processPayment(orderId);

            span.setStatus(StatusCode.OK);
            return order;
        } catch (Exception e) {
            span.recordException(e);
            span.setStatus(StatusCode.ERROR, e.getMessage());
            throw e;
        } finally {
            span.end();
        }
    }
}
```

## Alerting

### Prometheus Alert Rules

```yaml
# alerts/api-gateway.yml
groups:
  - name: api-gateway
    interval: 30s
    rules:
      # High error rate
      - alert: HighErrorRate
        expr: |
          (
            sum(rate(http_requests_total{status_code=~"5.."}[5m]))
            /
            sum(rate(http_requests_total[5m]))
          ) > 0.05
        for: 5m
        labels:
          severity: critical
          service: api-gateway
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value | humanizePercentage }} (threshold: 5%)"

      # High latency
      - alert: HighLatency
        expr: |
          histogram_quantile(0.95,
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route)
          ) > 1
        for: 10m
        labels:
          severity: warning
          service: api-gateway
        annotations:
          summary: "High request latency"
          description: "P95 latency for {{ $labels.route }} is {{ $value }}s"

      # Service down
      - alert: ServiceDown
        expr: up{job="api-gateway"} == 0
        for: 2m
        labels:
          severity: critical
          service: api-gateway
        annotations:
          summary: "Service is down"
          description: "API Gateway has been down for more than 2 minutes"

      # High memory usage
      - alert: HighMemoryUsage
        expr: |
          (
            process_resident_memory_bytes{job="api-gateway"}
            /
            container_spec_memory_limit_bytes{pod=~"api-gateway.*"}
          ) > 0.90
        for: 5m
        labels:
          severity: warning
          service: api-gateway
        annotations:
          summary: "High memory usage"
          description: "Memory usage is {{ $value | humanizePercentage }}"

      # Database connection pool exhaustion
      - alert: DatabaseConnectionPoolExhausted
        expr: |
          (
            hikaricp_connections_active{pool="primary"}
            /
            hikaricp_connections_max{pool="primary"}
          ) > 0.90
        for: 5m
        labels:
          severity: warning
          service: api-gateway
        annotations:
          summary: "Database connection pool nearly exhausted"
          description: "Connection pool usage is {{ $value | humanizePercentage }}"
```

### AlertManager Configuration

```yaml
# alertmanager.yml
global:
  resolve_timeout: 5m
  slack_api_url: ${SLACK_WEBHOOK_URL}

route:
  group_by: ["alertname", "service"]
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: "default"

  routes:
    # Critical alerts go to PagerDuty
    - match:
        severity: critical
      receiver: "pagerduty"
      continue: true

    # All alerts go to Slack
    - match_re:
        severity: critical|warning
      receiver: "slack-alerts"

receivers:
  - name: "default"
    slack_configs:
      - channel: "#platform-alerts"
        title: "Alert: {{ .GroupLabels.alertname }}"
        text: "{{ range .Alerts }}{{ .Annotations.description }}{{ end }}"

  - name: "slack-alerts"
    slack_configs:
      - channel: "#platform-alerts"
        title: "{{ .GroupLabels.severity | toUpper }}: {{ .GroupLabels.alertname }}"
        text: |
          {{ range .Alerts }}
          *Service:* {{ .Labels.service }}
          *Description:* {{ .Annotations.description }}
          *Runbook:* {{ .Annotations.runbook_url }}
          {{ end }}
        color: '{{ if eq .Status "firing" }}danger{{ else }}good{{ end }}'

  - name: "pagerduty"
    pagerduty_configs:
      - service_key: ${PAGERDUTY_SERVICE_KEY}
        description: "{{ .GroupLabels.alertname }}: {{ .GroupLabels.service }}"

inhibit_rules:
  - source_match:
      severity: "critical"
    target_match:
      severity: "warning"
    equal: ["alertname", "service"]
```

## Service Level Objectives (SLOs)

### Defining SLOs

```yaml
# slos.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: api-gateway-slos
spec:
  groups:
    - name: slos
      interval: 30s
      rules:
        # Availability SLO: 99.9%
        - record: slo:availability:ratio
          expr: |
            (
              sum(rate(http_requests_total{status_code!~"5.."}[30d]))
              /
              sum(rate(http_requests_total[30d]))
            )

        - alert: SLOAvailabilityBreach
          expr: slo:availability:ratio < 0.999
          labels:
            severity: critical
          annotations:
            summary: "Availability SLO breach"
            description: "Availability is {{ $value | humanizePercentage }} (target: 99.9%)"

        # Latency SLO: 95% of requests < 500ms
        - record: slo:latency:ratio
          expr: |
            (
              histogram_quantile(0.95,
                sum(rate(http_request_duration_seconds_bucket[30d])) by (le)
              ) < 0.5
            )

        # Error budget
        - record: slo:error_budget:remaining
          expr: |
            1 - (
              (1 - slo:availability:ratio)
              /
              (1 - 0.999)
            )
```

## Dashboards

### Executive Dashboard

Key metrics for leadership:

- System uptime
- Request success rate
- P95 latency
- Active users
- Business transactions/min
- Cost per transaction
- Incident count

### Operations Dashboard

For on-call engineers:

- Service health status
- Active alerts
- Request rate by service
- Error rates
- Latency percentiles
- Resource utilization
- Database performance

### Developer Dashboard

For development teams:

- Deployment frequency
- Change failure rate
- Mean time to recovery
- API endpoint performance
- Database query performance
- Cache hit rates
- Background job success rates

## Best Practices

### Metrics

- Use consistent naming conventions
- Include meaningful labels
- Avoid high-cardinality labels (e.g., user IDs)
- Set appropriate histogram buckets
- Monitor business metrics, not just technical

### Logs

- Use structured logging (JSON)
- Include request IDs for tracing
- Log at appropriate levels
- Include contextual information
- Don't log sensitive data (PII, passwords)

### Traces

- Trace critical paths
- Include relevant attributes
- Sample appropriately in high-traffic scenarios
- Link traces to logs
- Use trace context propagation

### Alerts

- Alert on symptoms, not causes
- Make alerts actionable
- Include runbook links
- Avoid alert fatigue
- Review and tune regularly

## Related Documentation

- [Prometheus Setup](./prometheus-setup)
- [Grafana Dashboard Guide](./grafana-dashboards)
- [Incident Response](../operations/incident-response)
- [SLO Management](./slo-management)
