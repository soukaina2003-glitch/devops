# Guide d'exécution

## 1. Local

```bash
cp .env.example .env
docker compose up -d --build
cd ecommerce-frontend && npm ci && npm run dev
```

Frontend local : `http://localhost:5173`.

## 2. Azure et Terraform

La VM K3s `ecomflow-k3s` existe déjà dans `rg-ecomflow`. Terraform l'adopte; il ne crée pas de nouveau cluster.

1. Se connecter à Azure avec `az login`.
2. Copier `infra/terraform/terraform.tfvars.example` vers `infra/terraform/terraform.tfvars`; renseigner `subscription_id` et la clé SSH publique déjà configurée sur la VM.
3. Suivre une seule fois les commandes d'import de [infra/terraform/README.md](infra/terraform/README.md).
4. Lancer `make up` pour vérifier l'état et afficher le plan. Ne pas appliquer un plan qui remplace ou recrée le VM, sa NIC ou son IP.

`make down` et `terraform destroy` ne doivent pas être utilisés : ils pourraient supprimer les ressources existantes.

## 3. Déployer sur K3s

Configurer `kubectl` avec le kubeconfig K3s récupéré de façon sécurisée depuis la VM. Garder ce fichier hors du dépôt et vérifier l'accès :

```bash
kubectl get nodes
kubectl get pods -A
```

Générer les secrets locaux ignorés par Git puis lancer le playbook Ansible :

```bash
bash infra/scripts/gen-secrets.sh
ansible-playbook -i localhost, infra/ansible/playbook.yml
```

Le playbook vérifie Traefik puis déploie uniquement les overlays staging et production. Il ne réinstalle pas le monitoring ni les contrôleurs d'ingress. Pour voir l'état :

```bash
kubectl get pods -A
kubectl -n kube-system get svc traefik
kubectl -n ecommerce-staging get ingress,deployments
kubectl -n ecommerce-prod get ingress,deployments
```

Pour obtenir un certificat Let's Encrypt, remplacer les noms `*.ecommerce.local` par des noms de domaine que tu contrôles, créer les enregistrements DNS vers l'IP publique, renseigner un e-mail réel dans `k8s/base/cluster-issuer.yaml`, puis appliquer cet émetteur une fois avec `kubectl apply -f k8s/base/cluster-issuer.yaml`. Sans domaine réel, Let's Encrypt ne peut pas émettre de certificat pour `*.ecommerce.local`.

Pour le déploiement via GitHub Actions, configurer `KUBE_CONFIG_STAGING`, `KUBE_CONFIG_PRODUCTION` et les secrets applicatifs `STAGING_*` / `PRODUCTION_*` dans **Settings > Secrets and variables > Actions**. Le runner doit avoir un accès réseau sécurisé à l'API K3s; ne pas ouvrir le port `6443` à tous.

## 4. GitHub

Le workflow `.github/workflows/ci-cd.yml` exécute les tests et publie les images sur GHCR. Sur `main`, il déploie staging puis production si les secrets et l'accès cluster sont configurés. La production attend l'approbation de l'environnement GitHub `production`.
