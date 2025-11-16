export interface RadarEntry {
  quadrant: number;
  ring: number;
  label: string;
  active: boolean;
  moved: number;
  link?: string;
}

export const techRadarData: RadarEntry[] = [
  // Languages & Frameworks (Quadrant 0)
  // ADOPT (Ring 0)
  { quadrant: 0, ring: 0, label: "Java 17+", active: true, moved: 0, link: "/engineering/java-guidelines" },
  { quadrant: 0, ring: 0, label: "Spring Boot 3.x", active: true, moved: 0, link: "/engineering/java-guidelines" },
  { quadrant: 0, ring: 0, label: "Node.js 18 LTS", active: true, moved: 0, link: "/tech-radar/overview#nodejs-18-lts-express-nestjs" },
  { quadrant: 0, ring: 0, label: "TypeScript 5.x", active: true, moved: 0, link: "/tech-radar/overview#typescript-5x" },
  { quadrant: 0, ring: 0, label: "React 18", active: true, moved: 0, link: "/tech-radar/overview#react-18" },
  { quadrant: 0, ring: 0, label: "Python 3.11+", active: true, moved: 0, link: "/tech-radar/overview#python-311" },

  // TRIAL (Ring 1)
  { quadrant: 0, ring: 1, label: "Go 1.21", active: true, moved: 1, link: "/tech-radar/overview#go-121" },
  { quadrant: 0, ring: 1, label: "Rust", active: true, moved: 0, link: "/tech-radar/overview#rust" },
  { quadrant: 0, ring: 1, label: ".NET 8", active: true, moved: 0, link: "/tech-radar/overview#net-8" },

  // ASSESS (Ring 2)
  { quadrant: 0, ring: 2, label: "Kotlin", active: true, moved: 0, link: "/tech-radar/overview#kotlin" },
  { quadrant: 0, ring: 2, label: "Deno", active: true, moved: 0, link: "/tech-radar/overview#deno" },

  // HOLD (Ring 3)
  { quadrant: 0, ring: 3, label: "Java 8", active: false, moved: -1, link: "/tech-radar/overview#java-8" },
  { quadrant: 0, ring: 3, label: "Angular", active: false, moved: -1, link: "/tech-radar/overview#angular" },
  { quadrant: 0, ring: 3, label: "PHP", active: false, moved: -1, link: "/tech-radar/overview#php" },

  // Tools (Quadrant 1)
  // ADOPT (Ring 0)
  { quadrant: 1, ring: 0, label: "Docker", active: true, moved: 0, link: "/docker/image-guidelines" },
  { quadrant: 1, ring: 0, label: "Terraform", active: true, moved: 0, link: "/cloud/aws-architecture" },
  { quadrant: 1, ring: 0, label: "GitHub Actions", active: true, moved: 1, link: "/cicd/pipeline-best-practices" },
  { quadrant: 1, ring: 0, label: "Helm 3", active: true, moved: 0, link: "/kubernetes/helm-best-practices" },
  { quadrant: 1, ring: 0, label: "Prometheus", active: true, moved: 0, link: "/observability/overview" },
  { quadrant: 1, ring: 0, label: "Grafana", active: true, moved: 0, link: "/observability/overview" },

  // TRIAL (Ring 1)
  { quadrant: 1, ring: 1, label: "ArgoCD", active: true, moved: 1, link: "/cicd/gitops-workflows" },
  { quadrant: 1, ring: 1, label: "Playwright", active: true, moved: 1, link: "/tech-radar/overview#playwright" },
  { quadrant: 1, ring: 1, label: "Pulumi", active: true, moved: 0, link: "/tech-radar/overview#pulumi" },

  // ASSESS (Ring 2)
  { quadrant: 1, ring: 2, label: "Backstage", active: true, moved: 0, link: "/tech-radar/overview#backstage" },
  { quadrant: 1, ring: 2, label: "Temporal", active: true, moved: 0, link: "/tech-radar/overview#temporal" },

  // HOLD (Ring 3)
  { quadrant: 1, ring: 3, label: "Jenkins", active: false, moved: -1, link: "/tech-radar/overview#jenkins" },
  { quadrant: 1, ring: 3, label: "Ansible", active: false, moved: -1, link: "/tech-radar/overview#ansible" },

  // Platforms (Quadrant 2)
  // ADOPT (Ring 0)
  { quadrant: 2, ring: 0, label: "AWS", active: true, moved: 0, link: "/cloud/aws-architecture" },
  { quadrant: 2, ring: 0, label: "Kubernetes", active: true, moved: 0, link: "/kubernetes/overview" },
  { quadrant: 2, ring: 0, label: "PostgreSQL 15+", active: true, moved: 0, link: "/tech-radar/overview#postgresql-15" },
  { quadrant: 2, ring: 0, label: "Redis 7+", active: true, moved: 0, link: "/tech-radar/overview#redis-7" },

  // TRIAL (Ring 1)
  { quadrant: 2, ring: 1, label: "Istio Service Mesh", active: true, moved: 0, link: "/tech-radar/overview#istio-service-mesh" },
  { quadrant: 2, ring: 1, label: "AWS Lambda", active: true, moved: 1, link: "/tech-radar/overview#aws-lambda" },
  { quadrant: 2, ring: 1, label: "MongoDB", active: true, moved: 0, link: "/tech-radar/overview#mongodb" },

  // ASSESS (Ring 2)
  { quadrant: 2, ring: 2, label: "Kafka", active: true, moved: 0, link: "/tech-radar/overview#kafka" },
  { quadrant: 2, ring: 2, label: "ClickHouse", active: true, moved: 0, link: "/tech-radar/overview#clickhouse" },

  // HOLD (Ring 3)
  { quadrant: 2, ring: 3, label: "MySQL", active: false, moved: -1, link: "/tech-radar/overview#mysql" },
  { quadrant: 2, ring: 3, label: "Self-Managed K8s", active: false, moved: -1, link: "/tech-radar/overview#self-managed-kubernetes" },

  // Techniques (Quadrant 3)
  // ADOPT (Ring 0)
  { quadrant: 3, ring: 0, label: "Microservices", active: true, moved: 0, link: "/tech-radar/overview#microservices-architecture" },
  { quadrant: 3, ring: 0, label: "GitOps", active: true, moved: 1, link: "/cicd/gitops-workflows" },
  { quadrant: 3, ring: 0, label: "TDD", active: true, moved: 0, link: "/tech-radar/overview#test-driven-development-tdd" },
  { quadrant: 3, ring: 0, label: "Infrastructure as Code", active: true, moved: 0, link: "/cloud/aws-architecture" },
  { quadrant: 3, ring: 0, label: "CI/CD", active: true, moved: 0, link: "/cicd/pipeline-best-practices" },

  // TRIAL (Ring 1)
  { quadrant: 3, ring: 1, label: "Service Mesh", active: true, moved: 0, link: "/tech-radar/overview#service-mesh" },
  { quadrant: 3, ring: 1, label: "Chaos Engineering", active: true, moved: 0, link: "/tech-radar/overview#chaos-engineering" },
  { quadrant: 3, ring: 1, label: "Feature Flags", active: true, moved: 1, link: "/tech-radar/overview#feature-flags" },

  // ASSESS (Ring 2)
  { quadrant: 3, ring: 2, label: "Event-Driven Architecture", active: true, moved: 0, link: "/tech-radar/overview#event-driven-architecture" },
  { quadrant: 3, ring: 2, label: "CQRS", active: true, moved: 0, link: "/tech-radar/overview#cqrs-command-query-responsibility-segregation" },

  // HOLD (Ring 3)
  { quadrant: 3, ring: 3, label: "Monolithic Architecture", active: false, moved: -1, link: "/tech-radar/overview#monolithic-architecture" },
  { quadrant: 3, ring: 3, label: "Manual Deployments", active: false, moved: -1, link: "/tech-radar/overview#manual-deployments" },
];

export const quadrants = [
  { name: "Languages & Frameworks" },
  { name: "Tools" },
  { name: "Platforms" },
  { name: "Techniques" }
];

export const rings = [
  { name: "ADOPT", color: "#5ba300" },
  { name: "TRIAL", color: "#009eb0" },
  { name: "ASSESS", color: "#c7ba00" },
  { name: "HOLD", color: "#e09b96" }
];
