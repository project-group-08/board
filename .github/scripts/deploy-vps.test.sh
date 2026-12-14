#!/usr/bin/env bash
set -euo pipefail
script="$PWD/.github/scripts/deploy-vps.sh"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"

# Подмена Docker позволяет проверить чтение stdin без доступа к VPS и базе.
docker() {
  case "$1" in
    compose)
      shift 5
      case "$1" in
        run)
          while IFS= read -r line; do :; done
          [[ "$scenario" != migration-error ]] || return 1
          : > migrated ;;
        up)
          if [[ "${!#}" != redis ]]; then
            test -f migrated || return 1
            : > started
          fi ;;
        ps)
          test -f started || return 1
          if [[ "$scenario" != missing-worker || "$3" != worker ]]; then
            echo "$3"
          fi ;;
        *) return 2 ;;
      esac ;;
    image) echo new ;;
    inspect)
      if [[ "$3" == '{{.State.Status}}' ]]; then
        if [[ "$scenario:$4" == restarting:redis ]]; then echo restarting; else echo running; fi
      elif [[ "$4" == redis || "$scenario:$4" == stale:api ]]; then
        echo old
      else
        echo new
      fi ;;
    *) return 2 ;;
  esac
}
export -f docker
export scenario
for scenario in success migration-error missing-worker restarting stale; do
  echo "Testing $scenario"
  mkdir "$scenario"
  (
    cd "$scenario"
    echo IMAGE=previous > deployed.env
    if cat "$script" | bash -s -- board:test production.env compose.vps.yml; then
      [[ "$scenario" == success && $(<deployed.env) == IMAGE=board:test ]]
    else
      [[ "$scenario" != success && $(<deployed.env) == IMAGE=previous ]]
    fi
  )
done
