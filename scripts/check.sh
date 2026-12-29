#!/usr/bin/env bash
# Runs every independent check at the same time and reports each result with its seconds.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
names=(); pids=()
run() { local name=$1; shift; names+=("$name"); { SECONDS=0; "$@" >"$out/$name" 2>&1; local code=$?; echo "$SECONDS" >"$out/$name.s"; exit $code; } & pids+=($!); }
run types npx tsc -p tsconfig.json
run types-core npx tsc -p src/core/tsconfig.json
run unit npx vitest run
if npx vite build --logLevel error >"$out/build" 2>&1; then
  # Eight pages in all; more keep each other from starting in time.
  for i in 1 2 3 4; do run "smoke-$i" env PART="$i/4" JOBS=2 node scripts/smoke.mjs; done
else echo "FAIL build"; cat "$out/build"; failed=1; fi
fail=${failed:-0}
for i in "${!names[@]}"; do
  n=${names[$i]}
  if wait "${pids[$i]}"; then echo "OK   $n ($(cat "$out/$n.s") s)"; else echo "FAIL $n"; fail=1; cat "$out/$n"; fi
done
tail -6 "$out/unit"
exit $fail
