---
title: Enterprise Tech Radar
description: ""
sidebar_position: 1
category: Tech-radar
tags:
  - tech-radar
  - tools
  - frameworks
  - standards
---

# Enterprise Tech Radar

Our Tech Radar is a living document that provides guidance on technology choices across the enterprise. It's inspired by [ThoughtWorks Technology Radar](https://www.thoughtworks.com/radar) and categorizes technologies into four quadrants.

## How to Read This Radar

### Rings

- **ADOPT**: Technologies we have high confidence in and actively use in production. These are our strategic choices.
- **TRIAL**: Technologies worth pursuing in projects that can handle the risk. We're gaining experience with these.
- **ASSESS**: Technologies worth exploring to understand their potential impact. Experiment in non-critical projects.
- **HOLD**: Technologies to avoid for new projects. We may still maintain existing usage but don't expand.

### Quadrants

- **Languages & Frameworks**: Programming languages, web frameworks, application frameworks
- **Tools**: Development tools, deployment tools, testing tools
- **Platforms**: Infrastructure platforms, cloud services, container orchestration
- **Techniques**: Development practices, architecture patterns, methodologies

---

## Languages & Frameworks

### ADOPT

#### Java 17+ (Spring Boot 3.x)

**Why**: Mature ecosystem, excellent performance, strong community support
**Documentation**: [Java Development Guidelines](/engineering/languages-frameworks/java)

```
Version: Java 17 LTS (minimum), Java 21 LTS (recommended)
Use Cases: Microservices, backend APIs, data processing
Example: User Service, Payment Service
Decision Date: 2022-Q1
```

#### Node.js 18 LTS (Express, NestJS)

**Why**: Fast development, great for I/O-heavy workloads, JavaScript ecosystem
**Documentation**: [Node.js Development Guidelines](/engineering/languages-frameworks/nodejs)

```
Version: Node.js 18.x LTS (Active until April 2025)
Recommended: Node.js 18.x (current LTS)
Use Cases: API Gateway, real-time services, lightweight microservices
Example: API Gateway, Notification Service
Decision Date: 2021-Q3
```

#### TypeScript 5.x

**Why**: Type safety, better IDE support, reduced runtime errors
**Documentation**: [TypeScript Development Guidelines](/engineering/languages-frameworks/typescript)

```
Version: TypeScript 5.x
Recommended: Latest 5.x release
Use Cases: All new Node.js projects, frontend applications
Required for: Frontend, Node.js services
Decision Date: 2022-Q2
```

#### React 18

**Why**: Industry standard, large ecosystem, strong community
**Documentation**: [React Development Guidelines](/engineering/languages-frameworks/react)

```
Version: React 18.x
Recommended: Latest 18.x release
Use Cases: Customer-facing UIs, internal dashboards
Example: Customer Portal, Admin Dashboard
Decision Date: 2020-Q4
```

#### Python 3.11+

**Why**: Data science, scripting, automation, ML workloads
**Documentation**: [Python Development Guidelines](/engineering/languages-frameworks/python)

```
Version: Python 3.11+ (minimum), Python 3.12+ (recommended)
Minimum: Python 3.11
Use Cases: Data pipelines, ML services, automation scripts
Example: Analytics Service, ML Model Service
Decision Date: 2021-Q2
```

### TRIAL

#### Go 1.21

**Why**: Excellent performance, simple concurrency, small binary size

```
Use Cases: High-performance services, CLI tools, infrastructure tools
Pilot Projects: Metrics Aggregator, Internal CLI tools
Status: Evaluating for compute-intensive workloads
```

#### Rust

**Why**: Memory safety, performance, system programming

```
Use Cases: Performance-critical components, embedded systems
Pilot Projects: Custom Kubernetes operators
Status: Learning phase, not yet in production
```

#### .NET 8

**Why**: Cross-platform, high performance, modern features

```
Use Cases: Windows-heavy integrations, enterprise integrations
Pilot Projects: Payment Gateway integration
Status: Evaluating for enterprise integrations
```

### ASSESS

#### Kotlin

**Why**: Better Java, null safety, concise syntax

```
Evaluation: Consider for new JVM projects
Timeline: 2024-Q3 assessment complete
```

#### Deno

**Why**: Secure by default, TypeScript native, modern runtime

```
Evaluation: Alternative to Node.js for specific use cases
Timeline: 2024-Q4 assessment
```

### HOLD

#### Java 8

**Why**: EOL approaching, missing modern features

```
Migration Plan: All services to Java 17+ by 2024-Q4
Exceptions: Legacy systems with approved exemptions
```

#### Angular

**Why**: Consolidating on React for consistency

```
Status: No new Angular projects
Existing: Maintenance mode, migrate when feasible
```

#### PHP

**Why**: Not aligned with our stack, security concerns

```
Status: Legacy only, active decommissioning
Timeline: Complete migration by 2025-Q1
```

