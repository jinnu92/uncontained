#!/bin/sh
# Real-engine check (step 2): frontend must be blocked from Redis, api must still reach it.
set -eu
if kubectl -n shop exec deploy/frontend -- nc -z -w 3 redis.data 6379 2>/dev/null; then
  echo "frontend can still reach redis"; exit 1
fi
kubectl -n shop exec deploy/api -- nc -z -w 3 redis.data 6379 || { echo "api can no longer reach redis"; exit 1; }
echo "fix verified"
