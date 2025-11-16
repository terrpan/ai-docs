---
title: Interactive Tech Radar
description: ""
sidebar_position: 2
category: Tech-radar
tags:
  - tech-radar
  - visualization
  - interactive
---

import TechRadarVisualization from '@site/src/components/TechRadarVisualization';
import TechRadar from '@site/src/components/TechRadar';

# Interactive Tech Radar

## Radar Visualization

Hover over any blip to see details. Click to view documentation.

<TechRadarVisualization />

---

## List View

<TechRadar />

## About This Visualization

This interactive Tech Radar provides a visual representation of our technology choices and strategic direction. It's based on the [Zalando Tech Radar](https://github.com/zalando/tech-radar) visualization.

### How to Interact

- **Click on any technology** to navigate to its detailed documentation
- **Hover over items** to see the technology name
- **Review the quadrants** to understand technology categories
- **Check the rings** to see our adoption recommendation

### Understanding the Radar

The radar is divided into **four quadrants**:

1. **Languages & Frameworks** (top-right): Programming languages and application frameworks
2. **Tools** (bottom-right): Development and deployment tools
3. **Platforms** (bottom-left): Infrastructure platforms and services
4. **Techniques** (top-left): Development practices and architectural patterns

Each technology is placed in one of **four rings**:

- **ADOPT** (innermost): Use these with confidence in production
- **TRIAL**: Worth pursuing in projects that can handle some risk
- **ASSESS**: Explore these to understand their potential
- **HOLD** (outermost): Avoid for new projects

### Movement Indicators

- **▲ Moving In**: Technology is moving toward the center (higher confidence)
- **▼ Moving Out**: Technology is moving away from the center (lower confidence)
- **● No Change**: Technology position is stable

## Related Documentation

For detailed information about each technology, see:

- [Tech Radar Overview](/engineering/architecture/tech-radar) - Complete technology descriptions
- [Kubernetes Documentation](/infrastructure/kubernetes/overview)
- [Docker Guidelines](/infrastructure/docker/image-guidelines)
- [CI/CD Best Practices](/cicd/pipeline-best-practices)
- [Engineering Guidelines](/engineering/languages-frameworks/java)
- [Cloud Architecture](/infrastructure/cloud/aws-overview)
- [Observability](/infrastructure/observability/overview)

## Updates

The Tech Radar is reviewed and updated quarterly by the Architecture Review Board. Last updated: **November 2025**

Submit technology proposals or feedback:

- **Email**: arb@enterprise.com
- **Slack**: `#tech-radar`
- **Office Hours**: Every Thursday 2-3 PM
