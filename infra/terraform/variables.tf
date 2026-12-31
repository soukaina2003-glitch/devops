variable "subscription_id" {
  description = "Azure subscription containing the target VM and networking resources."
  type        = string
}

variable "resource_group_name" {
  description = "Existing resource group to adopt."
  type        = string
  default     = "GR-SOUKAINA"
}

variable "virtual_network_name" {
  description = "Existing virtual network used by the VM."
  type        = string
  default     = "soukaina20262-vnet"
}

variable "subnet_name" {
  description = "Existing subnet used by the VM NIC."
  type        = string
  default     = "default"
}

variable "network_interface_name" {
  description = "Existing VM network interface."
  type        = string
  default     = "soukaina20262190_z1"
}

variable "public_ip_name" {
  description = "Existing static public IP attached to the NIC."
  type        = string
  default     = "soukaina20262-ip"
}

variable "virtual_machine_name" {
  description = "Existing Linux VM to adopt."
  type        = string
  default     = "soukaina20262"
}

variable "os_disk_name" {
  description = "Existing managed OS disk attached to the VM."
  type        = string
  default     = "soukaina20262_OsDisk_1_6b2faea762624072b37caea20bb19314"
}

variable "admin_username" {
  description = "Existing Linux administrator username."
  type        = string
  default     = "soukaina20262"
}

variable "admin_ssh_public_key" {
  description = "Existing SSH public key configured on the VM. Never use a private key here."
  type        = string
}

variable "vm_size" {
  description = "Existing Azure VM size."
  type        = string
  default     = "Standard_B2als_v2"
}

variable "availability_zone" {
  description = "Availability zone used by the existing VM and public IP."
  type        = string
  default     = "1"
}

variable "network_interface_ip_configuration_name" {
  description = "Name of the primary IP configuration on the existing NIC."
  type        = string
  default     = "ipconfig1"
}

variable "os_disk_storage_account_type" {
  description = "Existing OS disk storage type."
  type        = string
  default     = "Standard_LRS"
}

variable "image_version" {
  description = "Ubuntu image version selector originally used to create the VM."
  type        = string
  default     = "latest"
}

variable "tags" {
  description = "Tags configured on the VM, NIC, and public IP."
  type        = map(string)
  default     = {}
}
