#!/usr/bin/env bash
# Publishes the committed state: builds dist/ and asks the daemon on the host, which answers in .create-build.result.
cd "$(dirname "$0")/.." || exit 1
if [ -n "$(git status --porcelain)" ]; then echo "Erst alles committen, sonst stimmt die Buildnummer nicht."; exit 1; fi
npx vite build --logLevel error || exit 1
rm -f .create-build.result
touch .create-build
for _ in $(seq 1 90); do [ -e .create-build ] || break; sleep 2; done
if [ -e .create-build ]; then rm -f .create-build; echo "Keine Antwort nach 3 Minuten. Läuft der Daemon auf dem Host?"; exit 1; fi
result=$(cat .create-build.result 2>/dev/null)
echo "Build $(git rev-list --count HEAD): ${result:-kein Ergebnis}"
[ "$result" = "exit 0" ]
