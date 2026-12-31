# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |
| `devops` | Yes      |

## Reporting a Vulnerability

If you discover a security vulnerability in this repository, please **do not** open a public issue with sensitive details or exploit payloads.

1. Use GitHub **Private Vulnerability Reporting** (Security tab > Report a vulnerability) if enabled on the repository.
2. Otherwise, contact the repository maintainer privately with a concise description, reproduction steps, and affected component.
3. Avoid committing secrets, tokens, or credentials in issues or pull requests.

## DevSecOps Controls

- **Secret detection**: Gitleaks runs on git history and CI (`.gitleaks.toml`).
- **SAST**: GitHub CodeQL (`java-kotlin`, `javascript-typescript`) runs on push, pull requests, and weekly schedule, plus optional SonarCloud in `ci-cd.yml`.
- **SCA / Dependencies**: Dependabot (`maven`, `npm`, `docker`, `github-actions`, `terraform`), `npm audit --omit=dev --audit-level=critical`, optional OWASP Dependency-Check (`NVD_API_KEY`), and Trivy FS scan.
- **Container security**: Multi-stage non-root images (backend UID `10001`, frontend UID `101`), `.dockerignore`, health checks, and Trivy image scans blocking on `CRITICAL`.
- **IaC & Kubernetes**: `kubectl kustomize` validation in CI, Trivy misconfiguration scanning, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, `capabilities: drop ALL`, `automountServiceAccountToken: false`, minimal RBAC, default-deny NetworkPolicies, restricted access to the existing K3s API, and TLS via cert-manager / Let's Encrypt.
- **Runtime & App**: Required `JWT_SECRET` in `prod`, error detail suppression in `prod`, configurable CORS origins, explicit HTTP security headers in Spring Security and Nginx, and path-traversal protection on file downloads.
- **Secrets management**: Kubernetes secrets are generated at deploy time from GitHub Environment secrets and deleted via `trap` on job exit; `secret.env` and `.env` are gitignored.
