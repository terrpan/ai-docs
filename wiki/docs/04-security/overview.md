---
title: Enterprise Security Guidelines
description: ''
sidebar_position: 1
category: Security
tags:
  - security
  - compliance
  - devsecops
  - best-practices
---

# Enterprise Security Guidelines

This document outlines mandatory security requirements and best practices for all applications and infrastructure at our organization.

## Security Framework

### Defense in Depth

Our security model implements multiple layers of protection:

```
┌─────────────────────────────────────────┐
│  Physical & Network Security            │ ← Firewalls, VPN, DDoS protection
├─────────────────────────────────────────┤
│  Identity & Access Management (IAM)     │ ← SSO, MFA, RBAC
├─────────────────────────────────────────┤
│  Application Security                   │ ← Code scanning, WAF, input validation
├─────────────────────────────────────────┤
│  Data Security                          │ ← Encryption at rest/transit
├─────────────────────────────────────────┤
│  Monitoring & Response                  │ ← SIEM, alerting, incident response
└─────────────────────────────────────────┘
```

### Security Responsibilities

| Team              | Responsibilities                                 |
| ----------------- | ------------------------------------------------ |
| Security Team     | Policy, compliance, audits, threat intelligence  |
| Platform Team     | Infrastructure security, patching, monitoring    |
| Development Teams | Secure coding, dependency management, secrets    |
| DevOps Team       | Pipeline security, artifact scanning, deployment |

## Secret Management

### HashiCorp Vault

All secrets MUST be stored in HashiCorp Vault:

```bash
# Store secret
vault kv put secret/prod/api-gateway \
  database_password="secure-password" \
  api_key="key-12345"

# Read secret
vault kv get secret/prod/api-gateway

# Dynamic database credentials
vault read database/creds/my-role
```

### External Secrets Operator

Integrate Vault with Kubernetes:

```yaml
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: vault-backend
  namespace: prod-platform-api-gateway
spec:
  provider:
    vault:
      server: "https://vault.enterprise.com"
      path: "secret"
      version: "v2"
      auth:
        kubernetes:
          mountPath: "kubernetes"
          role: "api-gateway"
          serviceAccountRef:
            name: api-gateway
---
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: api-gateway-secrets
  namespace: prod-platform-api-gateway
spec:
  refreshInterval: 15m
  secretStoreRef:
    name: vault-backend
    kind: SecretStore
  target:
    name: api-gateway-secrets
    creationPolicy: Owner
  data:
    - secretKey: database-password
      remoteRef:
        key: secret/data/prod/api-gateway
        property: database_password
    - secretKey: api-key
      remoteRef:
        key: secret/data/prod/api-gateway
        property: api_key
```

### Application Usage

```javascript
// Node.js - Load from environment
const dbPassword = process.env.DATABASE_PASSWORD;
const apiKey = process.env.API_KEY;

// NEVER do this
// const apiKey = "hardcoded-key-12345"; ❌
```

```python
# Python - Load from environment
import os

db_password = os.environ['DATABASE_PASSWORD']
api_key = os.environ['API_KEY']

# NEVER do this
# api_key = "hardcoded-key-12345"  ❌
```

```java
// Java - Load from environment
String dbPassword = System.getenv("DATABASE_PASSWORD");
String apiKey = System.getenv("API_KEY");

// NEVER do this
// String apiKey = "hardcoded-key-12345"; ❌
```

### Secret Rotation

Secrets MUST be rotated:

| Secret Type            | Rotation Frequency | Method                     |
| ---------------------- | ------------------ | -------------------------- |
| Database passwords     | 90 days            | Automated via Vault        |
| API keys               | 180 days           | Manual + notification      |
| TLS certificates       | 90 days            | Automated via cert-manager |
| Service account keys   | 90 days            | Automated via Vault        |
| Personal access tokens | 180 days           | Manual notification        |

## Authentication & Authorization

### SSO Integration

All applications MUST integrate with our SSO (Okta):

```javascript
// Express.js with Passport
const passport = require("passport");
const OktaStrategy = require("passport-okta-oauth20").Strategy;

passport.use(
  new OktaStrategy(
    {
      audience: "https://api.enterprise.com",
      clientID: process.env.OKTA_CLIENT_ID,
      clientSecret: process.env.OKTA_CLIENT_SECRET,
      callbackURL: "https://api.enterprise.com/auth/callback",
      scope: ["openid", "profile", "email"],
    },
    function (accessToken, refreshToken, profile, done) {
      // Verify user and store session
      User.findOrCreate({ oktaId: profile.id }, function (err, user) {
        return done(err, user);
      });
    }
  )
);
```

