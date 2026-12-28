#!/usr/bin/env bash
# Usage : bash infra/scripts/set-domain.sh <IP_INGRESS> <VOTRE_EMAIL>
# Remplace les domaines .local par des noms <env>.<IP>.sslip.io et renseigne l'e-mail Let's Encrypt.
set -euo pipefail
IP="${1:?IP de l ingress manquante}"
EMAIL="${2:?e-mail manquant}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
for env in dev staging production; do
  name="$env"; [ "$env" = production ] && name=app
  sed -i -E "s/value: (dev|staging|app)\.[A-Za-z0-9.-]+/value: $name.$IP.sslip.io/" "$ROOT/k8s/overlays/$env/kustomization.yaml"
done
sed -i -E "s/email: .*/email: $EMAIL/" "$ROOT/k8s/base/cluster-issuer.yaml"
for env in staging production; do kubectl apply -k "$ROOT/k8s/overlays/$env"; done
echo "https://staging.$IP.sslip.io  et  https://app.$IP.sslip.io"
