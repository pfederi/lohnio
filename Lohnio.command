#!/bin/bash
# Doppelklick: Startet den Lohnio-Server und öffnet den Browser.
# Das Terminal bleibt offen – zum Beenden Server mit Ctrl+C stoppen oder Fenster schliessen.

cd "$(dirname "$0")"

echo "Starte Lohnio..."
npm run dev &
SERVER_PID=$!

# Warten bis der Server bereit ist
echo "Warte auf Server..."
sleep 6
open "http://localhost:9999"

echo ""
echo "Browser geöffnet. Server läuft – Fenster nicht schliessen."
echo "Zum Beenden: Ctrl+C oder Fenster schliessen."
wait $SERVER_PID
