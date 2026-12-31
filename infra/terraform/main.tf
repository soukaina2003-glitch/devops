data "azurerm_resource_group" "existing" {
  name = var.resource_group_name
}

data "azurerm_subnet" "existing" {
  name                 = var.subnet_name
  virtual_network_name = var.virtual_network_name
  resource_group_name  = data.azurerm_resource_group.existing.name
}

resource "azurerm_public_ip" "existing" {
  name                = var.public_ip_name
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name

  allocation_method       = "Static"
  ip_version              = "IPv4"
  sku                     = "Standard"
  sku_tier                = "Regional"
  idle_timeout_in_minutes = 4
  zones                   = [var.availability_zone]
  tags                    = var.tags
}

resource "azurerm_network_interface" "existing" {
  name                = var.network_interface_name
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name

  ip_configuration {
    name                          = var.network_interface_ip_configuration_name
    subnet_id                     = data.azurerm_subnet.existing.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.existing.id
    primary                       = true
  }

  tags = var.tags
}

resource "azurerm_linux_virtual_machine" "existing" {
  name                  = var.virtual_machine_name
  resource_group_name   = data.azurerm_resource_group.existing.name
  location              = data.azurerm_resource_group.existing.location
  size                  = var.vm_size
  zone                  = var.availability_zone
  admin_username        = var.admin_username
  network_interface_ids = [
    azurerm_network_interface.existing.id,
  ]

  admin_ssh_key {
    username   = var.admin_username
    public_key = var.admin_ssh_public_key
  }

  disable_password_authentication = true
  disk_controller_type            = "SCSI"
  patch_assessment_mode           = "ImageDefault"
  patch_mode                      = "ImageDefault"
  provision_vm_agent              = true
  priority                        = "Regular"
  security_type                   = "TrustedLaunch"
  secure_boot_enabled             = true
  vtpm_enabled                    = true

  os_disk {
    name                 = var.os_disk_name
    caching              = "ReadWrite"
    storage_account_type = var.os_disk_storage_account_type
  }

  source_image_reference {
    publisher = "canonical"
    offer     = "0001-com-ubuntu-minimal-jammy"
    sku       = "minimal-22_04-lts-gen2"
    version   = var.image_version
  }

  tags = var.tags
}
