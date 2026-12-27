#!/usr/bin/env bash
# Runs every independent check at the same time and reports each result.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
names=(types types-core unit smoke)
npx tsc -p tsconfig.json >"$out/types" 2>&1 & pids[0]=$!
npx tsc -p src/core/tsconfig.json >"$out/types-core" 2>&1 & pids[1]=$!
npx vitest run >"$out/unit" 2>&1 & pids[2]=$!
{ npx vite build --logLevel error && node scripts/smoke.mjs; } >"$out/smoke" 2>&1 & pids[3]=$!
fail=0
for i in "${!names[@]}"; do
  if wait "${pids[$i]}"; then echo "OK   ${names[$i]}"; else echo "FAIL ${names[$i]}"; fail=1; cat "$out/${names[$i]}"; fi
done
tail -6 "$out/unit"
exit $fail
