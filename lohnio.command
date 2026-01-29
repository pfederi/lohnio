#!/bin/bash
# Lohnio starten (Port 9999) und Browser öffnen.
# Bei EPERM/uv_cwd: Systemeinstellungen > Datenschutz > Vollzugriff auf Datenträger > Terminal hinzufügen.

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
# Homebrew und nvm zuerst, damit Node 20+ genutzt wird (nicht /usr/local Node 18)
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" && nvm use default

echo "Starte Lohnio..."
cd "$PROJECT_DIR" || { echo "Fehler: Konnte nicht in $PROJECT_DIR wechseln."; exit 1; }
npm run dev &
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
