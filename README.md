# Shortcut Editor

Plugin für [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader), mit dem sich **Programm** und
**Startverzeichnis** von manuell zu Steam hinzugefügten Apps direkt im Game Mode ändern lassen.

## Bedienung

1. Schnellzugriff (`…`) → Decky → **Shortcut Editor** öffnen und eine App auswählen.
2. Programm und Startverzeichnis eintippen oder über **Durchsuchen** auswählen.
3. **Speichern**. Die Änderung gilt ab dem nächsten Start der App.

- Lag das Startverzeichnis bisher im Ordner des Programms (oder war es leer), wird es beim Auswählen eines neuen
  Programms automatisch mitgeändert.
- Nicht gefundene Pfade werden gemeldet, lassen sich aber trotzdem speichern (z. B. bei nicht eingelegter SD-Karte).
- Versteckte Ordner wie `~/.local` erscheinen in der Dateiauswahl erst über deren Schalter für versteckte Dateien.
- Startoptionen und Proton-Einstellungen werden vom Plugin nicht geschrieben.

## Installation

1. [decky-shortcut-editor-0.1.0.zip](https://github.com/Presswerk65/decky-shortcut-editor/raw/main/release/decky-shortcut-editor-0.1.0.zip)
   herunterladen und auf das Gerät kopieren.
2. In den Decky-Einstellungen den Entwicklermodus aktivieren.
3. Im Reiter „Entwickler“ das Plugin aus der ZIP-Datei installieren.

## Entwicklung

Benötigt Node.js ab 22.18, pnpm und Python 3.

```sh
pnpm install
pnpm test
pnpm run typecheck
pnpm run package   # creates out/decky-shortcut-editor-<version>.zip
```
