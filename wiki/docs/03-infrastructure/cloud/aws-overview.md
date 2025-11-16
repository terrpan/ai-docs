---
title: AWS Cloud Architecture Standards
description: ""
sidebar_position: 1
category: Cloud
tags:
  - aws
  - cloud
  - architecture
  - best-practices
---

# AWS Cloud Architecture Standards

Enterprise standards for building cloud-native applications on Amazon Web Services.

## Well-Architected Framework

Our architecture decisions align with AWS Well-Architected Framework pillars:

### Operational Excellence

- Infrastructure as Code (Terraform)
- Automated deployments
- Comprehensive monitoring
- Regular operations reviews

### Security

- Encryption at rest and in transit
- IAM least privilege access
- Network segmentation
- Security scanning and compliance

### Reliability

- Multi-AZ deployments
- Auto-scaling
- Disaster recovery planning
- Regular backup and testing

### Performance Efficiency

- Right-sizing resources
- Caching strategies
- CDN usage
- Database optimization

### Cost Optimization

- Resource tagging
- Reserved instances for predictable workloads
- Spot instances for batch processing
- Regular cost reviews

### Sustainability

- Energy-efficient instance types
- Resource optimization
- Serverless where appropriate

## Account Structure

### Multi-Account Strategy

```
Root Organization
├── Security OU
│   ├── Security Account (GuardDuty, Security Hub)
│   └── Logging Account (CloudTrail, Config)
├── Infrastructure OU
│   ├── Network Account (Transit Gateway, VPNs)
│   ├── Shared Services Account (DNS, CI/CD)
│   └── Monitoring Account (Prometheus, Grafana)
└── Workloads OU
    ├── Production Account
    ├── Staging Account
    ├── Development Account
    └── Sandbox Accounts
```

### Account Standards

| Account Type | Purpose                 | Access Control           |
| ------------ | ----------------------- | ------------------------ |
| Production   | Production workloads    | Restricted, audit logged |
| Staging      | Pre-production testing  | Team access, monitored   |
| Development  | Development and testing | Team access              |
| Sandbox      | Experimentation         | Individual access        |

## Network Architecture

### VPC Design

```
Production VPC (10.0.0.0/16)
├── Public Subnets (NAT Gateway, Load Balancers)
│   ├── us-east-1a: 10.0.0.0/24
│   ├── us-east-1b: 10.0.1.0/24
│   └── us-east-1c: 10.0.2.0/24
├── Private Subnets (Application Servers)
│   ├── us-east-1a: 10.0.10.0/24
│   ├── us-east-1b: 10.0.11.0/24
│   └── us-east-1c: 10.0.12.0/24
└── Database Subnets (RDS, ElastiCache)
    ├── us-east-1a: 10.0.20.0/24
    ├── us-east-1b: 10.0.21.0/24
    └── us-east-1c: 10.0.22.0/24
```

### Terraform VPC Configuration

```hcl
# vpc.tf
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.0"

  name = "${var.environment}-${var.project}-vpc"
  cidr = var.vpc_cidr

  azs              = data.aws_availability_zones.available.names
  public_subnets   = var.public_subnet_cidrs
  private_subnets  = var.private_subnet_cidrs
  database_subnets = var.database_subnet_cidrs

  enable_nat_gateway   = true
  single_nat_gateway   = var.environment != "production"
  enable_dns_hostnames = true
  enable_dns_support   = true

  enable_flow_log                      = true
  create_flow_log_cloudwatch_iam_role  = true
  create_flow_log_cloudwatch_log_group = true

  public_subnet_tags = {
    "kubernetes.io/role/elb" = "1"
  }

  private_subnet_tags = {
    "kubernetes.io/role/internal-elb" = "1"
  }

  tags = merge(
    var.common_tags,
    {
      Name        = "${var.environment}-${var.project}-vpc"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  )
}
```

### Security Groups

```hcl
# security_groups.tf
resource "aws_security_group" "alb" {
  name_prefix = "${var.environment}-alb-"
  description = "Security group for Application Load Balancer"
  vpc_id      = module.vpc.vpc_id

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTPS from internet"
  }

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTP from internet (redirect to HTTPS)"
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "All outbound traffic"
  }

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-alb-sg"
    }
  )
}

resource "aws_security_group" "app" {
  name_prefix = "${var.environment}-app-"
  description = "Security group for application servers"
  vpc_id      = module.vpc.vpc_id

  ingress {
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
    description     = "HTTP from ALB"
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "All outbound traffic"
  }

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-app-sg"
    }
  )
}

resource "aws_security_group" "rds" {
  name_prefix = "${var.environment}-rds-"
  description = "Security group for RDS instances"
  vpc_id      = module.vpc.vpc_id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
    description     = "PostgreSQL from application"
  }

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-rds-sg"
    }
  )
}
```

