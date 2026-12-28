module "aks" {
  source = "./modules/aks"

  project_name               = var.project_name
  environment                = var.environment
  location                   = var.location
  kubernetes_version         = var.kubernetes_version
  node_vm_size               = var.node_vm_size
  node_min_count             = var.node_min_count
  node_max_count             = var.node_max_count
  authorized_ip_ranges       = var.authorized_ip_ranges
  log_analytics_workspace_id = var.log_analytics_workspace_id
  tags                       = var.tags
}
