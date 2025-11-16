---
slug: aws-architecture-patterns
title: AWS Architecture Patterns for Scalable Applications
description: Battle-tested AWS patterns we use in production
date: '2025-11-16'
authors:
  - name: Platform Team
    title: Engineering
tags:
  - aws
  - cloud
  - architecture
  - scalability
  - best-practices
---

# AWS Architecture Patterns for Scalable Applications

After building and scaling multiple applications on AWS, we've developed a set of architecture patterns that consistently deliver reliability, scalability, and cost-efficiency.

## Our Core Principles

1. **Design for failure**: Everything will fail eventually
2. **Scale horizontally**: Add more instances, not bigger ones
3. **Automate everything**: Manual processes don't scale
4. **Immutable infrastructure**: Replace, don't modify
5. **Security by default**: Least privilege, defense in depth

## Pattern 1: Multi-Tier Web Application

### Architecture Overview

```
Internet → ALB → ECS Fargate → RDS Multi-AZ
                 ↓
              ElastiCache
                 ↓
              S3 (static assets)
```

### Key Components

**Application Load Balancer (ALB)**:

- SSL termination
- Path-based routing
- Health checks
- Web Application Firewall (WAF)

**ECS Fargate**:

- Serverless containers
- Auto-scaling based on CPU/memory
- No server management
- Task definitions for configuration

**RDS Multi-AZ**:

- Automated backups
- Read replicas for scaling reads
- Automatic failover
- Encryption at rest and in transit

**ElastiCache (Redis)**:

- Session storage
- Application caching
- Pub/sub for real-time features

### Terraform Example

```hcl
# VPC with public and private subnets
module "vpc" {
  source = "terraform-aws-modules/vpc/aws"

  name = "prod-vpc"
  cidr = "10.0.0.0/16"

  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

  enable_nat_gateway = true
  single_nat_gateway = false  # NAT Gateway per AZ for HA

  enable_dns_hostnames = true
  enable_dns_support   = true
}

# Application Load Balancer
resource "aws_lb" "app" {
  name               = "app-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = module.vpc.public_subnets

  enable_deletion_protection = true

  tags = {
    Environment = "production"
  }
}

# ECS Cluster
resource "aws_ecs_cluster" "main" {
  name = "prod-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# ECS Task Definition
resource "aws_ecs_task_definition" "app" {
  family                   = "app"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn

  container_definitions = jsonencode([{
    name  = "app"
    image = "123456789.dkr.ecr.us-east-1.amazonaws.com/app:latest"

    portMappings = [{
      containerPort = 3000
      protocol      = "tcp"
    }]

    environment = [
      { name = "NODE_ENV", value = "production" },
      { name = "REDIS_HOST", value = aws_elasticache_cluster.redis.cache_nodes.0.address }
    ]

    secrets = [
      {
        name      = "DB_PASSWORD"
        valueFrom = aws_secretsmanager_secret.db_password.arn
      }
    ]

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        "awslogs-group"         = "/ecs/app"
        "awslogs-region"        = "us-east-1"
        "awslogs-stream-prefix" = "ecs"
      }
    }
  }])
}

# Auto Scaling
resource "aws_appautoscaling_target" "ecs" {
  max_capacity       = 10
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.app.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "cpu" {
  name               = "cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs.resource_id
  scalable_dimension = aws_appautoscaling_target.ecs.scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0
  }
}
```

### Cost Optimization

- **Use Fargate Spot** for non-critical workloads (70% cost savings)
- **RDS Reserved Instances** for predictable workloads
- **S3 Intelligent-Tiering** for static assets
- **CloudFront CDN** to reduce ALB/origin costs

## Pattern 2: Event-Driven Architecture

### Architecture Overview

```
API Gateway → Lambda → EventBridge → Lambda Functions
                ↓                          ↓
              DynamoDB              SQS → Lambda
                                      ↓
                                    SNS → Email/SMS
```

### When to Use

- Asynchronous processing
- Loosely coupled services
- Variable or unpredictable traffic
- Microservices communication

### Implementation

```typescript
// Producer: Publish events to EventBridge
import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";

const client = new EventBridgeClient({ region: "us-east-1" });

export async function publishOrderEvent(order: Order) {
  const command = new PutEventsCommand({
    Entries: [
      {
        Source: "order.service",
        DetailType: "OrderPlaced",
        Detail: JSON.stringify({
          orderId: order.id,
          userId: order.userId,
          amount: order.amount,
          timestamp: new Date().toISOString(),
        }),
        EventBusName: "default",
      },
    ],
  });

  await client.send(command);
}

// Consumer: Process events in Lambda
export async function handler(event: EventBridgeEvent) {
  for (const record of event.Records) {
    const order = JSON.parse(record.body);

    // Process order
    await processPayment(order);
    await updateInventory(order);
    await sendConfirmationEmail(order);
  }
}
```

