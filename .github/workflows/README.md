## Configuring Cloud Provider for Deploy Workflows

The deploy and cleanup workflows run on **DigitalOcean** as committed. The [github-ci](https://github.com/jalantechnologies/github-ci) building blocks they use also accept **AWS** credentials.

---

### Workflow Files

| File                    | When it runs                                | What it does                  |
| ----------------------- | ------------------------------------------- | ----------------------------- |
| `cd.yml`                | Pull request opened or updated, not a draft | Deploys the preview           |
| `production.yml`        | Push to `main`, except version bump commits | Deploys production            |
| `permanent_preview.yml` | Push to `main`, except version bump commits | Deploys the permanent preview |
| `clean.yml`             | Pull request closed                         | Removes the preview           |

---

### How the Cloud Provider Is Selected

`cd.yml`, `production.yml` and `permanent_preview.yml` use the github-ci `deploy` action. It has no provider switch: it connects to whichever cloud it is given credentials for.

`clean.yml` calls the github-ci cleanup workflow, which takes a `hosting_provider` input (`DIGITAL_OCEAN` or `AWS`, case-sensitive) from the `HOSTING_PROVIDER` repository variable. It already passes the credential inputs for both providers.

#### DigitalOcean

```yaml
do_access_token: ${{ secrets.DO_ACCESS_TOKEN }}
do_cluster_id: ${{ vars.DO_CLUSTER_ID }}
```

#### AWS

```yaml
aws_access_key_id: ${{ secrets.AWS_ACCESS_KEY_ID }}
aws_secret_access_key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
aws_cluster_name: ${{ vars.AWS_CLUSTER_NAME }}
aws_region: ${{ vars.AWS_REGION }}
```

---

### Switching to AWS

1. In `cd.yml`, `production.yml` and `permanent_preview.yml`, replace the two `do_*` inputs of the deploy step with the four `aws_*` inputs.
2. Set the `HOSTING_PROVIDER` variable to `AWS`.
3. Add the secrets and variables under **Settings → Secrets and variables → Actions**, and remove `DO_ACCESS_TOKEN` and `DO_CLUSTER_ID` so cleanup does not try to connect to DigitalOcean.
4. Update the manifests under `lib/kube/`. Their node affinity uses the DigitalOcean node pool label `doks.digitalocean.com/node-pool`.
