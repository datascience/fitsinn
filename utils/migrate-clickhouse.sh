#!/bin/sh
# Run from the repository root after stopping the old stack, before the first up.
set -eu

fail() {
    echo "$1" >&2
    exit 1
}

source_volume=${1:-}
if [ -z "$source_volume" ]; then
    container=$(docker compose ps -aq db-docker)
    [ -n "$container" ] || fail "No db-docker container found. Specify the old Docker volume name."
    source_volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/clickhouse"}}{{.Name}}{{end}}{{end}}' "$container")
fi

[ -n "$source_volume" ] || fail "No ClickHouse data volume found."
label=$(docker volume inspect --format '{{index .Labels "com.docker.compose.volume"}}' "$source_volume")
if [ "$label" = clickhouse-data ]; then
    echo "ClickHouse already uses $source_volume."
    exit 0
fi

writers=$(docker ps -q --filter "volume=$source_volume")
[ -z "$writers" ] || fail "Stop the containers using $source_volume before migrating."

echo "Copying from $source_volume (read-only). Keep this volume until you verify your collections."
# Compose selects the project-scoped destination and creates it with its normal labels.
docker compose run --rm --no-deps -T --user 0:0 --entrypoint /bin/sh \
    -v "$source_volume:/source:ro" db-docker -ec '
    target=/var/lib/clickhouse
    if [ ! -d /source/metadata ] || [ ! -d /source/data ]; then
        echo "Source does not look like a ClickHouse data directory." >&2
        exit 1
    fi
    contents=$(ls -A "$target")
    if [ -n "$contents" ]; then
        echo "Destination is not empty. Refusing to overwrite it." >&2
        exit 1
    fi
    cp -a /source/. "$target/"
    diff -qr --no-dereference /source "$target"
'
echo "Copy verified. Start the stack with docker compose up -d."
