#!/usr/bin/env bash
set -euo pipefail
# При преждевременном EOF Bash может завершиться успешно до проверки контейнеров.
trap 'code=$?; if (( code == 0 )); then echo "Деплой прерван" >&2; exit 1; fi' EXIT
umask 077
export IMAGE="${1:?}"
compose=(docker compose --env-file "${2:?}" -f "${3:?}")

# SSH передаёт сам сценарий через stdin. Docker не должен читать оставшиеся команды.
"${compose[@]}" up -d --wait --wait-timeout 120 redis </dev/null
"${compose[@]}" run --rm --no-deps -T --interactive=false api \
  node node_modules/prisma/build/index.js migrate deploy --config prisma7.config.ts </dev/null
"${compose[@]}" up -d --pull missing --wait --wait-timeout 120 </dev/null

expected=$(docker image inspect --format '{{.Id}}' "$IMAGE")
for service in redis api web worker; do
  id=$("${compose[@]}" ps -q "$service")
  if [[ -z "$id" ]]; then
    echo "Не найден запущенный контейнер $service" >&2
    exit 1
  fi
  status=$(docker inspect --format '{{.State.Status}}' "$id")
  if [[ "$status" != running ]]; then
    echo "$service не запущен ($status)" >&2
    exit 1
  fi
  if [[ "$service" != redis ]]; then
    actual=$(docker inspect --format '{{.Image}}' "$id")
    if [[ "$actual" != "$expected" ]]; then
      echo "$service использует $actual вместо $IMAGE ($expected)" >&2
      exit 1
    fi
  fi
done

printf 'IMAGE=%s\n' "$IMAGE" > deployed.env.next
mv deployed.env.next deployed.env
trap - EXIT
echo "Деплой $IMAGE завершён"
