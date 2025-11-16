---
title: Infrastructure
sidebar_position: 3
---

# Infrastructure

Cloud platforms, container orchestration, databases, and observability.

## Cloud Platforms

- [AWS Overview](./cloud/aws-overview.md) - AWS architecture and services

## Kubernetes

- [Overview](./kubernetes/overview.md) - Kubernetes fundamentals
- [Cluster Standards](./kubernetes/cluster-standards.md) - EKS cluster configuration
- [Deployment Patterns](./kubernetes/deployment-patterns.md) - Best practices
- [Helm Best Practices](./kubernetes/helm-best-practices.md) - Chart standards

## Docker

- [Image Guidelines](./docker/image-guidelines.md) - Dockerfile standards
- [Optimization](./docker/optimization.md) - Multi-stage builds, size reduction

## Databases

- [PostgreSQL](./databases/postgresql.md) - PostgreSQL 15+ on RDS
- [Redis](./databases/redis.md) - Redis 7+ on ElastiCache

## Observability

- [Overview](./observability/overview.md) - Monitoring, logging, tracing

## Technology Stack

### Cloud (AWS)

- **EKS**: Kubernetes 1.28+
- **RDS**: PostgreSQL 15+, MySQL 8+
- **ElastiCache**: Redis 7+
- **S3**: Object storage
- **CloudWatch**: Monitoring and logging

### Container Platform

- **Docker**: 24+ (multi-stage builds, alpine images)
- **Kubernetes**: 1.28+ (EKS managed)
- **Helm**: 3.x (package management)
- **ArgoCD**: GitOps continuous delivery

### Infrastructure as Code

- **Terraform**: 1.5+ (AWS provisioning)
- **Helm**: Chart templating
- **Kustomize**: K8s configuration management
