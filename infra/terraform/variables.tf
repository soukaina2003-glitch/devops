variable "subscription_id" {
  description = "ID de l'abonnement Azure for Students (az account show --query id -o tsv)"
  type        = string
  default     = ""
}

variable "project_name" {
  description = "Prefixe des ressources"
  type        = string
  default     = "ecommerce"
}

variable "environment" {
  description = "Environnement cible"
  type        = string
  default     = "staging"
}

variable "location" {
  description = "Region Azure (proche du Maroc : westeurope ou francecentral)"
  type        = string
  default     = "francecentral"
}

variable "kubernetes_version" {
  description = "Version Kubernetes AKS"
  type        = string
  default     = "1.30"
}

variable "node_vm_size" {
  description = "Taille des noeuds (Standard_B2s ou Standard_B2as_v2 pour limiter le cout)"
  type        = string
  default     = "Standard_B2s"
}

variable "node_min_count" {
  description = "Nombre minimal de noeuds"
  type        = number
  default     = 1
}

variable "node_max_count" {
  description = "Nombre maximal de noeuds (HPA)"
  type        = number
  default     = 2
}

variable "tags" {
  description = "Tags appliques aux ressources"
  type        = map(string)
  default = {
    project     = "ecommerce-devops"
    owner       = "student"
    managed_by  = "terraform"
  }
}