## EKS Configuration

### EKS Cluster

```hcl
# eks.tf
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 19.0"

  cluster_name    = "${var.environment}-${var.project}-eks"
  cluster_version = "1.28"

  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets

  cluster_endpoint_public_access  = false
  cluster_endpoint_private_access = true

  cluster_addons = {
    coredns = {
      most_recent = true
    }
    kube-proxy = {
      most_recent = true
    }
    vpc-cni = {
      most_recent = true
    }
    aws-ebs-csi-driver = {
      most_recent = true
    }
  }

  eks_managed_node_groups = {
    general = {
      min_size     = 3
      max_size     = 10
      desired_size = 3

      instance_types = ["t3.xlarge"]
      capacity_type  = "ON_DEMAND"

      labels = {
        workload = "general"
      }

      tags = {
        Name = "${var.environment}-general-node"
      }
    }

    compute = {
      min_size     = 0
      max_size     = 20
      desired_size = 2

      instance_types = ["c5.2xlarge"]
      capacity_type  = "SPOT"

      labels = {
        workload = "compute-intensive"
      }

      taints = [
        {
          key    = "workload"
          value  = "compute"
          effect = "NoSchedule"
        }
      ]

      tags = {
        Name = "${var.environment}-compute-node"
      }
    }
  }

  cluster_security_group_additional_rules = {
    ingress_nodes_ephemeral_ports_tcp = {
      description                = "Nodes on ephemeral ports"
      protocol                   = "tcp"
      from_port                  = 1025
      to_port                    = 65535
      type                       = "ingress"
      source_node_security_group = true
    }
  }

  node_security_group_additional_rules = {
    ingress_self_all = {
      description = "Node to node all traffic"
      protocol    = "-1"
      from_port   = 0
      to_port     = 0
      type        = "ingress"
      self        = true
    }
  }

  tags = merge(
    var.common_tags,
    {
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  )
}
```

### EKS IAM Roles for Service Accounts (IRSA)

```hcl
# irsa.tf
module "irsa_external_secrets" {
  source  = "terraform-aws-modules/iam/aws//modules/iam-role-for-service-accounts-eks"
  version = "~> 5.0"

  role_name = "${var.environment}-external-secrets-irsa"

  role_policy_arns = {
    policy = aws_iam_policy.external_secrets.arn
  }

  oidc_providers = {
    main = {
      provider_arn               = module.eks.oidc_provider_arn
      namespace_service_accounts = ["external-secrets:external-secrets"]
    }
  }

  tags = var.common_tags
}

resource "aws_iam_policy" "external_secrets" {
  name        = "${var.environment}-external-secrets-policy"
  description = "Policy for External Secrets Operator to access Secrets Manager"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret"
        ]
        Resource = "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.environment}/*"
      }
    ]
  })
}
```

## RDS Configuration

### Multi-AZ PostgreSQL

