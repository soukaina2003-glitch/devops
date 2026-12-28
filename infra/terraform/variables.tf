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

variable "authorized_ip_ranges" {
  description = "Plages CIDR autorisees a acceder au serveur API Kubernetes (ex: [\"203.0.113.10/32\"]). Obligatoire pour eviter l'exposition publique de l'API AKS."
  type        = list(string)
  validation {
    condition     = length(var.authorized_ip_ranges) > 0 && !contains(var.authorized_ip_ranges, "0.0.0.0/0")
    error_message = "Renseignez au moins une plage CIDR specifique (0.0.0.0/0 interdit)."
  }
}

variable "log_analytics_workspace_id" {
  description = "ID optionnel d'un workspace Log Analytics pour activer Container Insights (oms_agent)"
  type        = string
  default     = ""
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
