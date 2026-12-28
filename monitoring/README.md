# Monitoring et logs (gratuit)

La pile est installee par Ansible (`infra/ansible/playbook.yml`) dans le namespace `monitoring` :

| Composant | Role | Acces |
|-----------|------|-------|
| Prometheus (kube-prometheus-stack) | Collecte les metriques (pods, noeuds, `/actuator/prometheus` du backend) | `kubectl -n monitoring port-forward svc/kube-prometheus-stack-prometheus 9090:9090` |
| Grafana | Tableaux de bord (dashboard `E-Commerce - Vue DevOps`) | `kubectl -n monitoring port-forward svc/kube-prometheus-stack-grafana 3000:80` |
| Alertmanager | Envoi des alertes (Slack / e-mail) | `kubectl -n monitoring port-forward svc/kube-prometheus-stack-alertmanager 9093:9093` |
| Loki + Promtail | Logs centralises de tous les pods | Data source `Loki` deja ajoutee dans Grafana |

Identifiants Grafana par defaut : `admin` / `change-me-grafana` (a changer dans `helm/kube-prometheus-stack-values.yaml`).

## Alertes configurees (dans `manifests/alert-rules.yaml`)

1. `BackendDown` (critique) : Prometheus ne joint plus le backend.
2. `AvailabilityBelowSLO` (critique) : disponibilite < 99,5 % sur 1 h.
3. `HighErrorRate` (critique) : plus de 5 % d'erreurs 5xx.
4. `HighResponseLatency` (avertissement) : latence P95 > 300 ms.
5. `HighCpuUsage` / `HighMemoryUsage` (avertissement) : > 80 % / 85 % des limites.
6. `PodCrashLooping` (critique) : redemarrages repetes.

## Tester 3 alertes

Avant `make up` : `export SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..."`

```bash
# 1) BackendDown (environ 1 min)
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=0
# 2) DeploymentReplicasUnavailable (environ 2 min) : image inexistante
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=1
kubectl -n ecommerce-staging set image deployment/ecommerce-frontend ecommerce-frontend=ghcr.io/invalide/x:0
# restaurer
kubectl -n ecommerce-staging rollout undo deployment/ecommerce-frontend
# 3) PodCrashLooping : arreter le processus Redis plusieurs fois (attendre le redemarrage entre chaque)
kubectl -n ecommerce-staging exec redis-0 -- sh -c 'kill 1'
kubectl -n ecommerce-staging get pod redis-0
```
