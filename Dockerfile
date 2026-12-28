# Build stage
FROM maven:3.10.2-eclipse-temurin-27-alpine AS build

WORKDIR /app

# Copy pom.xml and download dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build
COPY src ./src
RUN mvn clean package -DskipTests -B

# Production stage
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

# Create a non-root user with explicit UID/GID matching Kubernetes securityContext
RUN addgroup -g 10001 -S spring && adduser -u 10001 -S spring -G spring && \
    mkdir -p /app/uploads && chown -R 10001:10001 /app

# Copy the jar from build stage
COPY --from=build --chown=10001:10001 /app/target/*.jar app.jar

USER 10001:10001

# Expose port
EXPOSE 8080

# Keep container health visible to Docker and the staging Compose deployment.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:8080/actuator/health || exit 1

# Container-aware JVM settings
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
