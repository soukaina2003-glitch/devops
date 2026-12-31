output "resource_group_name" {
  value = data.azurerm_resource_group.existing.name
}

output "virtual_machine_name" {
  value = azurerm_linux_virtual_machine.existing.name
}

output "private_ip_address" {
  value = azurerm_network_interface.existing.private_ip_address
}

output "public_ip_address" {
  value = azurerm_public_ip.existing.ip_address
}