### EventBridge Rules

```hcl
resource "aws_cloudwatch_event_rule" "order_placed" {
  name        = "order-placed"
  description = "Trigger on order placement"

  event_pattern = jsonencode({
    source      = ["order.service"]
    detail-type = ["OrderPlaced"]
  })
}

resource "aws_cloudwatch_event_target" "order_processor" {
  rule      = aws_cloudwatch_event_rule.order_placed.name
  target_id = "ProcessOrder"
  arn       = aws_lambda_function.order_processor.arn
}

resource "aws_cloudwatch_event_target" "inventory_update" {
  rule      = aws_cloudwatch_event_rule.order_placed.name
  target_id = "UpdateInventory"
  arn       = aws_lambda_function.inventory_updater.arn
}
```

### Error Handling

```typescript
// SQS Dead Letter Queue for failed messages
const queueConfig = {
  QueueName: "order-processing-queue",
  RedrivePolicy: JSON.stringify({
    deadLetterTargetArn: dlqArn,
    maxReceiveCount: 3, // Retry 3 times before DLQ
  }),
  VisibilityTimeout: 300, // 5 minutes
};

// Lambda with retries
export const handler = async (event: SQSEvent) => {
  for (const record of event.Records) {
    try {
      await processMessage(record);
    } catch (error) {
      console.error("Processing failed:", error);
      // Let SQS retry (don't delete message)
      throw error;
    }
  }
};
```

## Pattern 3: Data Lake Architecture

### Architecture Overview

```
Data Sources → Kinesis Firehose → S3 (Raw)
                                    ↓
                               Glue ETL → S3 (Processed)
                                           ↓
                                   Athena / QuickSight
```

### Use Cases

- Log aggregation and analysis
- Business intelligence
- Machine learning pipelines
- Compliance and auditing

### Implementation

```hcl
# S3 Buckets with lifecycle policies
resource "aws_s3_bucket" "data_lake" {
  bucket = "company-data-lake"
}

resource "aws_s3_bucket_lifecycle_configuration" "data_lake" {
  bucket = aws_s3_bucket.data_lake.id

  rule {
    id     = "raw-data-lifecycle"
    status = "Enabled"

    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }

    transition {
      days          = 90
      storage_class = "GLACIER"
    }

    expiration {
      days = 365
    }
  }
}

# Kinesis Firehose for streaming ingestion
resource "aws_kinesis_firehose_delivery_stream" "logs" {
  name        = "application-logs"
  destination = "extended_s3"

  extended_s3_configuration {
    role_arn   = aws_iam_role.firehose.arn
    bucket_arn = aws_s3_bucket.data_lake.arn
    prefix     = "raw/logs/year=!{timestamp:yyyy}/month=!{timestamp:MM}/day=!{timestamp:dd}/"

    # Buffer incoming data
    buffering_size     = 128  # MB
    buffering_interval = 300  # seconds

    # Data transformation with Lambda
    processing_configuration {
      enabled = true

      processors {
        type = "Lambda"
        parameters {
          parameter_name  = "LambdaArn"
          parameter_value = aws_lambda_function.transform.arn
        }
      }
    }

    # Parquet conversion
    data_format_conversion_configuration {
      schema_configuration {
        database_name = aws_glue_catalog_database.data_lake.name
        table_name    = aws_glue_catalog_table.logs.name
        role_arn      = aws_iam_role.firehose.arn
      }

      output_format_configuration {
        serializer {
          parquet_ser_de {}
        }
      }
    }
  }
}

# Glue Crawler for schema detection
resource "aws_glue_crawler" "logs" {
  name          = "logs-crawler"
  role          = aws_iam_role.glue_crawler.arn
  database_name = aws_glue_catalog_database.data_lake.name

  s3_target {
    path = "s3://${aws_s3_bucket.data_lake.id}/processed/logs"
  }

  schedule = "cron(0 1 * * ? *)"  # Daily at 1 AM
}

# Athena for querying
resource "aws_athena_workgroup" "analytics" {
  name = "analytics"

  configuration {
    result_configuration {
      output_location = "s3://${aws_s3_bucket.athena_results.id}/output/"

      encryption_configuration {
        encryption_option = "SSE_S3"
      }
    }
  }
}
```

### Querying with Athena

