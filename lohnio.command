#!/bin/bash
# Doppelklick: Startet Lohnio (Port 9999) und öffnet den Browser.
# Terminal offen lassen – Beenden mit Ctrl+C.

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
# Server aus $HOME starten (vermeidet EPERM in Dropbox)
(cd "$HOME" && npm --prefix "$PROJECT_DIR" run dev) &
echo "Starte Lohnio..."
# Warten bis Server antwortet (max. 30 s)
for i in {1..30}; do
  if curl -s -o /dev/null -w "%{http_code}" "http://localhost:9999" 2>/dev/null | grep -q "200\|301\|302"; then
    echo "Server bereit."
    break
  fi
  sleep 1
done
open "http://localhost:9999"
echo "Browser geöffnet. Zum Beenden: Ctrl+C"
wait