---

## Tools

### ADOPT

#### Docker

**Why**: Industry standard for containerization
**Documentation**: [Docker Image Guidelines](/infrastructure/docker/image-guidelines)

```
Version: Docker 24+, Docker Compose v2
Use Cases: All application deployments
Mandatory: Yes
Tools: Docker Desktop, docker-compose for local development
```

#### Terraform

**Why**: Infrastructure as Code standard, multi-cloud support
**Documentation**: [AWS Architecture (Terraform)](/infrastructure/cloud/aws-overview)

```
Use Cases: All infrastructure provisioning
Mandatory: Yes, for all AWS/cloud resources
Version: 1.5+
```

#### GitHub Actions

**Why**: Native GitHub integration, powerful workflow engine
**Documentation**: [CI/CD Pipeline Best Practices](/cicd/pipeline-best-practices)

```
Use Cases: CI/CD pipelines, automation
Migration: Complete by 2024-Q2
```

#### Helm 3

**Why**: Kubernetes package manager, standard in ecosystem
**Documentation**: [Helm Best Practices](/infrastructure/kubernetes/helm-best-practices)

```
Use Cases: Kubernetes application deployments
Mandatory: Yes, for all Kubernetes deployments
```

#### Prometheus + Grafana

**Why**: Industry standard for metrics and visualization
**Documentation**: [Observability Overview](/infrastructure/observability/overview)

```
Use Cases: All application monitoring
Mandatory: Yes, all services must expose metrics
```

### TRIAL

#### ArgoCD

**Why**: GitOps-based continuous delivery for Kubernetes
**Documentation**: [GitOps Workflows](/cicd/gitops/workflows)

```
Use Cases: Kubernetes deployments
Pilot: Production rollout in progress
Status: Primary deployment tool for Kubernetes
```

#### Playwright

**Why**: Modern e2e testing, cross-browser support

```
Use Cases: End-to-end testing for web applications
Pilot: Frontend team adoption
Status: Replacing older e2e frameworks
```

#### Pulumi

**Why**: Infrastructure as Code using programming languages

```
Evaluation: Alternative to Terraform
Pilot: Small infrastructure projects
Status: Assessing vs Terraform
```

### ASSESS

#### Backstage

**Why**: Developer portal, service catalog

```
Evaluation: Internal developer platform
Timeline: 2024-Q3 POC
```

#### Temporal

**Why**: Durable workflow execution

```
Evaluation: Long-running business processes
Timeline: 2024-Q4 assessment
```

### HOLD

#### Jenkins

**Why**: Moving to GitHub Actions for consistency

```
Migration: Complete by 2024-Q2
Status: No new Jenkins jobs
```

#### Ansible

**Why**: Focus on container-based deployments

```
Status: Legacy tool, use Terraform/Kubernetes
Exception: Bare metal management only
```

---

## Platforms

### ADOPT

#### AWS

**Why**: Primary cloud provider, mature services
**Documentation**: [AWS Architecture](/infrastructure/cloud/aws-overview)

```
Services: EKS, RDS, ElastiCache, S3, CloudFront, Lambda
Standard: Multi-account strategy with AWS Organizations
```

#### Kubernetes

**Why**: Container orchestration standard
**Documentation**: [Kubernetes Overview](/infrastructure/kubernetes/overview)

```
Distribution: AWS EKS
Version: 1.28+ (current standard)
Recommended: Latest EKS-supported version (1.28+)
Support: Last 3 minor versions
Mandatory: Yes, for all containerized workloads
```

#### PostgreSQL 15+

**Why**: Reliable, feature-rich, open-source RDBMS
**Documentation**: [PostgreSQL Guide](/infrastructure/databases/postgresql)

```
Version: PostgreSQL 15+ (minimum 15.4)
Recommended: Latest 15.x release
Deployment: AWS RDS
Use Cases: Primary database for most services
Alternatives: Only with architectural approval
```

#### Redis 7+

**Why**: Fast caching, pub/sub, session storage
**Documentation**: [Redis Guide](/infrastructure/databases/redis)

```
Version: Redis 7.0+ (minimum 7.0)
Recommended: Latest 7.x release
Deployment: AWS ElastiCache
Use Cases: Caching, session storage, rate limiting
```

### TRIAL

#### Istio Service Mesh

**Why**: Traffic management, security, observability

```
Pilot: Production services
Status: Evaluating complexity vs benefits
Alternative: AWS App Mesh consideration
```

#### AWS Lambda

**Why**: Serverless compute, event-driven architectures

```
Use Cases: Event processing, scheduled jobs, APIs
Pilot: Several production workloads
Status: Expanding usage
```

#### MongoDB

**Why**: Document database for specific use cases

```
Evaluation: Non-relational data models
Pilot: Analytics service
Approval: Required for new usage
```

