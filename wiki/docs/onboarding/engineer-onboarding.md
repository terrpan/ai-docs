---
title: Engineering Onboarding Guide
description: ''
sidebar_position: 1
category: Onboarding
tags:
  - onboarding
  - getting-started
  - new-hire
---

# Engineering Onboarding Guide

Welcome to the engineering team! This guide will help you get up and running with our systems, tools, and processes.

## Week 1: Orientation and Setup

### Day 1: Accounts and Access

#### Complete These Tasks

- [ ] Receive company laptop and complete IT setup
- [ ] Create GitHub account and request org access
- [ ] Set up Okta SSO for all applications
- [ ] Join Slack workspace and key channels
- [ ] Get added to team email lists
- [ ] Schedule 1:1 with manager and mentor
- [ ] Complete HR onboarding paperwork

#### Key Slack Channels

| Channel            | Purpose                                |
| ------------------ | -------------------------------------- |
| `#engineering-all` | Company-wide engineering announcements |
| `#platform-team`   | Platform team discussions              |
| `#platform-oncall` | On-call alerts and incidents           |
| `#deployments`     | Deployment notifications               |
| `#platform-help`   | Ask questions, get help                |
| `#tech-radar`      | Technology discussions                 |

#### Access Requests

Submit tickets for:

- **GitHub**: Request access to `enterprise` org
- **AWS**: Request developer account access
- **Kubernetes**: Request cluster access for dev environment
- **VPN**: Request VPN credentials
- **JIRA**: Request project access
- **PagerDuty**: Request read access (write after training)

### Day 2-3: Development Environment

#### Install Required Tools

```bash
# Homebrew (macOS)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Development tools
brew install git
brew install docker
brew install kubectl
brew install helm
brew install terraform
brew install awscli
brew install jq
brew install httpie

# Language runtimes
brew install node@18
brew install python@3.11
brew install openjdk@17

# IDE (choose one or more)
brew install --cask visual-studio-code
brew install --cask intellij-idea-ce

# Optional but recommended
brew install gh              # GitHub CLI
brew install k9s             # Kubernetes TUI
brew install kubectx         # Kubernetes context switcher
brew install stern           # Multi-pod log tailing
brew install dive            # Docker image analysis
```

#### Configure Git

```bash
# Set your identity
git config --global user.name "Your Name"
git config --global user.email "your.email@enterprise.com"

# Use SSH for GitHub
ssh-keygen -t ed25519 -C "your.email@enterprise.com"
cat ~/.ssh/id_ed25519.pub  # Add to GitHub

# Set default branch name
git config --global init.defaultBranch main

# Enable commit signing (recommended)
git config --global commit.gpgsign true
git config --global user.signingkey <YOUR_GPG_KEY>

# Helpful aliases
git config --global alias.co checkout
git config --global alias.br branch
git config --global alias.ci commit
git config --global alias.st status
git config --global alias.lg "log --graph --pretty=format:'%Cred%h%Creset -%C(yellow)%d%Creset %s %Cgreen(%cr) %C(bold blue)<%an>%Creset' --abbrev-commit"
```

#### Configure AWS CLI

```bash
# Configure AWS credentials
aws configure --profile dev
# AWS Access Key ID: <provided-by-platform-team>
# AWS Secret Access Key: <provided-by-platform-team>
# Default region: us-east-1
# Default output format: json

# Set default profile
export AWS_PROFILE=dev

# Verify access
aws sts get-caller-identity
```

#### Configure Kubernetes Access

```bash
# Get kubeconfig from platform team
mkdir -p ~/.kube

# Add dev cluster context
aws eks update-kubeconfig --name dev-platform-eks --region us-east-1

# Verify access
kubectl get nodes
kubectl get pods -A

# Install useful plugins
kubectl krew install ctx
kubectl krew install ns
kubectl krew install tail
```

#### Clone Repositories

```bash
# Create workspace directory
mkdir -p ~/workspace/enterprise
cd ~/workspace/enterprise

# Clone key repositories
gh repo clone enterprise/platform-infrastructure
gh repo clone enterprise/api-gateway
gh repo clone enterprise/shared-libraries
gh repo clone enterprise/documentation
```

### Day 4-5: First Project

#### Choose a Starter Task

