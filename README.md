# DevOps GitOps Platform

## Overview
An end-to-end GitOps and MLOps platform deployed on a K3s Kubernetes cluster in AWS (Mumbai region). Demonstrates modern CI/CD, progressive delivery, and observability.

## Architecture
- **Infrastructure:** AWS EC2 (t3.medium Spot Instance), K3s, Terraform
- **Microservices:** Auth Service & Product Service (Node.js, Express, SQLite)
- **CI/CD:** GitHub Actions (Build, Test, Scan, Push to GHCR)
- **GitOps:** ArgoCD
- **Progressive Delivery:** Argo Rollouts (Canary deployments)
- **Observability:** Prometheus, Grafana, Traefik, Cert-Manager

## Setup Instructions

### 1. Provision Infrastructure
```bash
cd terraform
terraform init
terraform apply
```
Note the outputs for `public_ip` and `kubeconfig_command`.

### 2. Configure Domain & Kubeconfig
1. Point your DuckDNS domain to the `public_ip`.
2. Run the `kubeconfig_command` to fetch your cluster credentials.
3. Export it: `export KUBECONFIG=$(pwd)/kubeconfig.yaml`

### 3. Replace Placeholders
Find and replace the following in the repository:
- `GITHUB_USERNAME` -> Your GitHub username
- `DOMAIN` -> Your DuckDNS domain (e.g., `my-devops-project.duckdns.org`)

### 4. Install ArgoCD & Prometheus
```bash
# ArgoCD
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Prometheus Stack
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoring prometheus-community/kube-prometheus-stack -n monitoring --create-namespace -f monitoring/prometheus-values.yaml
```

### 5. Deploy GitOps Apps
```bash
kubectl apply -f gitops/argocd-apps/
```

## Local Development
```bash
docker-compose up --build
```