```hcl
# rds.tf
module "db" {
  source  = "terraform-aws-modules/rds/aws"
  version = "~> 6.0"

  identifier = "${var.environment}-${var.project}-db"

  engine               = "postgres"
  engine_version       = "15.4"
  family               = "postgres15"
  major_engine_version = "15"
  instance_class       = var.db_instance_class

  allocated_storage     = 100
  max_allocated_storage = 1000
  storage_encrypted     = true
  kms_key_id           = aws_kms_key.rds.arn

  db_name  = var.db_name
  username = var.db_username
  port     = 5432

  multi_az               = var.environment == "production"
  db_subnet_group_name   = module.vpc.database_subnet_group
  vpc_security_group_ids = [aws_security_group.rds.id]

  maintenance_window              = "Mon:00:00-Mon:03:00"
  backup_window                   = "03:00-06:00"
  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]
  create_cloudwatch_log_group     = true

  backup_retention_period = var.environment == "production" ? 30 : 7
  skip_final_snapshot     = var.environment != "production"
  deletion_protection     = var.environment == "production"

  performance_insights_enabled          = true
  performance_insights_retention_period = 7
  create_monitoring_role                = true
  monitoring_interval                   = 60

  parameters = [
    {
      name  = "autovacuum"
      value = 1
    },
    {
      name  = "client_encoding"
      value = "utf8"
    },
    {
      name  = "log_statement"
      value = "all"
    },
    {
      name  = "log_min_duration_statement"
      value = "1000"
    }
  ]

  tags = merge(
    var.common_tags,
    {
      Name        = "${var.environment}-${var.project}-db"
      Environment = var.environment
    }
  )
}

# Read replica for production
resource "aws_db_instance" "read_replica" {
  count = var.environment == "production" ? 1 : 0

  identifier             = "${var.environment}-${var.project}-db-replica"
  replicate_source_db    = module.db.db_instance_id
  instance_class         = var.db_instance_class
  publicly_accessible    = false
  skip_final_snapshot    = true
  vpc_security_group_ids = [aws_security_group.rds.id]

  performance_insights_enabled = true
  monitoring_interval          = 60
  monitoring_role_arn          = module.db.enhanced_monitoring_iam_role_arn

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-${var.project}-db-replica"
    }
  )
}
```

## ElastiCache (Redis)

```hcl
# elasticache.tf
resource "aws_elasticache_replication_group" "redis" {
  replication_group_id       = "${var.environment}-${var.project}-redis"
  replication_group_description = "Redis cluster for ${var.project}"

  engine               = "redis"
  engine_version       = "7.0"
  node_type            = var.redis_node_type
  number_cache_clusters = var.environment == "production" ? 3 : 1
  parameter_group_name = aws_elasticache_parameter_group.redis.name

  port                       = 6379
  subnet_group_name          = aws_elasticache_subnet_group.redis.name
  security_group_ids         = [aws_security_group.redis.id]

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token_enabled        = true
  auth_token                = random_password.redis_auth.result

  automatic_failover_enabled = var.environment == "production"
  multi_az_enabled          = var.environment == "production"

  maintenance_window       = "sun:05:00-sun:06:00"
  snapshot_window          = "03:00-04:00"
  snapshot_retention_limit = var.environment == "production" ? 7 : 1

  log_delivery_configuration {
    destination      = aws_cloudwatch_log_group.redis_slow_log.name
    destination_type = "cloudwatch-logs"
    log_format       = "json"
    log_type         = "slow-log"
  }

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-${var.project}-redis"
    }
  )
}

resource "aws_elasticache_parameter_group" "redis" {
  name   = "${var.environment}-${var.project}-redis-params"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }

  parameter {
    name  = "timeout"
    value = "300"
  }

  parameter {
    name  = "tcp-keepalive"
    value = "300"
  }
}
```

## S3 Configuration

```hcl
# s3.tf
module "s3_bucket" {
  source  = "terraform-aws-modules/s3-bucket/aws"
  version = "~> 3.0"

  bucket = "${var.environment}-${var.project}-data"

  # Prevent accidental deletion
  force_destroy = var.environment != "production"

  # Versioning
  versioning = {
    enabled = true
  }

  # Server-side encryption
  server_side_encryption_configuration = {
    rule = {
      apply_server_side_encryption_by_default = {
        sse_algorithm     = "aws:kms"
        kms_master_key_id = aws_kms_key.s3.arn
      }
      bucket_key_enabled = true
    }
  }

  # Block all public access
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true

  # Lifecycle rules
  lifecycle_rule = [
    {
      id      = "transition-to-ia"
      enabled = true

      transition = [
        {
          days          = 90
          storage_class = "STANDARD_IA"
        },
        {
          days          = 180
          storage_class = "GLACIER"
        }
      ]

      noncurrent_version_transition = [
        {
          days          = 30
          storage_class = "STANDARD_IA"
        }
      ]

      noncurrent_version_expiration = {
        days = 90
      }
    }
  ]

  # Access logging
  logging = {
    target_bucket = module.log_bucket.s3_bucket_id
    target_prefix = "s3-access-logs/"
  }

  tags = merge(
    var.common_tags,
    {
      Name = "${var.environment}-${var.project}-data"
    }
  )
}
```

## CloudFront Distribution

