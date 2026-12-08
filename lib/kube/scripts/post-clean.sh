#!/usr/bin/env bash
# Sourced by github-ci's clean.sh, which has no KUBE_DEPLOY_ID: do not `exit` or change shell options.

if [ -n "${KUBE_APP:-}" ]; then
  # A pipeline hides a failed listing, so list first and let clean.sh's `set -e` stop on it.
  priority_classes="$(kubectl get priorityclass -o name)"
  printf '%s\n' "$priority_classes" \
    | { grep "/${KUBE_APP}-[0-9][0-9]*-priority$" || true; } \
    | xargs -r kubectl delete --ignore-not-found

  if [ -n "${KUBE_NS:-}" ]; then
    # cert-manager keeps the TLS secret after the ingress is gone. The certificate goes first so it
    # cannot issue the secret again.
    kubectl delete certificate "${KUBE_APP}-cert-key" -n "$KUBE_NS" --ignore-not-found
    kubectl delete secret "${KUBE_APP}-cert-key" -n "$KUBE_NS" --ignore-not-found
  fi
fi
