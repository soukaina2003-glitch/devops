def runMaven(String arguments, boolean returnStatus = false) {
    boolean wrapperAvailable = fileExists('.mvn/wrapper/maven-wrapper.jar') &&
        fileExists('.mvn/wrapper/maven-wrapper.properties')
    String executable = wrapperAvailable ? (isUnix() ? './mvnw' : 'mvnw.cmd') : 'mvn'

    if (isUnix()) {
        return sh(script: "${executable} ${arguments}", returnStatus: returnStatus)
    }
    return bat(script: "${executable} ${arguments}", returnStatus: returnStatus)
}

def runCommand(String unixCommand, String windowsCommand, boolean returnStatus = false) {
    if (isUnix()) {
        return sh(script: unixCommand, returnStatus: returnStatus)
    }
    return bat(script: windowsCommand, returnStatus: returnStatus)
}

pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
        timestamps()
    }

    tools {
        jdk 'JDK17'
        maven 'Maven-3.9'
    }

    parameters {
        string(name: 'SONARQUBE_SERVER', defaultValue: 'SonarQube', description: 'Nom du serveur configuré dans Jenkins > SonarQube installations.')
        string(name: 'REGISTRY_CREDENTIALS_ID', defaultValue: '', description: 'ID Jenkins username/password du registre; vide = ne pas publier.')
        string(name: 'REGISTRY_URL', defaultValue: 'docker.io', description: 'Hôte du registre Docker.')
        string(name: 'REGISTRY_IMAGE', defaultValue: '', description: 'Chemin image distant, par exemple mon-compte/ecommerce-backend.')
        string(name: 'STAGING_DB_CREDENTIALS_ID', defaultValue: 'staging-db-password', description: 'ID Jenkins secret text du mot de passe PostgreSQL staging.')
        string(name: 'STAGING_JWT_CREDENTIALS_ID', defaultValue: 'staging-jwt-secret', description: 'ID Jenkins secret text de la clé JWT staging.')
        string(name: 'NVD_API_KEY_CREDENTIALS_ID', defaultValue: '', description: 'ID Jenkins secret text NVD (optionnel; améliore la limite API).')
        string(name: 'STAGING_APP_PORT', defaultValue: '8081', description: 'Port local exposé pour le backend staging.')
    }

    environment {
        DOCKER_BUILDKIT = '1'
        STAGING_COMPOSE_FILE = 'docker-compose.staging.yml'
        NVD_API_KEY = ''
    }

    stages {
        stage('CHECKOUT') {
            options {
                timeout(time: 5, unit: 'MINUTES')
            }
            steps {
                checkout scm
                script {
                    if (isUnix()) {
                        env.GIT_COMMIT = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                    } else {
                        env.GIT_COMMIT = bat(script: '@git rev-parse HEAD', returnStdout: true).trim().readLines().last()
                    }
                    String branch = env.BRANCH_NAME ?: env.GIT_LOCAL_BRANCH
                    if (!branch?.trim()) {
                        if (isUnix()) {
                            branch = sh(script: 'git name-rev --name-only HEAD', returnStdout: true).trim()
                        } else {
                            branch = bat(script: '@git name-rev --name-only HEAD', returnStdout: true).trim().readLines().last()
                        }
                    }
                    echo "Checkout terminé : branche=${branch}, commit=${env.GIT_COMMIT}"
                }
            }
        }

        stage('BUILD') {
            options {
                timeout(time: 15, unit: 'MINUTES')
            }
            steps {
                script {
                    runMaven('clean compile')
                    runMaven('package -DskipTests')
                    env.BACKEND_IMAGE = "ecommerce-backend:${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(12)}"
                }
                archiveArtifacts artifacts: 'target/*.jar', fingerprint: true
            }
        }

        stage('QUALITY') {
            options {
                timeout(time: 25, unit: 'MINUTES')
            }
            steps {
                script {
                    withSonarQubeEnv(params.SONARQUBE_SERVER) {
                        runMaven('clean verify sonar:sonar')
                    }
                    timeout(time: 10, unit: 'MINUTES') {
                        waitForQualityGate abortPipeline: true
                    }
                }
            }
            post {
                always {
                    junit testResults: 'target/surefire-reports/*.xml, target/failsafe-reports/*.xml', allowEmptyResults: true
                    archiveArtifacts artifacts: 'target/surefire-reports/**, target/failsafe-reports/**, target/site/jacoco/**', allowEmptyArchive: true, fingerprint: true
                }
            }
        }

        stage('SECURITY') {
            options {
                timeout(time: 30, unit: 'MINUTES')
            }
            steps {
                script {
                    if (isUnix()) {
                        sh 'mkdir -p reports/security'
                    } else {
                        bat 'if not exist reports\\security mkdir reports\\security'
                    }

                    int dependencyCheckStatus
                    if (params.NVD_API_KEY_CREDENTIALS_ID?.trim()) {
                        withCredentials([string(credentialsId: params.NVD_API_KEY_CREDENTIALS_ID, variable: 'NVD_API_KEY')]) {
                            dependencyCheckStatus = runMaven('org.owasp:dependency-check-maven:12.1.0:check', true)
                        }
                    } else {
                        dependencyCheckStatus = runMaven('org.owasp:dependency-check-maven:12.1.0:check', true)
                    }

                    int gitleaksStatus = runCommand(
                        'gitleaks detect --source . --redact --report-format json --report-path reports/security/gitleaks.json --exit-code 1',
                        'gitleaks detect --source . --redact --report-format json --report-path reports\\security\\gitleaks.json --exit-code 1',
                        true
                    )
                    int trivyStatus = runCommand(
                        'trivy fs --scanners vuln --severity CRITICAL --exit-code 1 --format json --output reports/security/trivy.json .',
                        'trivy fs --scanners vuln --severity CRITICAL --exit-code 1 --format json --output reports\\security\\trivy.json .',
                        true
                    )

                    if (dependencyCheckStatus != 0 || gitleaksStatus != 0 || trivyStatus != 0) {
                        error("Échec des contrôles de sécurité (Dependency-Check=${dependencyCheckStatus}, Gitleaks=${gitleaksStatus}, Trivy=${trivyStatus}). Voir les rapports archivés.")
                    }
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'reports/security/**, target/dependency-check/**', allowEmptyArchive: true, fingerprint: true
                }
            }
        }

        stage('DEPLOY') {
            options {
                timeout(time: 20, unit: 'MINUTES')
            }
            steps {
                script {
                    String imageTag = "${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(12)}"
                    runCommand(
                        "docker build --tag \"${env.BACKEND_IMAGE}\" .",
                        "docker build --tag \"${env.BACKEND_IMAGE}\" ."
                    )

                    if (params.REGISTRY_CREDENTIALS_ID?.trim()) {
                        if (!params.REGISTRY_IMAGE?.trim()) {
                            error('REGISTRY_IMAGE est obligatoire lorsque REGISTRY_CREDENTIALS_ID est configuré.')
                        }
                        String registry = params.REGISTRY_URL.trim().replaceAll('/+$', '')
                        String remoteImage = "${registry}/${params.REGISTRY_IMAGE.trim()}:${imageTag}"
                        runCommand(
                            "docker tag \"${env.BACKEND_IMAGE}\" \"${remoteImage}\"",
                            "docker tag \"${env.BACKEND_IMAGE}\" \"${remoteImage}\""
                        )
                        withCredentials([usernamePassword(credentialsId: params.REGISTRY_CREDENTIALS_ID, usernameVariable: 'REGISTRY_USERNAME', passwordVariable: 'REGISTRY_PASSWORD')]) {
                            withEnv(["REGISTRY_URL=${registry}", "REGISTRY_IMAGE=${remoteImage}", "DOCKER_CONFIG=${env.WORKSPACE}/.docker-config"]) {
                                runCommand(
                                    'mkdir -p "$DOCKER_CONFIG" && printf \'%s\' "$REGISTRY_PASSWORD" | docker login "$REGISTRY_URL" --username "$REGISTRY_USERNAME" --password-stdin && docker push "$REGISTRY_IMAGE"',
                                    'if not exist "%DOCKER_CONFIG%" mkdir "%DOCKER_CONFIG%" & echo %REGISTRY_PASSWORD%| docker login "%REGISTRY_URL%" --username "%REGISTRY_USERNAME%" --password-stdin && docker push "%REGISTRY_IMAGE%"'
                                )
                            }
                        }
                        env.BACKEND_IMAGE = remoteImage
                    } else {
                        echo 'REGISTRY_CREDENTIALS_ID absent : publication distante ignorée.'
                    }

                    if (!params.STAGING_DB_CREDENTIALS_ID?.trim() || !params.STAGING_JWT_CREDENTIALS_ID?.trim()) {
                        error('Configurez les IDs Jenkins de credentials PostgreSQL et JWT pour le déploiement staging.')
                    }
                    withCredentials([
                        string(credentialsId: params.STAGING_DB_CREDENTIALS_ID, variable: 'STAGING_DB_PASSWORD'),
                        string(credentialsId: params.STAGING_JWT_CREDENTIALS_ID, variable: 'STAGING_JWT_SECRET')
                    ]) {
                        withEnv(["BACKEND_IMAGE=${env.BACKEND_IMAGE}", "STAGING_APP_PORT=${params.STAGING_APP_PORT}"]) {
                            runCommand(
                                'docker compose --file "$STAGING_COMPOSE_FILE" --project-name ecommerce-staging up --detach --wait --wait-timeout 180',
                                'docker compose --file "%STAGING_COMPOSE_FILE%" --project-name ecommerce-staging up --detach --wait --wait-timeout 180'
                            )
                            runCommand(
                                'docker compose --file "$STAGING_COMPOSE_FILE" --project-name ecommerce-staging ps',
                                'docker compose --file "%STAGING_COMPOSE_FILE%" --project-name ecommerce-staging ps'
                            )
                            // Tests d'intégration de déploiement : santé et requêtes HTTP sur le staging.
                            runCommand(
                                'curl --fail --silent --show-error --retry 12 --retry-delay 5 --retry-connrefused "http://127.0.0.1:$STAGING_APP_PORT/actuator/health" --output /dev/null && curl --fail --silent --show-error --retry 6 --retry-delay 5 --retry-connrefused "http://127.0.0.1:$STAGING_APP_PORT/api/v1/products" --output /dev/null',
                                'curl.exe --fail --silent --show-error --retry 12 --retry-delay 5 --retry-connrefused "http://127.0.0.1:%STAGING_APP_PORT%/actuator/health" --output NUL && curl.exe --fail --silent --show-error --retry 6 --retry-delay 5 --retry-connrefused "http://127.0.0.1:%STAGING_APP_PORT%/api/v1/products" --output NUL'
                            )
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            deleteDir()
        }
    }
}