### RBAC Implementation

```yaml
# Kubernetes RBAC
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: developer
  namespace: prod-platform-api-gateway
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: developers
  namespace: prod-platform-api-gateway
subjects:
  - kind: Group
    name: platform-developers
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: developer
  apiGroup: rbac.authorization.k8s.io
```

### API Authorization

```javascript
// JWT validation middleware
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");

const client = jwksClient({
  jwksUri: "https://enterprise.okta.com/oauth2/v1/keys",
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, function (err, key) {
    const signingKey = key.publicKey || key.rsaPublicKey;
    callback(null, signingKey);
  });
}

function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  jwt.verify(
    token,
    getKey,
    {
      audience: "https://api.enterprise.com",
      issuer: "https://enterprise.okta.com/oauth2/default",
      algorithms: ["RS256"],
    },
    (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: "Invalid token" });
      }
      req.user = decoded;
      next();
    }
  );
}

// Require specific scope
function requireScope(scope) {
  return function (req, res, next) {
    if (!req.user.scp.includes(scope)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}

// Usage
app.get("/api/users", verifyToken, requireScope("users:read"), getUsersHandler);
app.post(
  "/api/users",
  verifyToken,
  requireScope("users:write"),
  createUserHandler
);
```

## Input Validation & Sanitization

### API Input Validation

```javascript
// Using Joi for validation
const Joi = require("joi");

const userSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(12)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/),
  firstName: Joi.string().min(1).max(50).required(),
  lastName: Joi.string().min(1).max(50).required(),
  age: Joi.number().integer().min(18).max(120),
});

app.post("/api/users", async (req, res) => {
  try {
    const value = await userSchema.validateAsync(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    // Process validated input
    const user = await createUser(value);
    res.json(user);
  } catch (err) {
    res.status(400).json({
      error: "Validation failed",
      details: err.details,
    });
  }
});
```

### SQL Injection Prevention

```javascript
// ❌ NEVER do this - vulnerable to SQL injection
const query = `SELECT * FROM users WHERE email = '${email}'`;

// ✅ Use parameterized queries
const query = "SELECT * FROM users WHERE email = $1";
const result = await db.query(query, [email]);
```

```python
# ❌ NEVER do this
cursor.execute(f"SELECT * FROM users WHERE email = '{email}'")

# ✅ Use parameterized queries
cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
```

```java
// ❌ NEVER do this
String query = "SELECT * FROM users WHERE email = '" + email + "'";

// ✅ Use PreparedStatement
String query = "SELECT * FROM users WHERE email = ?";
PreparedStatement stmt = connection.prepareStatement(query);
stmt.setString(1, email);
ResultSet rs = stmt.executeQuery();
```

### XSS Prevention

```javascript
// Content Security Policy
app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://cdn.enterprise.com; " +
      "style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https:; " +
      "font-src 'self'; " +
      "connect-src 'self' https://api.enterprise.com; " +
      "frame-ancestors 'none';"
  );
  next();
});

// Sanitize user input before rendering
const DOMPurify = require("isomorphic-dompurify");
const clean = DOMPurify.sanitize(userInput);
```

## Encryption

### Data at Rest

```yaml
# Enable encryption for PersistentVolumes
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: encrypted-ssd
provisioner: kubernetes.io/aws-ebs
parameters:
  type: gp3
  encrypted: "true"
  kmsKeyId: "arn:aws:kms:us-east-1:123456789012:key/12345678-1234-1234-1234-123456789012"
```

```javascript
// Application-level encryption
const crypto = require("crypto");

function encrypt(text, key) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    iv
  );

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
  };
}

function decrypt(encrypted, key, iv, authTag) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}
```

### Data in Transit

All communication MUST use TLS 1.2 or higher:

```yaml
# Ingress with TLS
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-gateway
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
    nginx.ingress.kubernetes.io/ssl-protocols: "TLSv1.2 TLSv1.3"
    nginx.ingress.kubernetes.io/ssl-ciphers: "ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - api.enterprise.com
      secretName: api-tls-cert
  rules:
    - host: api.enterprise.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: api-gateway
                port:
                  number: 80
```

