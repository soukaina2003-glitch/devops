# Guide de test du projet et des pipelines

Ce guide couvre 4 niveaux : tests locaux, pipeline CI seul, pipeline complet avec Azure, et tests de sécurité/rollback.

---

## 1. Tests locaux (sans Azure, gratuit)

### 1.1 Prérequis locaux

| Outil | Commande de vérification |
|-------|--------------------------|
| Java 17 | `java -version` |
| Maven 3.9 | `mvn -v` (ou utiliser l'image Docker ci-dessous) |
| Node.js 20+ | `node -v` |
| Docker | `docker --version` |

> Le script `mvnw` du dépôt n'a pas de wrapper Maven complet : utiliser `mvn` installé, ou Docker.

### 1.2 Tests unitaires backend + couverture

```bash
# Avec Maven installé
mvn -B clean verify
# Rapport de couverture : target/site/jacoco/index.html

# Sans Maven (Docker)
docker run --rm -v "$PWD":/app -w /app maven:3.9-eclipse-temurin-17 mvn -B clean verify
```

Résultat attendu : `BUILD SUCCESS`, 5 classes de tests passées (`ProductServiceTest`, `OrderServiceTest`, `InventoryServiceTest`, `CategoryServiceTest`, `AnalyticsServiceTest`).

### 1.3 Tests et build frontend

```bash
cd ecommerce-frontend
npm ci
npm test          # Vitest : doit afficher tous les tests verts
npm run build     # build de production dans dist/
```

### 1.4 Lancer l'application complète

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
```

Vérifications :

```bash
curl http://localhost:8080/actuator/health          # {"status":"UP"}
curl http://localhost:8080/actuator/prometheus       # métriques Prometheus (texte)
curl http://localhost:8080/api/v1/products           # catalogue JSON
```

Frontend :

```bash
cd ecommerce-frontend
npm run dev
# Ouvrir http://localhost:5173
```

Test API automatisé (PowerShell) :

```powershell
powershell -ExecutionPolicy Bypass -File test-api.ps1
```

### 1.5 Tester les manifestes Kubernetes localement (sans cluster)

```bash
cp k8s/secret.env.example k8s/overlays/staging/secret.env
kubectl kustomize k8s/overlays/staging | less     # doit produire ~27 objets valides
rm k8s/overlays/staging/secret.env
```

---

## 2. Tester le pipeline CI (sans Azure)

### 2.1 Pousser le dépôt sur GitHub

Le dépôt doit être **public** (Actions et GHCR gratuits).

```bash
git push origin main
git push origin develop     # si la branche existe
```

### 2.2 Lancer le pipeline

Le workflow `.github/workflows/ci-cd.yml` démarre automatiquement à chaque `push` ou `pull_request` sur `main` / `develop`.
Ouvrir GitHub > onglet **Actions** > **CI/CD - E-Commerce DevOps** > dernier run.

| Job | Ce qui doit passer | Sans secrets Azure |
|-----|--------------------|--------------------|
| `quality` | Gitleaks, `mvn verify`, JaCoCo, `npm test`, `npm run build`, Trivy fs | Oui |
| `docker` | Build des 2 images, scan Trivy, push GHCR (seulement sur `main`/`develop`) | Oui |
| `deploy-staging` | Déploiement K3s via kubeconfig GitHub | Ignoré proprement si le secret n'est pas configuré |
| `deploy-production` | Déploiement K3s après validation | Ignoré proprement si le secret n'est pas configuré |

Résultat attendu sans configuration Azure : les jobs `quality` et `docker` sont verts, les jobs de déploiement affichent « Secrets de deploiement ... non configures : etape ignoree ».

Vérifier dans GitHub > **Packages** que `ecommerce-backend` et `ecommerce-frontend` sont publiés avec les tags `<sha12>` et `latest`.

### 2.3 Tester sur une Pull Request

```bash
git checkout -b feature/test-pipeline
# modifier un fichier (ex. README.md)
git commit -am "test: verification pipeline PR"
git push -u origin feature/test-pipeline
```

Ouvrir une Pull Request vers `main` : le pipeline tourne, les images sont construites et scannées mais **non poussées**.

### 2.4 Tester l'échec sécurité (Gitleaks)

Sur une branche de test, ajouter un faux secret (exemple factice) :

```bash
git checkout -b test-gitleaks
echo 'AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE' >> test.txt
git add test.txt && git commit -m "test: secret factice"
git push -u origin test-gitleaks
```

Résultat attendu : le job `quality` échoue à l'étape Gitleaks. Supprimer la branche ensuite.

### 2.5 SonarCloud (optionnel, gratuit)

- Créer un compte sur https://sonarcloud.io avec GitHub, ajouter le projet (clé et organisation).
- GitHub > Settings > Secrets and variables > Actions : ajouter le secret `SONAR_TOKEN`, et les variables `SONAR_ORGANIZATION`, `SONAR_PROJECT_KEY`.
- Relancer le workflow : l'étape SonarCloud s'exécute (sinon elle est ignorée).

### 2.6 Tester le pipeline en local avec `act` (optionnel)

```bash
# Installer act : https://github.com/nektos/act
act -j quality -P ubuntu-latest=catthehacker/ubuntu:act-latest
```

---

## 3. Tester le pipeline complet avec Azure for Students

### 3.1 Adopter le cluster K3s existant

```bash
az login
cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars
# renseigner subscription_id et admin_ssh_public_key
# importer une seule fois les ressources avec infra/terraform/README.md
make up
```

`make up` affiche un plan Terraform sans l'appliquer. Vérifier que le plan ne remplace aucune ressource existante.

Vérifier le cluster K3s avec son kubeconfig :

```bash
kubectl get nodes
kubectl get pods -A
```

### 3.2 Renseigner les secrets GitHub

Récupérer le kubeconfig depuis la VM K3s via SSH; il contient des identifiants d'administration. Le garder hors du dépôt, avec des permissions privées, et ne jamais le coller dans un ticket ou une conversation. Adapter son endpoint `server:` pour qu'il soit joignable par le runner GitHub, sans exposer l'API Kubernetes publiquement.

```bash
ssh ubuntu@<IP_PUBLIQUE_VM> 'sudo cat /etc/rancher/k3s/k3s.yaml' > kubeconfig
chmod 600 kubeconfig
base64 -w0 kubeconfig > kubeconfig.b64
```

GitHub > Settings > Secrets and variables > Actions :

| Secret | Valeur |
|--------|--------|
| `KUBE_CONFIG_STAGING` | contenu de `kubeconfig.b64` |
| `KUBE_CONFIG_PRODUCTION` | même contenu (même cluster) |
| `STAGING_DB_PASSWORD`, `STAGING_JWT_SECRET`, `STAGING_REDIS_PASSWORD` | valeurs fortes (`openssl rand -hex 24`) |
| `PRODUCTION_DB_PASSWORD`, `PRODUCTION_JWT_SECRET`, `PRODUCTION_REDIS_PASSWORD` | valeurs fortes différentes |

Créer aussi les environnements **staging** et **production** (Settings > Environments), et cocher **Required reviewers** sur `production`. Variables optionnelles : `STAGING_URL`, `PRODUCTION_URL`.

### 3.3 Déclencher un déploiement

Push sur `main` (ou Actions > workflow > **Run workflow**).
Attendre `deploy-staging` puis approuver `deploy-production`.

Vérifier :

```bash
kubectl -n ecommerce-staging get pods,svc,ingress
kubectl -n ecommerce-prod get pods
kubectl -n ecommerce-staging rollout history deployment/ecommerce-backend
kubectl get certificate -A
curl -k https://staging.ecommerce.local/health
```

### 3.4 Tester le rollback (< 5 min)

GitHub > Actions > **Rollback Kubernetes** > Run workflow > environnement `production`, revision `0`.
Résultat : `kubectl rollout undo` sur backend et frontend, statut `deployment ... successfully rolled out`.
Vérifier : `kubectl -n ecommerce-prod rollout history deployment/ecommerce-backend`.

### 3.5 Tester le monitoring et les alertes

Voir `monitoring/README.md`. Accès :

```bash
kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80
# http://localhost:3000  admin / change-me-grafana
kubectl -n monitoring port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090
kubectl -n monitoring port-forward svc/monitoring-kube-prometheus-alertmanager 9093:9093
```

Test d'alerte `BackendDown` :

```bash
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=0
# attendre 1 min, puis ouvrir http://localhost:9093 : BackendDown = firing
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=2
```

Répéter avec les alertes décrites dans `monitoring/README.md` (erreurs 5xx, latence/CPU).

### 3.6 Vérifier l'IaC sans détruire les ressources

```bash
make up       # vérifie l'état importé et affiche le plan Terraform
```

Ne pas appliquer un plan qui propose de remplacer les ressources Azure existantes. `make down` est volontairement désactivé.

---

## 4. Nettoyage

```bash
# Supprimer localement les fichiers sensibles non versionnés :
rm -f kubeconfig.b64 .env k8s/overlays/*/secret.env
```