```hcl
# cloudfront.tf
resource "aws_cloudfront_distribution" "main" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "${var.environment} ${var.project} CDN"
  default_root_object = "index.html"
  price_class         = var.environment == "production" ? "PriceClass_All" : "PriceClass_100"

  aliases = var.domain_names

  origin {
    domain_name = module.s3_bucket.s3_bucket_bucket_regional_domain_name
    origin_id   = "S3-${module.s3_bucket.s3_bucket_id}"

    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.main.cloudfront_access_identity_path
    }
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "S3-${module.s3_bucket.s3_bucket_id}"

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 3600
    max_ttl                = 86400
    compress               = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate.main.arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  logging_config {
    include_cookies = false
    bucket          = module.log_bucket.s3_bucket_bucket_domain_name
    prefix          = "cloudfront-logs/"
  }

  tags = var.common_tags
}
```

## Monitoring and Alerting

### CloudWatch Alarms

```hcl
# cloudwatch_alarms.tf
resource "aws_cloudwatch_metric_alarm" "high_cpu" {
  alarm_name          = "${var.environment}-${var.project}-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = "300"
  statistic           = "Average"
  threshold           = "80"
  alarm_description   = "This metric monitors RDS CPU utilization"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DBInstanceIdentifier = module.db.db_instance_id
  }

  tags = var.common_tags
}

resource "aws_cloudwatch_metric_alarm" "high_memory" {
  alarm_name          = "${var.environment}-${var.project}-high-memory"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "FreeableMemory"
  namespace           = "AWS/RDS"
  period              = "300"
  statistic           = "Average"
  threshold           = "1000000000"  # 1GB in bytes
  alarm_description   = "This metric monitors RDS freeable memory"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DBInstanceIdentifier = module.db.db_instance_id
  }

  tags = var.common_tags
}
```

## Cost Optimization

### Resource Tagging Strategy

```hcl
# variables.tf
variable "common_tags" {
  description = "Common tags for all resources"
  type        = map(string)
  default = {
    Project     = "api-gateway"
    Environment = "production"
    ManagedBy   = "terraform"
    Team        = "platform"
    CostCenter  = "engineering-platform"
    Owner       = "platform-team@enterprise.com"
  }
}
```

### Budget Alerts

```hcl
# budgets.tf
resource "aws_budgets_budget" "monthly" {
  name              = "${var.environment}-monthly-budget"
  budget_type       = "COST"
  limit_amount      = var.monthly_budget_limit
  limit_unit        = "USD"
  time_period_start = "2024-01-01_00:00"
  time_unit         = "MONTHLY"

  cost_filter {
    name = "TagKeyValue"
    values = [
      "Environment$${var.environment}"
    ]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = var.budget_alert_emails
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = var.budget_alert_emails
  }
}
```

## Best Practices Checklist

Infrastructure:

- [ ] Multi-AZ deployment for HA
- [ ] Auto-scaling configured
- [ ] Encryption at rest and in transit
- [ ] VPC Flow Logs enabled
- [ ] CloudTrail enabled
- [ ] Config enabled
- [ ] GuardDuty enabled

Networking:

- [ ] Private subnets for applications
- [ ] Network ACLs configured
- [ ] Security groups follow least privilege
- [ ] VPN or Direct Connect for on-prem
- [ ] Route 53 for DNS
- [ ] WAF for public endpoints

Databases:

- [ ] Multi-AZ for production
- [ ] Automated backups enabled
- [ ] Encryption enabled
- [ ] Enhanced monitoring enabled
- [ ] Performance Insights enabled
- [ ] Read replicas where needed

Storage:

- [ ] S3 versioning enabled
- [ ] Lifecycle policies configured
- [ ] Block public access
- [ ] Server-side encryption
- [ ] Access logging enabled

Monitoring:

- [ ] CloudWatch metrics configured
- [ ] Alarms for critical metrics
- [ ] SNS topics for notifications
- [ ] Log aggregation configured
- [ ] X-Ray tracing enabled

Cost:

- [ ] Resource tagging complete
- [ ] Budget alerts configured
- [ ] Reserved instances for stable workloads
- [ ] Spot instances for flexible workloads
- [ ] Regular cost reviews scheduled

## Related Documentation

- [Azure Cloud Architecture](./azure-architecture)
- [GCP Cloud Architecture](./gcp-architecture)
- [Terraform Best Practices](./terraform-best-practices)
- [Kubernetes on EKS](/infrastructure/kubernetes/eks-setup.md)
