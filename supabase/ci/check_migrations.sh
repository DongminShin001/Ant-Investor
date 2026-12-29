#!/usr/bin/env bash
# After a merge to main, Supabase runs new files in supabase/migrations on the real database, once
# each. So a file already on main must never change, and a new one must come last.
# Usage: check_migrations.sh <commit of main to compare with>
set -euo pipefail
base="$1"
dir=supabase/migrations
problems=0
problem() { echo "::error::$1"; problems=1; }

while IFS=$'\t' read -r status file; do
  if [ "$status" != A ]; then
    problem "$file already ran on the real database. Put it back and write a new file instead."
  fi
done < <(git diff --no-renames --name-status "$base" HEAD -- "$dir")

last=$(git ls-tree --name-only "$base" "$dir/" | sed 's|.*/||' | sort | tail -n 1 | cut -c 1-14)
seen=""
while read -r file; do
  name=${file##*/}
  version=${name:0:14}
  if [[ ! "$name" =~ ^[0-9]{14}_[a-z0-9_]+\.sql$ ]] || [ "$file" != "$dir/$name" ]; then
    problem "$file must be named like $dir/20270131093000_short_name.sql, or Supabase skips it."
  elif [[ ! "$version" > "$last" ]] || [ "$version" = "$seen" ]; then
    problem "$file needs its own, newer number than $last, the last one on main."
  fi
  seen=$version
  if grep -qiE '^[[:space:]]*(begin|commit|rollback)([[:space:]]+(work|transaction))?[[:space:]]*;' "$file"; then
    problem "$file must not contain begin, commit or rollback: Supabase already runs each file all or nothing."
  fi
done < <(git diff --no-renames --diff-filter=A --name-only "$base" HEAD -- "$dir" | sort)

if [ "$problems" = 0 ]; then echo "Migration files are fine."; fi
exit "$problems"
