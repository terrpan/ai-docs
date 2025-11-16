---
slug: kubernetes-debugging-tips
title: Kubernetes Debugging Tips Every Developer Should Know
description: Practical techniques for troubleshooting common Kubernetes issues
date: '2025-11-16'
authors:
  - name: Platform Team
    title: Engineering
tags:
  - kubernetes
  - debugging
  - devops
  - troubleshooting
---

# Kubernetes Debugging Tips Every Developer Should Know

Debugging in Kubernetes can feel overwhelming at first. With multiple layers of abstraction, finding the root cause of issues requires a systematic approach. Here are the techniques that have saved me countless hours.

## The Essential kubectl Commands

### Quick Pod Status Check

```bash
# Get pod status with more details
kubectl get pods -o wide

# Watch pods in real-time
kubectl get pods -w

# Get pod details including events
kubectl describe pod <pod-name>
```

### Log Investigation

```bash
# Get current logs
kubectl logs <pod-name>

# Follow logs in real-time
kubectl logs -f <pod-name>

# Get logs from previous crashed container
kubectl logs <pod-name> --previous

# Multi-container pods: specify container
kubectl logs <pod-name> -c <container-name>
```

## Common Issues and Solutions

### 1. ImagePullBackOff

**Symptoms**: Pod stuck in `ImagePullBackOff` state

**Diagnosis**:

```bash
kubectl describe pod <pod-name> | grep -A 5 Events
```

**Common Causes**:

- Typo in image name or tag
- Missing image registry credentials
- Image doesn't exist
- Network issues accessing registry

**Solution**:

```bash
# Verify image exists
docker pull <image-name>

# Check/create image pull secret
kubectl create secret docker-registry regcred \
  --docker-server=<registry> \
  --docker-username=<username> \
  --docker-password=<password>
```

### 2. CrashLoopBackOff

**Symptoms**: Pod repeatedly crashing and restarting

**Diagnosis**:

```bash
# Check previous logs
kubectl logs <pod-name> --previous

# Check resource limits
kubectl describe pod <pod-name> | grep -A 10 Limits
```

**Common Causes**:

- Application error on startup
- Missing configuration/secrets
- Insufficient resources
- Failed health checks

### 3. Pending Pods

**Symptoms**: Pod stuck in `Pending` state

**Diagnosis**:

```bash
kubectl describe pod <pod-name> | grep -A 10 Events
```

**Common Causes**:

- Insufficient cluster resources
- Node selector/affinity not matched
- PersistentVolumeClaim issues
- Resource quotas exceeded

## Advanced Debugging Techniques

### Execute Commands in Running Pods

```bash
# Get a shell
kubectl exec -it <pod-name> -- /bin/sh

# Run a specific command
kubectl exec <pod-name> -- env

# Multi-container pods
kubectl exec -it <pod-name> -c <container-name> -- /bin/sh
```

### Port Forwarding for Local Testing

```bash
# Forward pod port to localhost
kubectl port-forward <pod-name> 8080:80

# Forward service port
kubectl port-forward service/<service-name> 8080:80
```

### Debug with Ephemeral Containers

For distroless or minimal images without debugging tools:

```bash
kubectl debug <pod-name> -it --image=busybox --target=<container-name>
```

### Network Debugging

```bash
# Check service endpoints
kubectl get endpoints <service-name>

# Test DNS resolution
kubectl run -it --rm debug --image=busybox --restart=Never -- nslookup <service-name>

# Test connectivity
kubectl run -it --rm debug --image=nicolaka/netshoot --restart=Never -- curl <service-name>
```

## Resource Analysis

### Check Resource Usage

```bash
# Node resource usage
kubectl top nodes

# Pod resource usage
kubectl top pods

# Sort by CPU
kubectl top pods --sort-by=cpu

# Sort by memory
kubectl top pods --sort-by=memory
```

### Identify Resource-Constrained Pods

```bash
kubectl describe nodes | grep -A 5 "Allocated resources"
```

## Events and Monitoring

### Cluster-Wide Events

```bash
# All events, sorted by timestamp
kubectl get events --sort-by='.lastTimestamp'

# Events for specific namespace
kubectl get events -n <namespace> --sort-by='.lastTimestamp'

# Watch events in real-time
kubectl get events -w
```

## Configuration Debugging

### Validate YAML Before Applying

```bash
# Dry run to check for errors
kubectl apply -f deployment.yaml --dry-run=client

# Server-side validation
kubectl apply -f deployment.yaml --dry-run=server
```

### Compare Running vs Desired State

```bash
# Get current running configuration
kubectl get deployment <name> -o yaml

# Diff against file
kubectl diff -f deployment.yaml
```

## Pro Tips

1. **Use labels effectively**: Makes filtering much easier

   ```bash
   kubectl get pods -l app=myapp,env=prod
   ```

2. **Set up aliases**: Save time with common commands

   ```bash
   alias k=kubectl
   alias kgp='kubectl get pods'
   alias kgd='kubectl get deployments'
   ```

3. **Use kubectl plugins**: Extend functionality

   ```bash
   kubectl krew install tail
   kubectl tail <pod-name>
   ```

4. **Enable shell autocompletion**:
   ```bash
   source <(kubectl completion zsh)
   ```

## Debugging Checklist

When facing issues, follow this systematic approach:

1. ✅ Check pod status: `kubectl get pods`
2. ✅ Describe pod: `kubectl describe pod <name>`
3. ✅ Check logs: `kubectl logs <name>`
4. ✅ Check events: `kubectl get events`
5. ✅ Verify configuration: `kubectl get <resource> -o yaml`
6. ✅ Check resource usage: `kubectl top pods`
7. ✅ Test connectivity: Port forward or exec into pod
8. ✅ Review related resources: Services, ConfigMaps, Secrets

## Conclusion

Effective Kubernetes debugging is about having the right tools and following a systematic approach. Start with pod status, check logs and events, then drill down into specific issues. With practice, these commands become second nature.

## Related Resources

- [Kubernetes Overview](/infrastructure/kubernetes/overview)
- [Deployment Patterns](/infrastructure/kubernetes/deployment-patterns)
- [Cluster Standards](/infrastructure/kubernetes/cluster-standards)