```sql
-- Query logs efficiently with partitions
SELECT
  timestamp,
  user_id,
  action,
  duration_ms
FROM logs
WHERE year = '2025'
  AND month = '11'
  AND day = '15'
  AND duration_ms > 1000
ORDER BY duration_ms DESC
LIMIT 100;

-- Aggregate analytics
SELECT
  DATE_TRUNC('hour', timestamp) AS hour,
  COUNT(*) AS request_count,
  AVG(duration_ms) AS avg_duration,
  PERCENTILE_APPROX(duration_ms, 0.95) AS p95_duration
FROM logs
WHERE year = '2025' AND month = '11'
GROUP BY DATE_TRUNC('hour', timestamp)
ORDER BY hour;
```

## Pattern 4: Multi-Region Active-Active

### Architecture Overview

```
Route 53 (Geolocation) → Region 1: ALB → ECS
                       → Region 2: ALB → ECS
                            ↓
                      DynamoDB Global Tables
                      S3 Cross-Region Replication
```

### When to Use

- Global user base
- Compliance requirements (data residency)
- Disaster recovery with zero RPO
- Maximum availability

### Implementation Highlights

```hcl
# Route 53 for global load balancing
resource "aws_route53_record" "app" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "app.example.com"
  type    = "A"

  geolocation_routing_policy {
    continent = "EU"
  }

  alias {
    name                   = aws_lb.eu_west_1.dns_name
    zone_id                = aws_lb.eu_west_1.zone_id
    evaluate_target_health = true
  }
}

# DynamoDB Global Table
resource "aws_dynamodb_table" "users" {
  name         = "users"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "userId"

  attribute {
    name = "userId"
    type = "S"
  }

  replica {
    region_name = "us-east-1"
  }

  replica {
    region_name = "eu-west-1"
  }

  replica {
    region_name = "ap-southeast-1"
  }

  stream_enabled   = true
  stream_view_type = "NEW_AND_OLD_IMAGES"
}

# S3 Cross-Region Replication
resource "aws_s3_bucket_replication_configuration" "replication" {
  bucket = aws_s3_bucket.source.id
  role   = aws_iam_role.replication.arn

  rule {
    id     = "replicate-all"
    status = "Enabled"

    destination {
      bucket        = aws_s3_bucket.destination.arn
      storage_class = "STANDARD_IA"

      replication_time {
        status = "Enabled"
        time {
          minutes = 15
        }
      }
    }
  }
}
```

## Security Best Practices

### 1. Network Isolation

```hcl
# Security groups with least privilege
resource "aws_security_group" "app" {
  name        = "app-sg"
  description = "Application security group"
  vpc_id      = module.vpc.vpc_id

  # Only accept traffic from ALB
  ingress {
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  # Allow outbound to specific services
  egress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.rds.id]
  }
}
```

### 2. Secrets Management

```typescript
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const client = new SecretsManagerClient({ region: "us-east-1" });

export async function getSecret(secretName: string): Promise<string> {
  const command = new GetSecretValueCommand({ SecretId: secretName });
  const response = await client.send(command);
  return response.SecretString!;
}

// Use in application
const dbPassword = await getSecret("prod/db/password");
```

### 3. IAM Least Privilege

```hcl
resource "aws_iam_role_policy" "ecs_task" {
  name = "ecs-task-policy"
  role = aws_iam_role.ecs_task.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject"
        ]
        Resource = "${aws_s3_bucket.app.arn}/uploads/*"
      },
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue"
        ]
        Resource = aws_secretsmanager_secret.db_password.arn
      }
    ]
  })
}
```

## Monitoring and Observability

### CloudWatch Dashboards

```hcl
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "app-overview"

  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric"
        properties = {
          metrics = [
            ["AWS/ApplicationELB", "TargetResponseTime", { stat = "Average" }],
            [".", "RequestCount", { stat = "Sum" }],
            [".", "HTTPCode_Target_5XX_Count", { stat = "Sum" }]
          ]
          period = 300
          stat   = "Average"
          region = "us-east-1"
          title  = "ALB Metrics"
        }
      }
    ]
  })
}
```

## Conclusion

These patterns form the foundation of our AWS architecture. They're battle-tested, scalable, and cost-effective. Choose the pattern that fits your use case, and adapt as needed.

## Related Resources

- [AWS Architecture Guide](../cloud/aws-architecture)
- [Kubernetes on AWS](/infrastructure/kubernetes/overview)
- [CI/CD Pipelines](/cicd/pipeline-best-practices)

## Further Reading

- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
- [AWS Solutions Library](https://aws.amazon.com/solutions/)