### mTLS with Service Mesh

```yaml
# Istio PeerAuthentication
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default
  namespace: prod-platform-api-gateway
spec:
  mtls:
    mode: STRICT
---
# DestinationRule for mTLS
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: api-gateway
spec:
  host: api-gateway.prod-platform-api-gateway.svc.cluster.local
  trafficPolicy:
    tls:
      mode: ISTIO_MUTUAL
```

## Dependency Management

### Vulnerability Scanning

```yaml
# GitHub Actions - Dependabot
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "daily"
    open-pull-requests-limit: 10
    reviewers:
      - "platform-team"
    labels:
      - "dependencies"
      - "security"

  - package-ecosystem: "docker"
    directory: "/"
    schedule:
      interval: "weekly"
```

### Approved Packages

```json
// package.json - Use only approved versions
{
  "dependencies": {
    "express": "^4.18.2",
    "helmet": "^7.0.0",
    "cors": "^2.8.5"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  },
  "overrides": {
    "minimist": ">=1.2.6"
  }
}
```

### License Compliance

```bash
# Check licenses with license-checker
npx license-checker --summary

# Fail build on non-approved licenses
npx license-checker --failOn "GPL;AGPL;LGPL"
```

## Network Security

### Network Policies

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-gateway-network-policy
  namespace: prod-platform-api-gateway
spec:
  podSelector:
    matchLabels:
      app: api-gateway
  policyTypes:
    - Ingress
    - Egress

  ingress:
    # Allow from ingress controller
    - from:
        - namespaceSelector:
            matchLabels:
              name: ingress-nginx
      ports:
        - protocol: TCP
          port: 8080

    # Allow from specific services
    - from:
        - namespaceSelector:
            matchLabels:
              environment: production
          podSelector:
            matchLabels:
              app: frontend
      ports:
        - protocol: TCP
          port: 8080

  egress:
    # Allow to database
    - to:
        - podSelector:
            matchLabels:
              app: postgresql
      ports:
        - protocol: TCP
          port: 5432

    # Allow to external APIs (specific IPs)
    - to:
        - ipBlock:
            cidr: 203.0.113.0/24
      ports:
        - protocol: TCP
          port: 443

    # Allow DNS
    - to:
        - namespaceSelector:
            matchLabels:
              name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
```

### Web Application Firewall

```yaml
# ModSecurity with OWASP Core Rule Set
apiVersion: v1
kind: ConfigMap
metadata:
  name: modsecurity-config
