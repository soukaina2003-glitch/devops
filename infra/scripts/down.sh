#!/usr/bin/env bash
# Detruit toute l'infrastructure Azure (un environnement recree par up.sh).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT/infra/terraform"
terraform init -input=false
terraform destroy -input=false -auto-approve
