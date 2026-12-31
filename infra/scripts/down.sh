#!/usr/bin/env bash
set -euo pipefail

echo "Refusing to destroy the adopted EcomFlow Azure VM and its network resources." >&2
echo "Review infra/terraform/README.md before making any destructive infrastructure change." >&2
exit 1
