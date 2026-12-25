# Architecture DevOps cible

Chaîne DevOps de bout en bout pour la plateforme e-commerce (Spring Boot + React), 100 % gratuite, hébergée sur Azure for Students (AKS).

```
 Développeur
     │ git push / Pull Request (branches main, develop, feature/*)
     ▼
 GitHub (dépôt, branches protégées, Pull Requests)
     │
     ▼
 GitHub Actions - .github/workflows/ci-cd.yml  (gratuit pour dépôt public)
 ┌──────────────────────────────────────────────────────────────────────┐
 │ 1. Quality : Gitleaks (secrets)                                      │
 │              Maven verify (tests + JaCoCo + couverture)              │
 │              SonarCloud (SAST, optionnel si SONAR_TOKEN défini)      │
 │              npm test + npm run build (frontend)                     │
 │              Trivy fs (vulnérabilités, secrets, misconfig)           │
 │ 2. Docker  : build images backend + frontend (non-root)              │
 │              scan Trivy images (échec si CRITIQUE)                   │
 │              push vers GHCR (ghcr.io/<owner>/ecommerce-*)            │
 │ 3. Deploy  : staging automatique sur AKS (environnement staging)     │
 │              production après validation manuelle (environment prod) │
 └──────────────────────────────────────────────────────────────────────┘
     │                                    │
     ▼                                    ▼
 Azure for Students                 Monitoring (namespace monitoring)
 ┌───────────────────────────┐      ┌──────────────────────────────────┐
 │ Terraform (infra/terraform)│      │ Prometheus (kube-prometheus-stack)│
 │  - Resource Group          │      │ Grafana (dashboard E-Commerce)    │
 │  - AKS Free tier (1-2 B2s) │      │ Alertmanager (règles + Slack/mail)│
 │ Ansible (infra/ansible)    │      │ Loki + Promtail (logs pods)       │
 │  - ingress-nginx           │      └──────────────────────────────────┘
 │  - cert-manager (Let's Enc.)│                  ▲
 │  - monitoring              │                  │ scrape /actuator/prometheus
 │  - déploiement Kustomize   │      ┌───────────┴──────────────────┐
 └───────────────────────────┘      │ AKS - 3 environnements isolés │
                                    │ ecommerce-dev (dev)           │
                                    │ ecommerce-staging (recette)   │
                                    │ ecommerce-prod (production)   │
                                    │  Ingress TLS -> frontend/API  │
                                    │  backend + frontend (HPA)     │
                                    │  postgres + redis (StatefulSet)│
                                    │  NetworkPolicies + RBAC       │
                                    └───────────────────────────────┘
```

## Chaîne de livraison

| Étape | Outil | Fichier |
|-------|-------|---------|
| Code | GitHub, branches `main` protégée, `develop`, `feature/*` | `docs/INSTALL.md` |
| CI | GitHub Actions (tests, couverture, SAST, secrets, Trivy) | `.github/workflows/ci-cd.yml` |
| Artefacts | Images Docker versionnées `sha` + `latest` dans GHCR | `Dockerfile`, `ecommerce-frontend/Dockerfile` |
| CD | Kustomize + kubectl sur AKS : staging auto, production manuelle | `k8s/`, `.github/workflows/ci-cd.yml` |
| Rollback | `kubectl rollout undo` (< 5 min) | `.github/workflows/rollback.yml` |
| IaC | Terraform (provisionnement AKS, état distant Azure Storage) + Ansible (configuration idempotente) | `infra/` |
| Cloud | Azure for Students : AKS plan de contrôle gratuit, 1 noeud `Standard_B2s` | `infra/terraform/modules/aks` |
| Monitoring | Prometheus, Grafana, Alertmanager, Loki, Promtail | `monitoring/` |
| Sécurité | Gitleaks, SonarCloud, Trivy, images non-root, secrets Kubernetes, RBAC, NetworkPolicies, TLS | pipeline + `k8s/base/` |

## Boucle de retour

Les alertes (Alertmanager) et métriques (Grafana) remontent les incidents vers le backlog (issues GitHub). Chaque correction suit la même boucle : branche `feature/*` → Pull Request → pipeline → recette → production.

L'ancien pipeline Jenkins (`Jenkinsfile`, `JENKINS_BACKEND.md`) reste dans le dépôt comme variante locale ; le pipeline de référence du projet est GitHub Actions.
