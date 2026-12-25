# Pipeline Jenkins du backend

Ce pipeline ne traite que le backend Spring Boot situé à la racine de ce dossier. Il ne déploie jamais en production. Le déploiement réussi laisse l'environnement Compose `ecommerce-staging` actif; le nettoyage Jenkins supprime uniquement le workspace après archivage des rapports.

## Architecture analysée

- Backend Maven : ce dossier (`pom.xml` à sa racine); le frontend React est dans `ecommerce-frontend/`.
- Java 17 et Spring Boot 3.2.1. Le build compile et teste aussi avec JDK 21 et JDK 25 : `pom.xml` fixe Lombok 1.18.42, Byte Buddy 1.17.8 et Mockito 5.23.0 pour que l'annotation processing et les mocks fonctionnent sur ces JDK. Avec JDK 17, `clean verify` produit le rapport JaCoCo sans avertissement.
- JUnit 5 et Mockito sont fournis par `spring-boot-starter-test`. Cinq classes de tests unitaires existent (`ProductServiceTest`, `CategoryServiceTest`, `OrderServiceTest`, `InventoryServiceTest`, `AnalyticsServiceTest`). Un test d'intégration HTTP Failsafe `ProductControllerIT` vérifie `GET /api/v1/products` et `GET /api/v1/products/{id}` avec MockMvc et un service mocké, sans base de données.
- Maven Surefire exécute les tests unitaires (`*Test`); Maven Failsafe exécute les tests d'intégration (`*IT`) pendant `verify`. JaCoCo produit le rapport XML/HTML.
- `JWT_SECRET` n'a plus de valeur par défaut dans `application.yml` ni dans `docker-compose.yml` : un secret d'au moins 32 octets est obligatoire (Gitleaks ne trouve plus de clé JWT dans le dépôt).
- Le wrapper Maven est complet : `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.jar` et `.mvn/wrapper/maven-wrapper.properties` (Maven 3.9.12). Jenkins préfère automatiquement `./mvnw` quand ces fichiers sont présents.
- Avant ce pipeline, aucun réglage SonarQube, JaCoCo ou OWASP Dependency-Check n'était présent. Le Dockerfile existant construit l'application en multi-stage.

## Prérequis Jenkins

Utilisez un agent Linux recommandé, avec accès au daemon Docker et les exécutables `git`, `gitleaks` et `trivy` installés. L'agent Windows est aussi pris en charge par les étapes Maven et commandes batch, mais doit fournir les mêmes outils et Docker Compose v2.

Plugins Jenkins :

- Pipeline, Git, Credentials Binding, JUnit, SonarQube Scanner for Jenkins.
- Docker Pipeline n'est pas nécessaire : le pipeline utilise Docker CLI/Compose v2.

Dans **Manage Jenkins > Tools**, configurez exactement :

- JDK nommé `JDK17`, version Java 17.
- Maven nommé `Maven-3.9`, version 3.9.x.

Le job doit être un Pipeline from SCM ou un Multibranch Pipeline pointant vers la branche à construire, avec le chemin du script `Jenkinsfile` dans ce dossier. Le stage CHECKOUT utilise `checkout scm`, donc la branche suivie est celle sélectionnée/configurée par le job Jenkins.

## SonarQube

Dans **Manage Jenkins > Configure System > SonarQube installations**, déclarez une installation nommée `SonarQube` (ou passez son nom dans le paramètre `SONARQUBE_SERVER`). Stockez le token Sonar dans Jenkins Credentials et associez-le à cette installation. Configurez également le webhook SonarQube vers `https://<jenkins>/sonarqube-webhook/`; sans webhook le Quality Gate peut expirer. Le projet Sonar utilise la clé `ecommerce-backend`; le pipeline attend le Quality Gate et échoue s'il est rejeté.

## Credentials et variables Jenkins

Tous les secrets sont des credentials Jenkins; aucun mot de passe ne doit être ajouté au Jenkinsfile ou aux fichiers Compose.

