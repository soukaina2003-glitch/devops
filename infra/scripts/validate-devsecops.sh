#!/usr/bin/env bash
# Local DevSecOps validation suite (no cloud credentials required).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

echo "==> 1/5 YAML & Dashboard JSON syntax"
python3 - <<'PY'
import glob, json, yaml
files = (
    glob.glob(".github/**/*.yml", recursive=True)
    + glob.glob("k8s/**/*.yaml", recursive=True)
    + glob.glob("monitoring/**/*.yaml", recursive=True)
    + glob.glob("infra/**/*.yml", recursive=True)
    + ["docker-compose.yml", "docker-compose.staging.yml", "ecommerce-frontend/docker-compose.staging.yml"]
)
for f in sorted(files):
    with open(f, encoding="utf-8") as fh:
        list(yaml.safe_load_all(fh))
with open("monitoring/manifests/grafana-dashboard.yaml", encoding="utf-8") as fh:
    dash = yaml.safe_load(fh)
json.loads(dash["data"]["ecommerce-overview.json"])
print(f"OK: {len(files)} YAML files + Grafana dashboard JSON")
PY

echo "==> 2/5 Kustomize overlays"
if command -v kubectl >/dev/null 2>&1; then
  TMP_K8S="$(mktemp -d)"
  trap 'rm -rf "$TMP_K8S"' EXIT
  cp -r k8s "$TMP_K8S/k8s"
  kubectl kustomize "$TMP_K8S/k8s/base" > /dev/null
  for env in dev staging production; do
    cp "$TMP_K8S/k8s/base/secret.env.example" "$TMP_K8S/k8s/overlays/$env/secret.env"
    kubectl kustomize "$TMP_K8S/k8s/overlays/$env" > /dev/null
  done
  echo "OK: base, dev, staging, production"
else
  echo "SKIP: kubectl not installed"
fi

echo "==> 3/5 Gitleaks (git + working tree)"
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks detect --source . --redact --config .gitleaks.toml
  gitleaks dir . --redact --config .gitleaks.toml
else
  echo "SKIP: gitleaks not installed"
fi

echo "==> 4/5 Trivy (misconfig + secret)"
if command -v trivy >/dev/null 2>&1; then
  trivy fs --scanners misconfig,secret --severity HIGH,CRITICAL --exit-code 1 --skip-dirs ecommerce-frontend/node_modules .
else
  echo "SKIP: trivy not installed"
fi

echo "==> 5/5 Frontend lint, tests, build"
if command -v npm >/dev/null 2>&1; then
  (cd ecommerce-frontend && npm run lint && npm test && npm run build)
else
  echo "SKIP: npm not installed"
fi

echo "DevSecOps local validation completed."
