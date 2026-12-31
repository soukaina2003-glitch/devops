# Guide d'installation et de démonstration

Le projet utilise GitHub Actions, GHCR, SonarCloud, Let's Encrypt, Helm charts open source et les ressources Azure for Students existantes. Les ressources Azure consomment le crédit de l'abonnement.

## 1. Prérequis

| Outil | Version | Usage |
|-------|---------|-------|
| Git | 2.x | versionnement |
| Azure CLI (`az`) | 2.60+ | connexion Azure for Students |
| Terraform | 1.6+ | adoption des ressources Azure existantes |
| kubectl | 1.30+ | déploiement Kubernetes |
| Helm | 3.14+ | installation du monitoring |
| Ansible | 2.16+ | configuration idempotente |
| Docker | 24+ | test local (optionnel) |

Installation rapide (Ubuntu/WSL) :

```bash
sudo apt-get update && sudo apt-get install -y ansible kubectl
# Terraform : https://developer.hashicorp.com/terraform/install
# Helm : https://helm.sh/docs/intro/install/
# Azure CLI : https://learn.microsoft.com/cli/azure/install-azure-cli
```

## 2. Compte Azure for Students

1. Créer le compte sur https://azure.microsoft.com/free/students (e-mail étudiant EMSI).
2. Se connecter : `az login` puis `az account show --query id -o tsv`.
3. La VM existante `ecomflow-k3s` est de taille `Standard_B2as_v2`; surveiller les coûts Azure for Students.

## 3. Adopter l'infrastructure Azure existante

```bash
cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars
# Renseigner subscription_id et admin_ssh_public_key dans le fichier local.
# L'exemple de clé publique est disponible dans Azure Cloud Shell :
az vm show -g rg-ecomflow -n ecomflow-k3s \
  --query "osProfile.linuxConfiguration.ssh.publicKeys[].keyData" -o tsv

```

Avant `make up`, importer une seule fois les ressources avec les commandes de [infra/terraform/README.md](../infra/terraform/README.md). `make up` vérifie l'état importé et affiche un plan; il n'applique aucun changement.

```bash
make up
```

Ne pas exécuter `terraform destroy` ni tenter de recréer la VM pour une démonstration. `make down` est volontairement désactivé pour protéger les ressources existantes. Pour accéder au cluster K3s, utiliser le kubeconfig du serveur et l'IP publique Terraform; ne pas utiliser `az aks get-credentials`.

Le cluster a déjà Traefik, cert-manager et le monitoring. Après avoir configuré et testé `kubectl`, déployer seulement l'application :

```bash
bash infra/scripts/gen-secrets.sh
ansible-playbook -i localhost, infra/ansible/playbook.yml
```

Le playbook vérifie Traefik et applique les overlays staging et production; il ne réinstalle pas les composants du cluster.
Pour obtenir un certificat Let's Encrypt, remplacer les noms `*.ecommerce.local` par des noms de domaine que tu contrôles,
créer les enregistrements DNS vers l'IP publique, renseigner un e-mail réel dans `k8s/base/cluster-issuer.yaml`, puis appliquer cet émetteur une fois avec `kubectl apply -f k8s/base/cluster-issuer.yaml`.
Sans domaine réel, Let's Encrypt ne peut pas émettre de certificat pour `*.ecommerce.local`; mapper le nom d'hôte choisi vers l'IP publique dans le fichier hosts local et accepter l'avertissement de certificat du cluster de démonstration.

## 4. Pipeline CI/CD GitHub Actions

### 4.1 Activer le dépôt public et Actions

Pousser le dépôt sur GitHub (public = Actions et GHCR gratuits). Le workflow
`.github/workflows/ci-cd.yml` se déclenche à chaque `push` et `Pull Request` sur `main` et `develop`.

### 4.2 Secrets et variables GitHub (Settings > Secrets and variables > Actions)

| Nom | Type | Rôle |
|-----|------|------|
| `KUBE_CONFIG_STAGING` | secret | kubeconfig K3s encodé en base64, sans le commiter |
| `KUBE_CONFIG_PRODUCTION` | secret | kubeconfig du cluster de production (même cluster pour une démonstration) |
| `STAGING_DB_PASSWORD`, `STAGING_JWT_SECRET`, `STAGING_REDIS_PASSWORD` | secrets | secrets de l'application en recette |
| `PRODUCTION_DB_PASSWORD`, `PRODUCTION_JWT_SECRET`, `PRODUCTION_REDIS_PASSWORD` | secrets | secrets de l'application en production |
| `SONAR_TOKEN` | secret | token SonarCloud (optionnel : l'étape est ignorée sans token) |
| `NVD_API_KEY` | secret | clé NVD pour OWASP dependency-check (optionnel) |
| `SONAR_ORGANIZATION`, `SONAR_PROJECT_KEY` | variables | organisation et clé du projet SonarCloud |
| `STAGING_URL`, `PRODUCTION_URL` | variables | URL de smoke test (`https://staging.ecommerce.local`) |

Sans kubeconfig, le pipeline s'arrête après le scan des images (build, tests et scans restent exécutés).
Le runner GitHub doit pouvoir joindre l'API K3s configurée dans le kubeconfig. Ne pas exposer le port `6443` à `0.0.0.0/0`; utiliser une connexion réseau restreinte ou déployer manuellement depuis une machine autorisée.

### 4.3 Validation manuelle de la production

Settings > Environments > créer `production` puis cocher **Required reviewers** (le même étudiant).
Le déploiement production attend l'approbation dans l'onglet Actions.

### 4.4 Protection des branches

Settings > Branches > ajouter une règle sur `main` :
- Require a pull request before merging (1 approbation) ;
- Require status checks to pass : `Build, tests et qualite`, `Images Docker et scan` ;
- Require branches to be up to date ;
- Bloquer les force-push.

### 4.5 Rollback (< 5 minutes)

Onglet Actions > **Rollback Kubernetes** > Run workflow : choisir `staging` ou `production`.
Le workflow exécute `kubectl rollout undo` sur le backend et le frontend et attend la fin du déploiement.

En ligne de commande : `kubectl -n ecommerce-prod rollout undo deployment/ecommerce-backend`.

## 5. Monitoring et logs

Voir `monitoring/README.md` (accès Grafana/Prometheus/Alertmanager/Loki et procédure de test de 3 alertes).

## 6. Exécution locale (sans cloud)

```bash
cp .env.example .env
docker compose up -d --build
# Backend : http://localhost:8080  (métriques : /actuator/prometheus)
# Frontend : cd ecommerce-frontend && npm ci && npm run dev  (http://localhost:5173)
```

## 7. Dépannage

| Symptôme | Solution |
|----------|----------|
| Pods en `ImagePullBackOff` | Dépôt GHCR public + image poussée par la CI (`ghcr.io/<owner>/ecommerce-backend:<sha>`) |
| Pods backend en `CrashLoopBackOff` | Vérifier `kubectl -n ecommerce-staging describe pod` et les secrets `app-secrets` |
| Certificat TLS non émis | Vérifier le DNS vers l'IP de l'ingress et `kubectl get certificate -A` |
| Alertes non envoyées | Renseigner le receiver Slack/e-mail dans `monitoring/helm/kube-prometheus-stack-values.yaml` |