Your manager will assign a "good first issue" to help you:

- Learn the codebase
- Understand the development workflow
- Practice our git workflow
- Submit your first PR

#### Development Workflow

```bash
# 1. Create a feature branch
git checkout -b feature/your-feature-name

# 2. Make your changes
# ... edit files ...

# 3. Commit with conventional commits
git add .
git commit -m "feat: add new feature description"

# 4. Push to remote
git push origin feature/your-feature-name

# 5. Create pull request on GitHub
gh pr create --title "feat: add new feature" --body "Description of changes"

# 6. Address review feedback
# ... make changes ...
git add .
git commit -m "refactor: address PR feedback"
git push

# 7. After approval, merge via GitHub UI
```

## Week 2: Deep Dive into Systems

### Architecture Overview

#### System Components

```
┌─────────────────────────────────────────────────────────┐
│                     Users / Clients                      │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                    CloudFront CDN                        │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              AWS Application Load Balancer              │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼             ▼
   ┌────────┐  ┌────────┐   ┌────────┐
   │  API   │  │  Web   │   │ Mobile │
   │Gateway │  │  App   │   │  API   │
   └───┬────┘  └───┬────┘   └───┬────┘
       │           │            │
       └───────────┼────────────┘
                   ▼
         ┌──────────────────┐
         │  Service Mesh    │
         │    (Istio)       │
         └────────┬─────────┘
                  │
    ┌─────────────┼─────────────┐
    ▼             ▼             ▼
┌────────┐  ┌────────┐    ┌────────┐
│  User  │  │Payment │    │ Order  │
│Service │  │Service │    │Service │
└───┬────┘  └───┬────┘    └───┬────┘
    │           │             │
    └───────────┼─────────────┘
                ▼
    ┌────────────────────────┐
    │   PostgreSQL (RDS)     │
    │   Redis (ElastiCache)  │
    └────────────────────────┘
```

### Key Services Overview

| Service              | Purpose                         | Tech Stack         | Repository             |
| -------------------- | ------------------------------- | ------------------ | ---------------------- |
| API Gateway          | Public API, auth, rate limiting | Node.js, Express   | `api-gateway`          |
| User Service         | User management, authentication | Java, Spring Boot  | `user-service`         |
| Payment Service      | Payment processing              | .NET, ASP.NET Core | `payment-service`      |
| Order Service        | Order management                | Python, FastAPI    | `order-service`        |
| Notification Service | Email, SMS, push notifications  | Node.js            | `notification-service` |

### Running Services Locally

```bash
# Using Docker Compose
cd ~/workspace/enterprise/api-gateway

# Start dependencies (PostgreSQL, Redis)
docker-compose up -d postgres redis

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit configuration
vim .env

# Run database migrations
npm run db:migrate

# Start development server
npm run dev

# In another terminal, run tests
npm test

# View logs
docker-compose logs -f
```

### Understanding Our Data Models

Read through:

- Database schema documentation
- API documentation (OpenAPI/Swagger)
- Domain model diagrams
- Entity relationship diagrams

Access at: `https://docs.enterprise.com/architecture/data-models`

## Week 3: Operations and Deployment

### CI/CD Pipeline

Our CI/CD pipeline runs on GitHub Actions:

```yaml
# .github/workflows/ci.yml
Stages:
1. Lint & Format Check
2. Unit Tests
3. Integration Tests
4. Security Scanning
5. Build Docker Image
6. Deploy to Dev (automatic)
7. Deploy to Staging (automatic for main branch)
8. Deploy to Production (manual approval)
```

### Monitoring Your Service

```bash
# View service logs
kubectl logs -f deployment/api-gateway -n dev-platform-api-gateway

# Port-forward to access locally
kubectl port-forward svc/api-gateway 8080:80 -n dev-platform-api-gateway

# View metrics in Grafana
open https://grafana.enterprise.com/d/api-gateway

# View traces in Jaeger
open https://jaeger.enterprise.com

# Check service health
curl http://localhost:8080/health
```

### Debugging Production Issues

1. **Check Grafana dashboards** for anomalies
2. **Search logs in Loki/Kibana** for errors
3. **View traces in Jaeger** to understand request flow
4. **Check alerts in AlertManager** for active issues
5. **Review recent deployments** in ArgoCD

