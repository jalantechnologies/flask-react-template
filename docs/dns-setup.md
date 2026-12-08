# DNS Setup Guide

This guide explains how to configure DNS records for your cluster deployment to enable SSL certificates and proper routing.

## Why DNS Setup is Required

When you deploy to a Kubernetes cluster, cert-manager needs to verify domain ownership via ACME HTTP-01 challenges. Without proper DNS records pointing to your cluster's ingress LoadBalancer, SSL certificates will fail to issue and your application will show certificate errors in browsers.

## Required DNS Records

Create these A records, all pointing to your **nginx ingress LoadBalancer IP**. They are the hostnames this repository deploys to:

| Record Name                                                         | Type | Purpose                             |
| ------------------------------------------------------------------- | ---- | ----------------------------------- |
| `flask-react-template.platform.btr.group`                           | A    | Production                          |
| `workers-dashboard.flask-react-template.platform.btr.group`         | A    | Production workers dashboard        |
| `preview.flask-react-template.platform.btr.group`                   | A    | Permanent preview                   |
| `preview.workers-dashboard.flask-react-template.platform.btr.group` | A    | Permanent preview workers dashboard |
| `*.preview.platform.btr.group`                                      | A    | Per-PR previews                     |
| `*.workers-dashboard.preview.platform.btr.group`                    | A    | Per-PR preview workers dashboards   |

## Where the Hostnames Come From

The web hostname is the `app_hostname` input in `cd.yml`, `production.yml` and `permanent_preview.yml`. For per-PR previews it is `<hash>.preview.platform.btr.group`, where `<hash>` is generated from the pull request number.

The [github-ci deploy script](https://github.com/jalantechnologies/github-ci/blob/main/lib/kube/deploy.sh) derives the workers dashboard hostname from it:

- If the hostname contains `preview`, `workers-dashboard` is inserted after the first label (`preview.<rest>` becomes `preview.workers-dashboard.<rest>`).
- Otherwise `workers-dashboard.` is added in front.

If you change `app_hostname` for your own application, change the records to match.

> **Important:** A wildcard record (`*.preview.<domain>`) does NOT cover the name itself (`preview.<domain>`). Add every name you deploy to.

## How to Find Your LoadBalancer IP

### Option 1: kubectl get service

```bash
kubectl get svc -A | grep LoadBalancer
```

Look for the `EXTERNAL-IP` of the nginx ingress controller service. Its namespace depends on how the controller was installed, for example `ingress-nginx` or `default`.

### Option 2: kubectl get ingress

```bash
kubectl get ingress -A
```

Check the `ADDRESS` column for any ingress resource.

### Option 3: DigitalOcean Console

1. Go to **Networking → Load Balancers**
2. Find the load balancer created by your cluster
3. Copy the IP address

## Verifying DNS Propagation

After adding DNS records, verify they're resolving correctly:

```bash
# Check production
dig +short flask-react-template.platform.btr.group

# Check permanent preview
dig +short preview.flask-react-template.platform.btr.group

# Check the per-PR wildcards (any label works)
dig +short test.preview.platform.btr.group
dig +short test.workers-dashboard.preview.platform.btr.group
```

All should return your LoadBalancer IP.

## Verifying Certificate Issuance

After DNS is configured, check that certificates are being issued:

```bash
# Check certificate status
kubectl get certificate -A

# Check for pending challenges
kubectl get challenges -A

# View cert-manager logs if issues persist
kubectl logs -n cert-manager -l app=cert-manager
```

Certificates should move from `Pending` to `Ready` within a few minutes.

## Troubleshooting

### Certificates Stuck in Pending

**Symptoms:**

- `kubectl get certificate` shows `Ready: False`
- Browser shows `NET::ERR_CERT_AUTHORITY_INVALID`
- nginx serves self-signed fallback certificate

**Solutions:**

1. **Verify DNS records are correct:**

   ```bash
   dig +short <your-domain>
   ```

   Should return your LoadBalancer IP.

2. **Check ACME challenges:**

   ```bash
   kubectl get challenges -A
   kubectl describe challenge <challenge-name> -n <namespace>
   ```

3. **Restart CoreDNS (if DNS was just added):**

   ```bash
   kubectl rollout restart deployment coredns -n kube-system
   ```

4. **Check cert-manager logs:**
   ```bash
   kubectl logs -n cert-manager -l app=cert-manager --tail=100
   ```

### DNS Not Propagating

- DNS changes can take 5-60 minutes to propagate globally
- Use `dig @8.8.8.8 <domain>` to check Google's DNS
- Clear local DNS cache: `sudo systemd-resolve --flush-caches` (Linux) or `sudo dscacheutil -flushcache` (macOS)

### Wrong LoadBalancer IP

If you recreated your cluster or ingress controller, the LoadBalancer IP may have changed. Update all DNS records with the new IP.

## When to Set Up DNS

DNS records should be configured:

1. **Before first deployment** - to avoid certificate errors
2. **After cluster creation** - once the ingress LoadBalancer is provisioned
3. **After cluster recreation** - if LoadBalancer IP changes

## Related Documentation

- [Deployment Guide](deployment.md)
- [Configuration](configuration.md)
- [cert-manager Documentation](https://cert-manager.io/docs/)
