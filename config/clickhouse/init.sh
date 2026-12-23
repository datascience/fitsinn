#!/bin/sh
set -eu

attempt=0
until clickhouse-client --host db-docker -q 'SELECT 1' >/dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 60 ]; then
        echo "ClickHouse did not become ready within 60 attempts" >&2
        exit 1
    fi
    sleep 1
done

# Initialize a fresh installation without restoring a deliberately removed dataset.
initialize=$(clickhouse-client --host db-docker -q "
    SELECT count() = 0 OR countIf(name = 'current') > 0 FROM system.databases
    WHERE name NOT IN ('system', 'information_schema', 'INFORMATION_SCHEMA', 'default')")
if [ "$initialize" = 1 ]; then
    clickhouse-client --host db-docker --queries-file /var/clickhouse/initdb.sql
fi
