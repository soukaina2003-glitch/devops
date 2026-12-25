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

## Tester 3 alertes (procedure de demonstration)

```bash
# 1) BackendDown : couper le backend
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=0
# Attendre ~1 min, puis verifier dans Alertmanager : BackendDown = firing
kubectl -n ecommerce-staging scale deployment/ecommerce-backend --replicas=2

# 2) HighErrorRate : provoquer des 5xx (mauvaise URL d'API ou image invalide)
kubectl -n ecommerce-staging set env deployment/ecommerce-backend DB_PASSWORD=wrong-password
# Attendre le crash / erreurs, verifier l'alerte, puis restaurer :
kubectl -n ecommerce-staging rollout undo deployment/ecommerce-backend

# 3) HighResponseLatency ou HighCpuUsage : lancer une charge
kubectl -n ecommerce-staging port-forward svc/ecommerce-backend 8080:8080 &
for i in $(seq 1 200); do curl -s http://127.0.0.1:8080/api/v1/products >/dev/null & done
# Verifier la latence P95 dans Grafana (dashboard E-Commerce - Vue DevOps)
```

Pour recevoir les notifications par e-mail ou Slack, modifier la section `alertmanager.config` dans `helm/kube-prometheus-stack-values.yaml` puis relancer `make ansible`.
