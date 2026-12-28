#!/usr/bin/env bash
# Cree l'environnement complet en une commande : AKS (Terraform) + configuration (Ansible).
# Prerequis : az login, terraform, kubectl, helm, ansible.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/infra/terraform"
ANSIBLE_DIR="$ROOT/infra/ansible"

if [ ! -f "$TF_DIR/terraform.tfvars" ]; then
  echo "Copiez infra/terraform/terraform.tfvars.example vers infra/terraform/terraform.tfvars et renseignez subscription_id."
  exit 1
fi

bash "$ROOT/infra/scripts/gen-secrets.sh"

echo "==> 1/3 Terraform : provisioning AKS"
cd "$TF_DIR"
terraform init -input=false
terraform apply -input=false -auto-approve

echo "==> 2/3 Kubeconfig"
RG="$(terraform output -raw resource_group_name)"
CLUSTER="$(terraform output -raw cluster_name)"
az aks get-credentials --resource-group "$RG" --name "$CLUSTER" --overwrite-existing --only-show-errors

echo "==> 3/3 Ansible : ingress, TLS, monitoring, logs et applications"
cd "$ANSIBLE_DIR"
ansible-playbook -i localhost, playbook.yml

echo "Termine. IP ingress : kubectl -n ingress-nginx get svc ingress-nginx-controller"
