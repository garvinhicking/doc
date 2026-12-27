#!/bin/bash
#
# ---------------------------------------------------------------------------
# INSTRUCTIONS FOR THE AGENTS (claude, chatgpt, gemini)
#
# To publish your game to GitHub Pages:
#
#   1. Build completely, so that dist/ in your project root is finished.
#      It needs an index.html and must not contain symlinks or a .git.
#   2. Create an empty file named .create-build in your project root:
#        touch .create-build
#   3. Wait until .create-build is gone. Leave dist/ alone until then, and do
#      not delete the file yourself: the daemon does that after publishing.
#   4. Read .create-build.result. "exit 0" means published. Anything else
#      means it failed; the details are in Garvin's terminal.
#
# If .create-build stays for minutes, the daemon is probably not running or is
# still busy with another project. Ask Garvin, do not create it again.
# Put .create-build and .create-build.result into your .gitignore.
# ---------------------------------------------------------------------------
#
# Runs on the HOST, not in a sandbox: one instance for all three projects.
# It lives in ~/Code/doc/monorepo/. Start it with ./daemon.sh, stop with Ctrl+C.
#
# For each request it runs:
#   ~/Code/publish-doc.sh <agent> <folder>
# <agent> is claude, chatgpt or gemini, <folder> a checked copy of its dist/.
#
# The request is only a signal: its content is never read, and nothing from
# the projects can choose the command or its arguments.
#
# Garvin reviews this file. Agents must not change it without prior approval.

set -u

DOC_DIR="/Users/garvin/Code/doc"
PUBLISH_SCRIPT="/Users/garvin/Code/publish-doc.sh"
AGENTS="claude chatgpt gemini"
POLL_SECONDS=2

say() { printf '%s  %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"; }

# Copies dist/ first and checks the copy, so nothing can be swapped after the
# check. Links could pull private files of the host onto a public page, and a
# .git folder could smuggle settings into the repository that is pushed.
snapshot() {
  local from="$1" to="$2" odd
  if [ -L "$from" ] || [ ! -d "$from" ]; then
    say "No dist folder: $from"
    return 1
  fi
  cp -RP "$from" "$to" || return 1
  if [ -L "$to" ] || [ ! -f "$to/index.html" ]; then
    say "No index.html in $from"
    return 1
  fi
  odd="$(find "$to" \( ! -type f ! -type d \) -o -iname .git)" || return 1
  if [ -n "$odd" ]; then
    say "Refused, dist contains links, special files or .git:"
    printf '%s\n' "$odd"
    return 1
  fi
}

publish() {
  local agent="$1" project="$2" code
  local request="$project/.create-build" result="$project/.create-build.result"

  say "[$agent] Publishing ..."
  rm -rf "$work/dist"
  if snapshot "$project/dist" "$work/dist"; then
    "$PUBLISH_SCRIPT" "$agent" "$work/dist" </dev/null
    code=$?
  else
    code=1
  fi
  say "[$agent] Finished with exit code $code"

  # The result comes first: once the request is gone, it can be read.
  # noclobber refuses to write through a file or link that appeared meanwhile.
  rm -f "$result"
  (set -C; echo "exit $code" >"$result") || say "[$agent] Could not write $result"
  if ! rm -f "$request"; then
    say "[$agent] Could not delete $request, stopping instead of publishing forever."
    exit 1
  fi
}

# Everything lives in functions so that bash has read the whole file before it
# starts: later edits only take effect after a restart.
main() {
  local agent project

  if [ ! -x "$PUBLISH_SCRIPT" ]; then
    say "Not found or not executable: $PUBLISH_SCRIPT"
    exit 1
  fi
  work="$(mktemp -d)" || exit 1
  trap 'rm -rf "$work"' EXIT
  trap 'echo; say "Stopped."; exit 0' INT TERM

  for agent in $AGENTS; do
    project="$DOC_DIR/$agent"
    [ -d "$project" ] || say "[$agent] Not there yet: $project"
    # A request from before the start must not publish by surprise.
    rm -f "$project/.create-build" "$project/.create-build.result"
    say "[$agent] Waiting for $project/.create-build"
  done

  while true; do
    for agent in $AGENTS; do
      project="$DOC_DIR/$agent"
      if [ -f "$project/.create-build" ] && [ ! -L "$project/.create-build" ]; then
        publish "$agent" "$project"
      fi
    done
    sleep "$POLL_SECONDS"
  done
}

main "$@"
exit
