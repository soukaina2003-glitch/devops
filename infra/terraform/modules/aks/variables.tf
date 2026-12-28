variable "project_name" {
  type = string
}

variable "environment" {
  type = string
}

variable "location" {
  type = string
}

variable "kubernetes_version" {
  type = string
}

variable "node_vm_size" {
  type = string
}

variable "node_min_count" {
  type = number
}

variable "node_max_count" {
  type = number
}

variable "authorized_ip_ranges" {
  type = list(string)
}

variable "log_analytics_workspace_id" {
  type    = string
  default = ""
}

variable "tags" {
  type = map(string)
}
