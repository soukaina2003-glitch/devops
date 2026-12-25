# Guide d'installation et de démonstration

Tout est gratuit : GitHub (Actions, GHCR, dépôt public), SonarCloud, Let's Encrypt, Helm charts open source, et Azure for Students (crédit de 100 USD, plan de contrôle AKS gratuit).

## 1. Prérequis

| Outil | Version | Usage |
|-------|---------|-------|
| Git | 2.x | versionnement |
| Azure CLI (`az`) | 2.60+ | connexion Azure for Students |
| Terraform | 1.6+ | provisionnement AKS |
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
3. Limiter les coûts : un seul cluster, 1 noeud `Standard_B2s`, `terraform destroy` après la démonstration.

## 3. Créer l'infrastructure complète en une commande

```bash
cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars
# Renseigner subscription_id dans infra/terraform/terraform.tfvars

# (Optionnel mais recommandé) état Terraform distant verrouillé
bash infra/scripts/bootstrap-state.sh
# Coller le bloc backend affiché dans infra/terraform/versions.tf (le décommenter)

# Créer AKS + ingress + TLS + monitoring + logs + applications (recette et production)
make up
# équivaut à : bash infra/scripts/up.sh

# Detruire puis recréer entièrement (critère IaC)
make down && make up
```

À la fin, récupérer l'IP publique de l'ingress :

```bash
kubectl -n ingress-nginx get svc ingress-nginx-controller
```

Pour un domaine réel (TLS Let's Encrypt), créer des enregistrements DNS `A` vers cette IP pour
`dev.ecommerce.local`, `staging.ecommerce.local`, `app.ecommerce.local` (ou adapter les hôtes dans
`k8s/overlays/*/kustomization.yaml`) et remplacer l'e-mail ACME dans `k8s/base/cluster-issuer.yaml`.
Pour un test local sans DNS, ajouter l'IP dans `/etc/hosts` et utiliser `curl -k`.

## 4. Pipeline CI/CD GitHub Actions

### 4.1 Activer le dépôt public et Actions

Pousser le dépôt sur GitHub (public = Actions et GHCR gratuits). Le workflow
`.github/workflows/ci-cd.yml` se déclenche à chaque `push` et `Pull Request` sur `main` et `develop`.

### 4.2 Secrets et variables GitHub (Settings > Secrets and variables > Actions)

| Nom | Type | Rôle |
|-----|------|------|
| `KUBE_CONFIG_STAGING` | secret | kubeconfig base64 du cluster : `az aks get-credentials ... && cat ~/.kube/config \| base64 -w0` |
| `KUBE_CONFIG_PRODUCTION` | secret | même cluster (ou second cluster) pour la production |
| `STAGING_DB_PASSWORD`, `STAGING_JWT_SECRET`, `STAGING_REDIS_PASSWORD` | secrets | secrets de l'application en recette |
| `PRODUCTION_DB_PASSWORD`, `PRODUCTION_JWT_SECRET`, `PRODUCTION_REDIS_PASSWORD` | secrets | secrets de l'application en production |
| `SONAR_TOKEN` | secret | token SonarCloud (optionnel : l'étape est ignorée sans token) |
| `NVD_API_KEY` | secret | clé NVD pour OWASP dependency-check (optionnel) |
| `SONAR_ORGANIZATION`, `SONAR_PROJECT_KEY` | variables | organisation et clé du projet SonarCloud |
| `STAGING_URL`, `PRODUCTION_URL` | variables | URL de smoke test (`https://staging.ecommerce.local`) |

Sans kubeconfig, le pipeline s'arrête après le scan des images (build, tests et scans restent exécutés).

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
