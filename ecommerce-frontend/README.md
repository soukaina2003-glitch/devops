# Pipeline Jenkins du frontend

Ce pipeline Declarative indépendant analyse et déploie seulement l'application React/Vite de ce dossier. Le frontend staging rejoint le réseau Docker externe du backend pour proxyfier `/api/` vers l'API Spring Boot. Déployez d'abord le backend staging; aucun déploiement production n'est configuré.

## Architecture analysée

- React `19.2.3` et Vite `7.2.5` (alias `rolldown-vite`) selon `package-lock.json`.
- Node local observé : `24.12.0`; le pipeline et l'image utilisent Node 24. `package-lock.json` lockfile version 3.
- Scripts disponibles : `npm run build`, `npm run lint`, `npm test` et `npm run preview`.
- Vitest, React Testing Library et jsdom exécutent les tests de `ProductCard` (détails/stock, ajout au panier et indisponibilité).
- ESLint 9 avec flat config est déjà configuré.
- Aucun Dockerfile ni configuration de test/Sonar existants n'ont été trouvés avant cette mise en place.
- L'application lit `VITE_API_BASE_URL`; l'image de production utilise `/api/v1`, servi via le proxy Nginx vers le backend.

## Prérequis Jenkins

Agent recommandé : Linux, avec Git, Docker/Compose v2, `gitleaks`, `trivy`, `curl` et accès réseau au registre npm, SonarQube et aux bases de vulnérabilités. Configurez les outils dans **Manage Jenkins > Tools** :

- NodeJS nommé `NodeJS-24`, installé par le plugin NodeJS (Node 24.x avec npm).
- SonarScanner CLI nommé `SonarScanner`, via le plugin SonarQube Scanner.

Plugins Jenkins requis : Pipeline, Git, NodeJS, Credentials Binding, JUnit et SonarQube Scanner for Jenkins. Docker Pipeline n'est pas utilisé.

Créez un job **Pipeline from SCM** ou **Multibranch Pipeline** qui pointe au dépôt contenant `ecommerce-frontend/Jenkinsfile`. Dans un checkout monorepo, le script path est `ecommerce-frontend/Jenkinsfile`; dans un dépôt frontend autonome, utilisez `Jenkinsfile`. Le checkout utilise `checkout scm` et prend la branche sélectionnée par Jenkins.

## SonarQube

Dans **Manage Jenkins > Configure System > SonarQube installations**, configurez une installation nommée `SonarQube` (ou passez son nom dans `SONARQUBE_SERVER`) avec le token stocké dans Jenkins Credentials. Ajoutez le webhook SonarQube vers `https://<jenkins>/sonarqube-webhook/` pour le Quality Gate. Les sources et exclusions sont déclarées dans `sonar-project.properties`. Le pipeline échoue si le Quality Gate est rejeté.

## Credentials et variables

- `REGISTRY_CREDENTIALS_ID` (optionnel) : credential Jenkins **Username with password**; si vide, l'image n'est pas poussée.
- `REGISTRY_URL` et `REGISTRY_IMAGE` : paramètres de registre; le nom d'image est obligatoire avec credentials.
- `STAGING_BACKEND_NETWORK` (défaut `ecommerce-staging_staging`) : réseau externe Compose créé par le déploiement staging du backend.
- `STAGING_BACKEND_API_URL` (défaut `http://backend:8080`) : URL du backend résolue depuis le conteneur frontend sur ce réseau.
- `FRONTEND_STAGING_PORT` (défaut `8082`) : port local de l'interface.

Aucun secret applicatif n'est requis pour le frontend. Les fichiers `.env` et `.env.*` sont ignorés par Git/Docker; seul `.env.example` est autorisé. Le stage sécurité échoue si un fichier d'environnement autre qu'un exemple est suivi par Git, sans afficher son contenu.

## Stages et politique sécurité

Ordre fixe : **CHECKOUT → BUILD → QUALITY → SECURITY → DEPLOY**.

1. **CHECKOUT** récupère la branche configurée et valide la présence de `package.json` et `package-lock.json`.
2. **BUILD** exécute `npm ci`, `npm run build` avec `VITE_API_BASE_URL=/api/v1`, vérifie `dist/index.html` et archive `dist/`.
3. **QUALITY** exécute ESLint, les tests Vitest avec rapport JUnit, et SonarQube avec contrôle Quality Gate.
4. **SECURITY** archive le rapport JSON `npm audit` et bloque sur les vulnérabilités HIGH ou CRITICAL; Gitleaks analyse le dépôt en expurgeant les valeurs détectées; Trivy scanne les dépendances et bloque sur CRITICAL. Le contrôle Git vérifie les noms de fichiers d'environnement suivis sans lire ni imprimer leur contenu. Les rapports restent archivés même si un scanner échoue.
5. **DEPLOY** construit une image multi-stage Node/Nginx taguée avec le numéro de build et le SHA court. La publication au registre est conditionnelle aux credentials. Compose staging utilise le réseau existant du backend, Nginx sert les routes React et relaie `/api/` vers le backend. Le pipeline attend le health check, puis vérifie la page et `/api/v1/products`.

L'agent Docker doit pouvoir joindre le réseau staging externe. Démarrez le pipeline backend staging avant le pipeline frontend.

Sur la copie analysée, ESLint trouve déjà des erreurs dans `AuthContext.jsx` et plusieurs pages (mises à jour d'état synchrones dans un effet, exports incompatibles Fast Refresh et variables `catch` inutilisées). Le pipeline échouera correctement au contrôle de qualité jusqu'à leur correction; ces composants n'ont pas été modifiés dans le cadre du pipeline.

## Lancement local

Depuis ce dossier :

```shell
npm ci
npm run build
npm run lint
npm test
npm audit --json --audit-level=high
docker build --tag ecommerce-frontend:local .
```

Le staging nécessite le backend déjà déployé et son réseau Docker; définissez les variables si nécessaire :

```shell
$env:FRONTEND_IMAGE = 'ecommerce-frontend:local'
$env:STAGING_BACKEND_NETWORK = 'ecommerce-staging_staging'
$env:STAGING_BACKEND_API_URL = 'http://backend:8080'
docker compose --file docker-compose.staging.yml --project-name ecommerce-frontend-staging up --detach --wait
curl.exe --fail http://localhost:8082/
curl.exe --fail http://localhost:8082/api/v1/products
```