data:
  modsecurity.conf: |
    SecRuleEngine On
    SecRequestBodyAccess On
    SecResponseBodyAccess Off
    SecAuditEngine RelevantOnly
    SecAuditLog /var/log/modsec_audit.log

    # OWASP CRS
    Include /etc/modsecurity/crs/crs-setup.conf
    Include /etc/modsecurity/crs/rules/*.conf

    # Custom rules
    SecRule REQUEST_HEADERS:User-Agent "scanner|bot" \
      "id:100001,phase:1,deny,status:403,msg:'Blocked scanner'"
```

## Compliance

### OWASP Top 10 Checklist

- [x] A01: Broken Access Control

  - Implement proper RBAC
  - Validate all access requests
  - Use principle of least privilege

- [x] A02: Cryptographic Failures

  - Use TLS 1.2+
  - Encrypt sensitive data at rest
  - Use strong encryption algorithms

- [x] A03: Injection

  - Use parameterized queries
  - Validate and sanitize all inputs
  - Use ORMs with caution

- [x] A04: Insecure Design

  - Threat modeling
  - Security requirements
  - Secure architecture review

- [x] A05: Security Misconfiguration

  - Harden all systems
  - Remove default accounts
  - Minimize attack surface

- [x] A06: Vulnerable Components

  - Keep dependencies updated
  - Scan for vulnerabilities
  - Use approved versions

- [x] A07: Authentication Failures

  - Implement MFA
  - Use SSO
  - Secure session management

- [x] A08: Software and Data Integrity

  - Verify signatures
  - Use trusted sources
  - Implement CI/CD security

- [x] A09: Logging Failures

  - Log security events
  - Monitor logs
  - Protect log integrity

- [x] A10: SSRF
  - Validate URLs
  - Use allowlists
  - Isolate network access

### SOC 2 Requirements

```yaml
# Audit logging for all API requests
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: RequestResponse
    namespaces: ["prod-*"]
    verbs: ["create", "update", "patch", "delete"]
    resources:
      - group: ""
        resources: ["secrets", "configmaps"]
      - group: "apps"
        resources: ["deployments", "statefulsets"]

  - level: Metadata
    namespaces: ["prod-*"]
    verbs: ["get", "list", "watch"]
```

### PCI-DSS

For applications handling payment card data:

```yaml
# Dedicated namespace with strict controls
apiVersion: v1
kind: Namespace
metadata:
  name: prod-payment-processing
  labels:
    compliance: pci-dss
    pod-security: restricted
---
# Strict network isolation
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: prod-payment-processing
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
---
# Dedicated nodes
apiVersion: v1
kind: Node
metadata:
  name: pci-node-1
  labels:
    workload: pci-dss
    encrypted: "true"
```

## Security Monitoring

### SIEM Integration

```javascript
// Security event logging
const winston = require("winston");
const { SplunkStreamEvent } = require("winston-splunk-httplogger");

const logger = winston.createLogger({
  transports: [
    new SplunkStreamEvent({
      url: "https://splunk.enterprise.com:8088",
      token: process.env.SPLUNK_HEC_TOKEN,
      source: "api-gateway",
      sourcetype: "security-events",
    }),
  ],
});

// Log security events
function logSecurityEvent(event, user, ip, details) {
  logger.info({
    event_type: "security",
    event_name: event,
    user_id: user.id,
    user_email: user.email,
    ip_address: ip,
    timestamp: new Date().toISOString(),
    details,
  });
}

// Usage
app.post("/api/login", async (req, res) => {
  const result = await authenticateUser(req.body);

  if (result.success) {
    logSecurityEvent("LOGIN_SUCCESS", result.user, req.ip, {
      method: "password",
    });
  } else {
    logSecurityEvent("LOGIN_FAILURE", { id: req.body.email }, req.ip, {
      reason: result.error,
    });
  }
});
```

### Alert Rules

```yaml
# Prometheus alerting rules
groups:
  - name: security
    interval: 30s
    rules:
      - alert: HighLoginFailureRate
        expr: |
          sum(rate(login_failures_total[5m])) > 10
        for: 5m
        labels:
          severity: warning
          team: security
        annotations:
          summary: "High login failure rate detected"
          description: "{{ $value }} login failures per second"

      - alert: UnauthorizedAccessAttempt
        expr: |
          sum(rate(http_requests_total{status="403"}[5m])) > 50
        for: 2m
        labels:
          severity: critical
          team: security
        annotations:
          summary: "High rate of 403 responses"
          description: "Possible unauthorized access attempts"

      - alert: SuspiciousOutboundTraffic
        expr: |
          sum(rate(egress_bytes_total[5m])) > 1e9
        for: 5m
        labels:
          severity: warning
          team: security
        annotations:
          summary: "Unusual outbound traffic detected"
          description: "{{ $value }} bytes per second egress"
```

## Incident Response

### Security Incident Playbook

1. **Detection**: Automated alerts or manual report
2. **Triage**: Assess severity and impact
3. **Containment**: Isolate affected systems
4. **Investigation**: Root cause analysis
5. **Remediation**: Fix vulnerability
6. **Recovery**: Restore services
7. **Post-Mortem**: Document lessons learned

### Emergency Contacts

| Role             | Contact                    | Availability   |
| ---------------- | -------------------------- | -------------- |
| Security On-Call | PagerDuty: security-oncall | 24/7           |
| CISO             | ciso@enterprise.com        | Business hours |
| Platform On-Call | PagerDuty: platform-oncall | 24/7           |
| Legal            | legal@enterprise.com       | Business hours |

## Security Training

All engineers MUST complete:

- [ ] Secure Coding Fundamentals (Annual)
- [ ] OWASP Top 10 Training (Annual)
- [ ] Cloud Security Best Practices (Annual)
- [ ] Incident Response Training (Bi-annual)
- [ ] Social Engineering Awareness (Quarterly)

## Related Documentation

- [Container Security](./container-security)
- [Secret Management](./secret-management)
- [Compliance Requirements](./compliance)
- [DevSecOps Practices](./devsecops)
