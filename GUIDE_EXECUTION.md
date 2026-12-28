# Guide d'exécution

## 0. Avant de commencer
- Si le cluster AKS existe déjà : copiez depuis l'ancien dossier `infra/terraform/terraform.tfstate`,
  `terraform.tfvars` et `k8s/overlays/{staging,production}/secret.env` (la base garde l'ancien mot de passe).
- L'ajout du réseau virtuel oblige Terraform à **recréer** le cluster (les données sont perdues).
  Le plus simple : détruire depuis l'ancien dossier (`bash infra/scripts/down.sh`), puis recréer ici.

## 1. Local (Docker Desktop + Node 22)
    cp .env.example .env
    docker compose up -d --build
    cd ecommerce-frontend && npm ci && npm run dev      # http://localhost:5173

## 2. GitHub
    git add -A && git commit -m "fix: pipeline, rollback, monitoring, reseau, secrets" && git push
Attendre la publication des images, puis rendre les 2 packages GHCR publics.
Créer la branche `develop` et protéger `main` (Settings > Branches).
Créer l'environnement `production` avec « Required reviewers ».

## 3. Azure (WSL Ubuntu, chemin sans espaces)
    az login
    cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars   # si absent ; mettre subscription_id
    export SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..."
    bash infra/scripts/up.sh
    kubectl -n ingress-nginx get svc ingress-nginx-controller                      # noter EXTERNAL-IP
    bash infra/scripts/set-domain.sh <IP> <votre-email>
    kubectl get certificate -A
Puis commiter les fichiers modifiés par `set-domain.sh`.

Secrets GitHub (`STAGING_*`, `PRODUCTION_*`) : mêmes valeurs que dans les `secret.env`.

## 4. État distant Terraform
    bash infra/scripts/bootstrap-state.sh
Décommenter le bloc backend dans `infra/terraform/versions.tf` avec les noms affichés, puis
`terraform init -migrate-state` dans `infra/terraform`.

## 5. Fin
    bash infra/scripts/down.sh
