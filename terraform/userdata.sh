#!/bin/bash
# ── K3s Bootstrap Script ─────────────────────────────────────────────────────
# This runs automatically when the EC2 instance launches (via user_data).
# It installs K3s, configures the cluster, and installs core components.

set -euo pipefail

LOG_FILE="/var/log/k3s-setup.log"
exec > >(tee -a "$LOG_FILE") 2>&1

echo "=========================================="
echo "K3s Setup — $(date)"
echo "=========================================="

# ── System Updates ───────────────────────────────────────────────────────────
apt-get update -y
apt-get upgrade -y
apt-get install -y curl wget git jq unzip

# ── Install K3s ──────────────────────────────────────────────────────────────
echo "Installing K3s ${k3s_version}..."
curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION="${k3s_version}" sh -s - \
  --write-kubeconfig-mode 644 \
  --tls-san "$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)" \
  --disable local-storage

# Wait for K3s to be ready
echo "Waiting for K3s to be ready..."
sleep 30
kubectl wait --for=condition=Ready nodes --all --timeout=120s

echo "K3s cluster is ready!"
kubectl get nodes -o wide

# ── Install Helm ─────────────────────────────────────────────────────────────
echo "Installing Helm..."
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# ── Install cert-manager ────────────────────────────────────────────────────
echo "Installing cert-manager..."
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.14.4/cert-manager.yaml
sleep 30
kubectl wait --for=condition=Available deployment --all -n cert-manager --timeout=120s

# ── Create namespaces ────────────────────────────────────────────────────────
kubectl create namespace dev --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace prod --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -

# ── Create Let's Encrypt ClusterIssuer ───────────────────────────────────────
cat <<'ISSUER' | kubectl apply -f -
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: devops-platform@example.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - http01:
          ingress:
            class: traefik
ISSUER

echo "=========================================="
echo "K3s setup complete — $(date)"
echo "=========================================="
echo "Run 'sudo kubectl get nodes' to verify"
echo "Run 'sudo cat /etc/rancher/k3s/k3s.yaml' to get kubeconfig"