### ASSESS

#### Kafka

**Why**: Event streaming platform

```
Evaluation: Replace current message queue
Alternative: AWS MSK vs self-managed
Timeline: 2024-Q4 decision
```

#### ClickHouse

**Why**: OLAP database for analytics

```
Evaluation: Analytics workloads
Timeline: 2024-Q3 assessment
```

### HOLD

#### MySQL

**Why**: Consolidating on PostgreSQL

```
Migration: Convert to PostgreSQL by 2025-Q2
Exception: Third-party integrations only
```

#### Self-Managed Kubernetes

**Why**: Operational overhead, moving to managed services

```
Status: Use EKS for all new clusters
Migration: Self-managed to EKS by 2024-Q4
```

---

## Techniques

### ADOPT

#### Microservices Architecture

**Why**: Scalability, independent deployment, team autonomy

```
Standard: Services communicate via REST/gRPC
Size: 2-pizza team ownership
Documentation: Required for all services
```

#### GitOps

**Why**: Version control for infrastructure, audit trail
**Documentation**: [GitOps Workflows](/cicd/gitops/workflows)

```
Tool: ArgoCD
Standard: All Kubernetes deployments via Git
```

#### Test-Driven Development (TDD)

**Why**: Better design, higher confidence, documentation
**Documentation**: [Testing Guidelines](/engineering/testing)

```
Requirement: Unit tests for all new code
Coverage: Minimum 80% for critical paths
```

#### Infrastructure as Code

**Why**: Reproducible, version controlled, collaborative
**Documentation**: [AWS Architecture](/infrastructure/cloud/aws-overview)

```
Tool: Terraform
Requirement: All infrastructure must be coded
Exception: Emergency fixes (must be reconciled)
```

#### Continuous Integration/Continuous Deployment

**Why**: Fast feedback, automated quality gates, rapid delivery
**Documentation**: [CI/CD Pipeline Best Practices](/cicd/pipeline-best-practices)

```
Standard: CI runs on every PR
Deployment: Automated to dev/staging, manual gate to prod
```

### TRIAL

#### Service Mesh

**Why**: Observability, security, traffic management

```
Tool: Istio
Pilot: Core services
Assessment: Production impact analysis
```

#### Chaos Engineering

**Why**: Resilience testing, failure preparation

```
Tool: Chaos Mesh
Pilot: Non-critical environments
Status: Developing practices
```

#### Feature Flags

**Why**: Progressive rollout, A/B testing, kill switches

```
Tool: LaunchDarkly
Pilot: Key services
Status: Expanding usage
```

### ASSESS

#### Event-Driven Architecture

**Why**: Loose coupling, scalability

```
Evaluation: Message-heavy systems
Timeline: Architecture review 2024-Q3
```

#### CQRS (Command Query Responsibility Segregation)

**Why**: Read/write optimization, scalability

```
Evaluation: High-read systems
Timeline: Pattern evaluation 2024-Q4
```

### HOLD

#### Monolithic Architecture

**Why**: Moving to microservices

```
Status: Break down existing monoliths
Timeline: Complete decomposition by 2025-Q2
```

#### Manual Deployments

**Why**: Error-prone, not auditable

```
Status: Automate all deployments
Timeline: Zero manual deploys by 2024-Q3
```

---

## Decision Process

### Proposing New Technologies

1. **Research**: Understand the technology thoroughly
2. **Document**: Create RFC (Request for Comments) document
3. **Prototype**: Build proof-of-concept
4. **Present**: Architecture review board presentation
5. **Pilot**: Limited production trial
6. **Decide**: Move to TRIAL, ASSESS, or reject

### RFC Template

```markdown
# RFC: [Technology Name]

## Motivation

Why do we need this technology?

## Proposal

What is being proposed?

## Alternatives Considered

What else did we evaluate?

## Risks

What could go wrong?

## Implementation Plan

How will we roll this out?

## Success Criteria

How do we measure success?
```

### Review Cycle

The Tech Radar is reviewed quarterly by the Architecture Review Board:

- **Q1 Review**: January
- **Q2 Review**: April
- **Q3 Review**: July
- **Q4 Review**: October

## Technology Adoption Metrics

We track:

- **Time to Adoption**: Months from ASSESS to ADOPT
- **Team Satisfaction**: Quarterly survey results
- **Production Incidents**: Related to technology choices
- **Development Velocity**: Sprint velocity trends
- **Cost Impact**: Infrastructure and licensing costs

## Questions?

- **Architecture Review Board**: arb@enterprise.com
- **Slack**: `#tech-radar`
- **Office Hours**: Every Thursday 2-3 PM

## Related Documentation

- [Architecture Decision Records](../architecture/adrs/)
- [Technology Standards](./technology-standards)
- [Tool Selection Guide](./tool-selection)
- [RFC Process](../processes/rfc-process)
