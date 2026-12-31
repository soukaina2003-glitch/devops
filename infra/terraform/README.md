# Terraform: adopt the existing soukaina20262 VM

This configuration adopts the existing Azure resources in `GR-SOUKAINA`; it does not create an AKS/K3s cluster or deploy the EcomFlow application. It manages VM `soukaina20262`, NIC `soukaina20262190_z1`, and public IP `soukaina20262-ip`. The existing resource group and subnet are read as data sources, and the VM's OS disk remains managed through the VM resource. The VM is currently deallocated; importing it and planning do not start it.

## Configure

```bash
cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars
az account set --subscription "$(az account show --query id -o tsv)"
```

Set `subscription_id` in `terraform.tfvars` to the subscription containing `GR-SOUKAINA`. Set `admin_ssh_public_key` to the existing public key from:

```bash
az vm show -g GR-SOUKAINA -n soukaina20262 \
  --query "osProfile.linuxConfiguration.ssh.publicKeys[].keyData" -o tsv
```

Do not put a private key in Terraform variables. `terraform.tfvars` and Terraform state are ignored by Git; keep both local and protected.

## Import existing resources

Run these commands from the repository root in an authenticated Azure CLI session. Import only once; if an address is already in state, skip its import.

```bash
cd infra/terraform
terraform init

SUBSCRIPTION_ID="$(az account show --query id -o tsv)"
RG_ID="/subscriptions/${SUBSCRIPTION_ID}/resourceGroups/GR-SOUKAINA"

terraform import azurerm_public_ip.existing \
  "${RG_ID}/providers/Microsoft.Network/publicIPAddresses/soukaina20262-ip"
terraform import azurerm_network_interface.existing \
  "${RG_ID}/providers/Microsoft.Network/networkInterfaces/soukaina20262190_z1"
terraform import azurerm_linux_virtual_machine.existing \
  "${RG_ID}/providers/Microsoft.Compute/virtualMachines/soukaina20262"
```

Review the plan before applying anything:

```bash
terraform plan
```

The plan must not replace or create the existing VM, NIC, public IP, or OS disk. If Terraform proposes a replacement or an unexpected VM, network, security, or disk change, do not apply; inspect the drift and correct the configuration first. This VM is deallocated, and importing or planning does not start it.

`make up` checks that all three resources are imported and prints a plan; it does not apply changes. `make down` is intentionally disabled because destroying this adopted stack would delete the existing VM and networking resources.
