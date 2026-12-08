#!/usr/bin/env bash
# Sourced by github-ci's clean.sh, which has no KUBE_DEPLOY_ID: do not `exit` or change shell options.

if [ -n "${KUBE_APP:-}" ]; then
  kubectl get priorityclass -o name \
    | { grep "/${KUBE_APP}-[0-9][0-9]*-priority$" || true; } \
    | xargs -r kubectl delete --ignore-not-found
fi
