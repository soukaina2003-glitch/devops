# Rapport final - Projet DevOps individuel EMSI

## 1. Présentation

- **Application** : plateforme e-commerce (Spring Boot 3 / Java 17 + React 19 / Vite), PostgreSQL 15, Redis 7.
- **Cloud** : Azure for Students (AKS plan de contrôle gratuit, noeud `Standard_B2s`).
- **Principe** : tous les outils sont gratuits et open source ; les fonctionnalités payantes sont remplacées par leurs équivalents gratuits (GitHub Actions et GHCR au lieu de GitLab CI/Harbor, SonarCloud gratuit, Let's Encrypt, Helm charts open source, Azure Storage pour l'état Terraform).

## 2. Conformité au cahier des charges

### 2.1 CI/CD

| Exigence | Réalisation | Fichier |
|----------|-------------|---------|
| CI-01 Déclenchement automatique | Workflow sur `push`, `pull_request`, `workflow_dispatch` | `.github/workflows/ci-cd.yml` |
| CI-02 Compilation, tests, couverture | `mvn clean verify` (tests + JaCoCo), `npm test`, `npm run build`, rapport JaCoCo en artefact | `.github/workflows/ci-cd.yml` |
| CI-03 Qualité du code | SonarCloud (Maven sonar plugin) quand `SONAR_TOKEN` est défini | `.github/workflows/ci-cd.yml` |
| CI-04 Image Docker versionnée publiée | Images backend/frontend taguées `<sha12>` et `latest` dans GHCR | `.github/workflows/ci-cd.yml`, `Dockerfile` |
| CD-01 Recette auto + production manuelle | `deploy-staging` automatique, `deploy-production` via environnement GitHub protégé | `.github/workflows/ci-cd.yml`, `k8s/overlays/` |
| CD-02 Rollback < 5 min | Workflow dédié `kubectl rollout undo` + `revisionHistoryLimit` | `.github/workflows/rollback.yml` |

### 2.2 IaC

| Exigence | Réalisation | Fichier |
|----------|-------------|---------|
| Provisionnement Terraform | Resource Group, réseau virtuel et AKS dans un module réutilisable | `infra/terraform/`, `infra/terraform/modules/aks/` |
| Configuration Ansible idempotente | `helm upgrade --install` et `kubectl apply` rejouables | `infra/ansible/playbook.yml` |
| Code versionné dans Git | Tout l'IaC est dans le dépôt, commits réguliers | historique Git |
| État distant verrouillé | Backend Azure Storage prêt, à activer après le script de création | `infra/scripts/bootstrap-state.sh`, `infra/terraform/versions.tf` |
| Une commande détruit / recrée | `make up`, `make down` | `infra/Makefile`, `infra/scripts/` |

### 2.3 Cloud et conteneurs

| Exigence | Réalisation | Fichier |
|----------|-------------|---------|
| Image Docker légère sans secret, non root | Backend multi-stage `eclipse-temurin:17-jre-alpine` + utilisateur `spring` ; frontend `nginx-unprivileged` (UID 101) ; `.dockerignore` | `Dockerfile`, `ecommerce-frontend/Dockerfile` |
| Kubernetes : deployments, services, ingress, ConfigMaps, secrets | Manifestes Kustomize de base | `k8s/base/` |
| Scalabilité HPA + sondes | HPA v2 (CPU 70 %) sur backend et frontend, readiness/liveness/startup probes | `k8s/base/hpa.yaml`, `k8s/base/*-deployment.yaml` |
| Trois environnements isolés | Namespaces `ecommerce-dev`, `ecommerce-staging`, `ecommerce-prod` | `k8s/overlays/dev|staging|production` |

### 2.4 Monitoring

| Exigence | Réalisation | Fichier |
|----------|-------------|---------|
| Métriques CPU, mémoire, latence, erreurs | Prometheus + ServiceMonitor + métriques Micrometer `/actuator/prometheus` | `monitoring/helm/kube-prometheus-stack-values.yaml`, `k8s/base/servicemonitor.yaml`, `pom.xml` |
| Logs centralisés | Loki + Promtail + datasource Grafana | `monitoring/helm/loki-values.yaml`, `monitoring/helm/promtail-values.yaml` |
| Alertes + notification | 8 règles PrometheusRule, Alertmanager (Slack/e-mail documentés) | `monitoring/manifests/alert-rules.yaml`, `monitoring/README.md` |
| Tableaux de bord | Dashboard `E-Commerce - Vue DevOps` provisionné automatiquement | `monitoring/manifests/grafana-dashboard.yaml` |
| Objectifs | 99,5 % disponibilité (`AvailabilityBelowSLO`), < 300 ms (`HighResponseLatency`), détection < 5 min (`for` de 1 à 3 min) | `monitoring/manifests/alert-rules.yaml` |

### 2.5 Sécurité (DevSecOps)

| Étape | Réalisation |
|-------|-------------|
| Code | Gitleaks (détection de secrets), SonarCloud (SAST), OWASP dependency-check Maven (si `NVD_API_KEY` est défini) |
| Build | Trivy (dépendances, configuration, images Docker) : le pipeline échoue si vulnérabilité CRITICAL |
| Déploiement | Secrets hors du code : GitHub Secrets → Secret Kubernetes généré à la volée, `secret.env` ignoré par Git |
| Exécution | Images non root, `capabilities: drop ALL`, `allowPrivilegeEscalation: false`, RBAC minimal (`ecommerce-app`), NetworkPolicies (refus par défaut, flux autorisés uniquement), TLS Let's Encrypt, en-têtes de sécurité nginx |

## 3. Coûts (offre gratuite)

| Service | Coût |
|---------|------|
| GitHub (dépôt public, Actions, GHCR) | 0 |
| SonarCloud (projet public) | 0 |
| Let's Encrypt | 0 |
| Prometheus, Grafana, Loki, Promtail, ingress-nginx, cert-manager | 0 |
| AKS plan de contrôle (`sku_tier = Free`) | 0 |
| Noeuds AKS `Standard_B2s` (1-2) + disques | débités du crédit Azure for Students (100 USD) |
| Azure Storage (état Terraform) | quelques centimes / mois, crédit étudiant |

Astuce : `make down` après la démonstration pour ne plus consommer de crédit.

## 4. Démonstration finale (15 min)

1. Push sur `develop` → pipeline : tests, couverture, Gitleaks, Trivy, images GHCR.
2. Merge sur `main` → déploiement automatique en recette, vérification `/health`.
3. Approbation manuelle → déploiement production.
4. Nouvelle version volontairement cassée → rollback via workflow, service rétabli en < 5 min.
5. Grafana : dashboard E-Commerce, montée en charge HPA, logs Loki.
6. Alertmanager : 3 alertes déclenchées (voir `monitoring/README.md`).
7. `make down` puis `make up` : infrastructure recréée en une commande.

## 5. Limites et améliorations possibles

- Postgres et Redis sont dans le cluster (StatefulSet) pour rester gratuits ; en production réelle, utiliser Azure Database for PostgreSQL (offre étudiante) ou des sauvegardes externes.
- Les runners GitHub Actions hébergés sont gratuits pour les dépôts publics.
- Alertmanager : brancher un webhook Slack ou un SMTP réel avant la soutenance.
- Le pipeline Jenkins existant n'est pas supprimé : il reste disponible comme alternative locale.
