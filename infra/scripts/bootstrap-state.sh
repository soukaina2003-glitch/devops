#!/usr/bin/env bash
# Cree le stockage Azure pour l'etat Terraform distant (verrouille).
# Gratuit avec Azure for Students (Stockage LRS, quelques Mo).
set -euo pipefail

LOCATION="${LOCATION:-francecentral}"
RG="${TFSTATE_RG:-rg-ecommerce-tfstate}"
SA="${TFSTATE_SA:-stecommercetfstate$RANDOM}"
CONTAINER="${TFSTATE_CONTAINER:-tfstate}"

az group create --name "$RG" --location "$LOCATION" --only-show-errors >/dev/null
az storage account create \
  --name "$SA" --resource-group "$RG" --location "$LOCATION" \
  --sku Standard_LRS --kind StorageV2 \
  --allow-blob-public-access false --min-tls-version TLS1_2 --only-show-errors >/dev/null
az storage container create --name "$CONTAINER" --account-name "$SA" --auth-mode login --only-show-errors >/dev/null

cat <<EOF
Stockage d'etat cree.
Ajoutez ce bloc dans infra/terraform/versions.tf (backend "azurerm") puis decommentez-le :

  backend "azurerm" {
    resource_group_name  = "$RG"
    storage_account_name = "$SA"
    container_name       = "$CONTAINER"
    key                  = "ecommerce.terraform.tfstate"
    use_azuread_auth     = true
  }

Puis : cd infra/terraform && terraform init -migrate-state
EOF