| Paramètre / credential | Type | Usage |
|---|---|---|
| `STAGING_DB_CREDENTIALS_ID` (`staging-db-password`) | Secret text | Mot de passe PostgreSQL staging |
| `STAGING_JWT_CREDENTIALS_ID` (`staging-jwt-secret`) | Secret text | Clé JWT staging (au moins 32 octets pour HS256) |
| `NVD_API_KEY_CREDENTIALS_ID` (optionnel) | Secret text | Clé API NVD pour accélérer/fiabiliser Dependency-Check |
| `REGISTRY_CREDENTIALS_ID` (optionnel, vide par défaut) | Username with password | Publication Docker; sans ID, le push est ignoré |
| `REGISTRY_URL` | Paramètre texte | Hôte du registre, par défaut `docker.io` |
| `REGISTRY_IMAGE` | Paramètre texte | Nom distant, par exemple `mon-compte/ecommerce-backend`; obligatoire avec credentials de registre |
| `STAGING_APP_PORT` | Paramètre texte | Port exposé du backend staging (défaut : 8081) |

`STAGING_DB_USERNAME` est non-secret et vaut `ecommerce` par défaut. Les paramètres SonarQube, Maven, Java, Docker et registres doivent être configurés dans Jenkins/agent; n'imprimez jamais les credentials dans les scripts.

## Stages et politique de sécurité

Ordre fixe : **CHECKOUT → BUILD → QUALITY → SECURITY → DEPLOY**.

1. **CHECKOUT** récupère le SCM configuré et affiche la branche et le SHA.
2. **BUILD** lance `clean compile`, puis `package -DskipTests` et archive le JAR.
3. **QUALITY** lance les tests unitaires via Surefire, produit JaCoCo, envoie l'analyse SonarQube et bloque sur un Quality Gate rejeté. Les rapports Surefire, Failsafe et JaCoCo sont archivés.
4. **SECURITY** génère les rapports Dependency-Check HTML/JSON, Gitleaks JSON expurgé et Trivy JSON. La politique de sévérité fait échouer le build dès qu'une dépendance atteint CVSS 9.0 (critique), que Gitleaks trouve un secret ou que Trivy trouve une vulnérabilité critique. Le seuil CVSS est défini dans `pom.xml`; Trivy ne bloque que sur `CRITICAL`. Les rapports sont archivés même si un scanner échoue. Gitleaks masque les valeurs détectées dans son rapport.
5. **DEPLOY** construit l'image taguée avec numéro de build et SHA court. La publication au registre est conditionnelle à `REGISTRY_CREDENTIALS_ID`. Compose déploie PostgreSQL, Redis et le backend dans un réseau staging privé; le pipeline attend les health checks des dépendances et de `/actuator/health`, puis exécute les tests d'intégration de déploiement : `curl` sur `/actuator/health` et sur `/api/v1/products` (port `STAGING_APP_PORT`, 8081 par défaut). Le health endpoint est public mais ne révèle pas les détails de santé. Aucun déploiement production ni étape de validation production n'est configuré.

Les agents doivent pouvoir télécharger les bases de vulnérabilités Maven/NVD et les images Docker. Une panne réseau ou un outil absent échoue explicitement au contrôle concerné.

## Lancement

Dans Jenkins, créez un Pipeline from SCM/Multibranch pointant vers la branche voulue, définissez le script path vers ce `Jenkinsfile`, configurez Java/Maven/SonarQube et les credentials requis, puis lancez **Build Now**. Réglez les paramètres de registre uniquement si une publication est souhaitée.

Commandes locales (depuis ce dossier). Définissez `JWT_SECRET` (32 octets minimum) avant de lancer l'application :

```shell
./mvnw clean compile
./mvnw clean verify
./mvnw org.owasp:dependency-check-maven:12.1.0:check
docker build --tag ecommerce-backend:local .
```

Le déploiement staging Compose se lance seulement après avoir défini `STAGING_DB_PASSWORD`, `STAGING_JWT_SECRET` et `BACKEND_IMAGE` dans l'environnement; les identifiants sont fournis par Jenkins Credentials lors du pipeline :

```shell
docker compose --file docker-compose.staging.yml --project-name ecommerce-staging up --detach --wait
docker compose --file docker-compose.staging.yml --project-name ecommerce-staging ps
```