### On-Call Training

Complete these before joining on-call rotation:

- [ ] Shadow on-call engineer for 1 week
- [ ] Complete incident response training
- [ ] Review runbooks for key services
- [ ] Practice using PagerDuty
- [ ] Complete chaos engineering exercise
- [ ] Participate in game day scenario

## Week 4: Team Integration

### Team Rituals

| Meeting              | Frequency | Duration | Purpose                    |
| -------------------- | --------- | -------- | -------------------------- |
| Daily Standup        | Daily     | 15 min   | Sync on progress, blockers |
| Sprint Planning      | Bi-weekly | 2 hours  | Plan next sprint           |
| Sprint Review        | Bi-weekly | 1 hour   | Demo completed work        |
| Sprint Retrospective | Bi-weekly | 1 hour   | Reflect and improve        |
| Tech Talk            | Weekly    | 30 min   | Share knowledge            |
| Architecture Review  | Monthly   | 2 hours  | Review designs             |

### Engineering Standards

Review these key documents:

- [Coding Standards](../engineering/coding-standards)
- [API Design Guidelines](../engineering/api-design)
- [Security Best Practices](../security/overview)
- [Testing Strategy](../engineering/testing-strategy)
- [Documentation Standards](../engineering/documentation)

### Making Your First Significant Contribution

By end of week 4, you should:

- [ ] Complete at least 3 pull requests
- [ ] Review code from other team members
- [ ] Present at a team meeting
- [ ] Write or update documentation
- [ ] Pair program with a senior engineer

## Resources

### Internal Documentation

- [Architecture Documentation](https://docs.enterprise.com/architecture)
- [API Documentation](https://api.enterprise.com/docs)
- [Runbooks](https://runbooks.enterprise.com)
- [Tech Radar](https://radar.enterprise.com)
- [Engineering Wiki](https://wiki.enterprise.com)

### Learning Resources

#### Kubernetes

- [Kubernetes Basics](https://kubernetes.io/docs/tutorials/kubernetes-basics/)
- [Kubernetes The Hard Way](https://github.com/kelseyhightower/kubernetes-the-hard-way)

#### Cloud (AWS)

- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
- [AWS Solutions Architect](https://aws.amazon.com/certification/certified-solutions-architect-associate/)

#### Observability

- [Observability Engineering](https://www.oreilly.com/library/view/observability-engineering/9781492076438/)
- [Prometheus Documentation](https://prometheus.io/docs/)

#### Security

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [DevSecOps](https://www.devsecops.org/)

### Support Channels

When you need help:

1. **Slack**: `#platform-help` for quick questions
2. **Documentation**: Check our wiki first
3. **Mentor**: Schedule time with your assigned mentor
4. **Manager**: For career and process questions
5. **Office Hours**: Platform team holds office hours Tuesday/Thursday 2-3 PM

## 30-60-90 Day Goals

### 30 Days

- [ ] Complete environment setup
- [ ] Ship first feature
- [ ] Understand system architecture
- [ ] Know the team and their roles

### 60 Days

- [ ] Independently complete medium-complexity features
- [ ] Review others' code effectively
- [ ] Contribute to documentation
- [ ] Participate in on-call rotation (shadowing)

### 90 Days

- [ ] Design and implement significant features
- [ ] Mentor newer team members
- [ ] Contribute to architecture decisions
- [ ] Join on-call rotation independently
- [ ] Present at tech talk or write blog post

## Feedback and Questions

Your onboarding experience helps us improve! Please:

- Submit feedback via the onboarding survey (sent weekly)
- Update this doc with any missing information
- Ask questions in `#platform-help` - there are no stupid questions!
- Schedule regular check-ins with your manager

## Welcome Aboard!

We're excited to have you on the team. Remember:

- **Ask questions** - Everyone was new once
- **Share knowledge** - Help others as you learn
- **Experiment** - We have sandbox environments for a reason
- **Give feedback** - Help us improve our processes
- **Have fun** - We build amazing things together!

## Related Documentation

- [Development Workflow](./development-workflow)
- [Code Review Guidelines](./code-review)
- [Architecture Decision Records](../architecture/adrs/)
- [Platform Services](./platform-services)
