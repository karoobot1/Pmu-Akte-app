# PMU Akte+ – App-Hülle

Diese Ablage enthält nur die Hülle der App für iOS (später auch Android).
Die App selbst ist die Website https://pmu-akte.com, die in der Hülle geladen wird.
Änderungen an der Website erscheinen deshalb sofort auch in der App.

- `capacitor.config.json` – Name, Kennung und Adresse der App
- `www/` – Platzhalter und die Seite «Keine Verbindung»
- `scripts/ios-vorbereiten.mjs` – erzeugt das iOS-Projekt (Icon, Startbildschirm, Berechtigungstexte)
- `.github/workflows/ios.yml` – baut die App in der Cloud und lädt sie auf Wunsch zu App Store Connect

Hier liegen keine Passwörter und keine Kundendaten. Die Zugangsschlüssel für Apple
stehen ausschliesslich in den geschützten «Secrets» dieser Ablage.
