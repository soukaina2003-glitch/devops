terraform {
  required_version = ">= 1.6.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.16"
    }
  }

  # Etat distant verrouille dans Azure Storage (gratuit avec le compte Azure for Students).
  # Decommentez apres avoir execute infra/scripts/bootstrap-state.sh
  # backend "azurerm" {
  #   resource_group_name  = "rg-ecommerce-tfstate"
  #   storage_account_name = "stecommercetfstate"
  #   container_name       = "tfstate"
  #   key                  = "ecommerce.terraform.tfstate"
  #   use_azuread_auth     = true
  # }
}
