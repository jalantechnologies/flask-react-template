# Deployment Architecture

> **Note:** No hosted environments are currently deployed. The Kubernetes manifests under `lib/kube/` are retained; this document describes the deployment architecture they define.

Flask-React-Template uses a Kubernetes-based deployment strategy for preview and production environments.

---

## Per PR (Preview) Deployment

Each pull request triggers a temporary, isolated environment with:

- **WebApp Pod** – Runs:
  - React frontend
  - Flask backend (Python/Flask API)

- **Worker Pod** – Runs:
  - Celery workers (background job processing)
  - Celery beat scheduler (cron jobs)
  - Flower (workers dashboard)

- **Redis Pod** – Runs:
  - Redis server (message broker for workers)

This ensures every PR runs independently with full async job processing capabilities.

### Database

- **MongoDB**: preview and production use separate databases and users. Every PR preview and the permanent preview share the preview database.
- **Redis**: each deployment gets its own instance for worker job queuing
- All credentials are securely managed via [Doppler](https://www.doppler.com/)

### Environment Configuration

Worker pods read the same Doppler secrets as the web pods, mounted as files in `/opt/app/secrets`. The deployment YAML also sets these environment variables, which take precedence over a secret of the same name:

- `APP_ENV`
- `CELERY_BROKER_URL` and `CELERY_RESULT_BACKEND`, both `redis://$KUBE_APP-redis:6379/0`
- `HEALTH_CHECK_URL` on the Celery worker container, `http://$KUBE_APP-service:8080/api/`

`lib/kube/shared/health-check-network-policy.yaml` lets the worker pod reach its own web pods on port 8080 for the health check job.

---

## Architecture Diagram

```
                ┌─────────────────────────────┐
                │    GitHub PR (Preview URL)  │
                │<hash>.preview.<app>.<domain>│
                └─────────────┬───────────────┘
                              │
         ┌────────────────────┴────────────────────┐
         │   Namespace: flask-react-app-preview    │
         └────────────────────┬────────────────────┘
                              |
   ┌──────────────────────────┼──────────────────────────┐
   │                  Preview Pods                       │
   │                          │                          │
   │     ┌────────────────────┼────────────────┐         │
   │     │       WebApp Pod   │                │         │
   │     │  - React Frontend  │                │         │
   │     │  - Flask Backend   │                │         │
   │     └────────────────────┘                │         │
   │                                           │         │
   │     ┌────────────────────┐                │         │
   │     │    Worker Pod      │                │         │
   │     │  - Celery Worker   │◄───────────────┤         │
   │     │  - Celery Beat     │   Job Queue    │         │
   │     │  - Flower          │                │         │
   │     └────────────────────┘                │         │
   │                                           │         │
   │     ┌────────────────────┐                │         │
   │     │    Redis Pod       │────────────────┘         │
   │     │  - Message Broker  │                          │
   │     └────────────────────┘                          │
   │                                                     │
   └─────────────────────────────────────────────────────┘
```

---

## Worker Scaling

Workers run in their own deployment, separate from the web application.

| Environment | Replicas | Worker concurrency |
| ----------- | -------- | ------------------ |
| Preview     | 1        | 2                  |
| Production  | 1        | 8                  |

Production also has a HorizontalPodAutoscaler (`lib/kube/production/worker-hpa.yaml`) for 1 to 5 replicas at 80% CPU. It needs metrics-server to read CPU usage. On a cluster without metrics-server, the autoscaler does not scale on load.

### Manual Scaling

Every worker replica also runs a Celery beat scheduler, and RedBeat's lock is off (`redbeat_lock_key=None`). With more than one replica a cron job can be queued more than once, whether the replicas come from `kubectl scale` or from the autoscaler.

Deployment names carry a per-branch hash, so list them first with `kubectl get deployments -n <namespace>`:

```bash
kubectl scale deployment flask-react-app-preview-<hash>-worker-deployment --replicas=3 -n flask-react-app-preview
kubectl scale deployment flask-react-app-production-<hash>-worker-deployment --replicas=3 -n flask-react-app-production
```

A manual count lasts until the next deploy, which applies `replicas: 1`.

### Resource Requests and Limits

| Container     | Preview requests | Preview limits | Production requests | Production limits |
| ------------- | ---------------- | -------------- | ------------------- | ----------------- |
| Celery worker | 100m, 256Mi      | 500m, 512Mi    | 500m, 1Gi           | 2000m, 2Gi        |
| Celery beat   | 50m, 128Mi       | 200m, 256Mi    | 50m, 128Mi          | 200m, 256Mi       |
| Flower        | 50m, 128Mi       | 200m, 256Mi    | 100m, 256Mi         | 500m, 512Mi       |
| Redis         | 50m, 128Mi       | 200m, 512Mi    | 100m, 256Mi         | 500m, 1Gi         |

---

# CI/CD Pipeline

This project uses **GitHub Actions** for continuous integration, with reusable building blocks from [github-ci](https://github.com/jalantechnologies/github-ci).

---

## CI Pipeline Structure

When you open or update a pull request, CI workflows run independently:

```mermaid
graph TB
    Start([PR Opened/Updated])

    Start --> CI[CI Workflow<br/>Code Quality & Testing]
    Start --> Label[PR Labeler<br/>Auto-label]

    CI --> Changes[ci/changes]
    CI --> Lint[ci/lint]
    CI --> Review[ci/codereview]

    Changes --> TestBackend[ci/test-backend]
    Changes --> TestFrontend[ci/test-frontend]
    Changes --> Scan[ci/scan]

    TestBackend --> Sonar[ci/sonarqube]
    TestFrontend --> Sonar

    Label --> End([Complete])
    Lint --> End
    Review --> End
    Scan --> End
    Sonar --> End

    style CI fill:#e1f5ff
    style Label fill:#f0e6ff
```

### PR Labeler Workflow

Runs on every PR open, edit, or synchronize event:

1. **pr-labeler** - Auto-labels PRs based on semantic title prefix (e.g., `feat:` -> `type: feat` + `semver: minor`). See [AGENTS.md](/AGENTS.md#auto-labeling) for the full label mapping table.

### CI Workflow (Code Quality & Testing)

`changes`, `lint` and `codereview` start together. `test-backend`, `test-frontend` and `scan` wait for `changes`, and `sonarqube` waits for both test jobs. On a documentation-only pull request the two test jobs, `scan` and `sonarqube` are skipped.

1. **ci/changes** - Detects whether the pull request only touches documentation
2. **ci/lint** - Linting and format checks for Python, TypeScript and Markdown
3. **ci/codereview** - Automated AI code review
4. **ci/test-backend** - Backend integration tests using docker-compose
5. **ci/test-frontend** - Frontend Vitest suite on Node, no backing services
6. **ci/sonarqube** - Code quality analysis using the coverage from both test jobs
7. **ci/scan** - Trivy and Checkov security scans

See [Continuous Integration](ci.md) for what each check does.

**Note:** All CI checks are advisory. Code merged to `main` should have passing CI checks from the PR.

---

## Deployment Workflows

Deploy workflows are not included in this repository, and no environment is deployed from it. The Kubernetes manifests under `lib/kube/` define the preview and production environments described above. To deploy an application created from this template, add workflows that call the `build` and `deploy` actions from [github-ci](https://github.com/jalantechnologies/github-ci). The manifests need the deploy action's `deploy_tag`, `deploy_digest` and `node_pool` inputs. An empty `node_pool` makes them invalid.

When a preview is removed with the github-ci cleanup workflow, `lib/kube/scripts/post-clean.sh` also deletes its priority classes, TLS certificate and TLS secret. The permanent preview adds one priority class per deployment and nothing deletes them: older ReplicaSets name them, so a rollback needs them.

### PR Automation Workflows

- **pr-labeler** - Auto-labels PRs based on semantic title prefix (`feat:`, `fix:`, `docs:`, etc.)
