#!/bin/sh
# Real-engine check (step 2): passes when container "web" runs with least privilege.
set -eu
c=web
caps_drop=$(docker inspect --format '{{json .HostConfig.CapDrop}}' "$c")
caps_add=$(docker inspect --format '{{json .HostConfig.CapAdd}}' "$c")
opts=$(docker inspect --format '{{json .HostConfig.SecurityOpt}}' "$c")
echo "$caps_drop" | grep -qi '"ALL"' || { echo "capabilities: drop ALL first"; exit 1; }
# nginx needs CHOWN, SETUID and SETGID for its master process, and NET_BIND_SERVICE for port 80. Nothing else.
extra=$(echo "$caps_add" | tr -d '[]"' | tr ',' '\n' | sed -e 's/^CAP_//' -e '/^$/d' | grep -vxE 'null|CHOWN|SETUID|SETGID|NET_BIND_SERVICE' || true)
[ -z "$extra" ] || { echo "capabilities: not needed by nginx: $extra"; exit 1; }
[ "$(docker inspect --format '{{.State.Running}}' "$c")" = true ] || { echo "web is not running: check docker logs web"; exit 1; }
echo "$opts" | grep -q 'unconfined' && { echo "seccomp/AppArmor must not be unconfined"; exit 1; }
echo "$opts" | grep -q 'no-new-privileges' || { echo "set no-new-privileges"; exit 1; }
echo "fix verified"
