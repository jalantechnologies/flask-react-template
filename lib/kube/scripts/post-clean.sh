#!/usr/bin/env bash

if [ -n "${KUBE_APP:-}" ]; then
  priority_classes="$(kubectl get priorityclass -o name)"
  printf '%s\n' "$priority_classes" \
    | { grep "/${KUBE_APP}-[0-9][0-9]*-priority$" || true; } \
    | xargs -r kubectl delete --ignore-not-found

  if [ -n "${KUBE_NS:-}" ]; then
    kubectl delete certificate "${KUBE_APP}-cert-key" -n "$KUBE_NS" --ignore-not-found
    kubectl delete secret "${KUBE_APP}-cert-key" -n "$KUBE_NS" --ignore-not-found
  fi
fi
