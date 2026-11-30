#!/bin/sh
# Local demo only: keeps the seeded riders "on duty" by refreshing heartbeats.
DB="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
while true; do
  psql "$DB" -qc "update presence set heartbeat_at = now() where user_id::text like '00000000-0000-4000-8000-%'"
  sleep 30
done
