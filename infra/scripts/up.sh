#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/infra/terraform"
TFVARS="$TF_DIR/terraform.tfvars"

if [ ! -f "$TFVARS" ]; then
  echo "Copy infra/terraform/terraform.tfvars.example to infra/terraform/terraform.tfvars and set subscription_id and admin_ssh_public_key." >&2
  exit 1
fi

cd "$TF_DIR"
terraform init -input=false

for address in \
  azurerm_public_ip.existing \
  azurerm_network_interface.existing \
  azurerm_linux_virtual_machine.existing
do
  if ! terraform state list | grep -Fqx "$address"; then
    echo "Missing imported Terraform resource: $address" >&2
    echo "Follow infra/terraform/README.md to import the existing Azure resources before planning." >&2
    exit 1
  fi
done

terraform plan -input=false
