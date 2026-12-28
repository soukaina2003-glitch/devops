#!/usr/bin/env bash
# Cree les secret.env manquants avec des valeurs aleatoires. N'ecrase jamais un fichier existant.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
umask 077
for env in dev staging production; do
  f="$ROOT/k8s/overlays/$env/secret.env"
  [ -f "$f" ] && continue
  printf 'DB_USERNAME=ecommerce\nDB_PASSWORD=%s\nJWT_SECRET=%s\nREDIS_PASSWORD=%s\n' \
    "$(openssl rand -hex 16)" "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" > "$f"
  echo "Cree : $f"
done
