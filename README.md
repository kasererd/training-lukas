# Trainings-App

Trainingsprogramm für zu Hause als App fürs Android-Handy (Chrome). Sie funktioniert ohne Internet und speichert alles nur auf dem Handy.

**Stand:** Meilenstein 3. Starttest, die Einheiten A, B und C, Kurzversion und Fortsetzen funktionieren. Animiert ist bisher nur das Rudern an den Ringen, die anderen Übungen zeigen einen Platzhalter. Verlauf und Sicherung folgen mit Meilenstein 5.

## App am Handy installieren

1. Am Handy in Chrome diese Adresse öffnen: https://kasererd.github.io/training-lukas/
2. Kurz warten, bis die Seite ganz geladen ist.
3. Oben rechts auf die drei Punkte tippen, dann **App installieren** oder **Zum Startbildschirm hinzufügen** wählen.
4. Prüfen: Flugmodus einschalten, die App vom Startbildschirm öffnen. Sie muss normal starten.

## Trainieren

1. Beim ersten Mal die Hinweise lesen und **Verstanden** tippen.
2. **Starttest starten** oder, wenn die Werte schon bekannt sind, **Werte sind schon bekannt**. Daraus ergeben sich die Startstufen.
3. Auf der Startseite **Starten** tippen. Nach dem Aufwärmen nach jedem Satz **Satz fertig** tippen: Die Pause läuft sofort, dabei die geschafften Wiederholungen eintragen.
4. Jeder Satz wird sofort gespeichert. Wird die App geschlossen, zeigt die Startseite **Fortsetzen**.

## Ton neben Musik prüfen

1. In einer Musik-App ein Lied starten.
2. In der Trainings-App unter **Einstellungen** auf **Ton testen** tippen.
3. Zu hören sind: ein Ton bei der Hälfte, drei kurze Töne in den letzten 3 Sekunden, ein längerer, höherer Ton am Ende. Die Musik soll dabei weiterlaufen.

## Neue Version

Die App lädt neue Versionen im Hintergrund und zeigt dann „Neue Version verfügbar“. Erst beim Tippen auf **Aktualisieren** wird sie gewechselt.

## Datensicherung

Die Trainingsdaten liegen nur auf dem Handy. Sichern lassen sie sich erst mit Meilenstein 5. Bis dahin die Chrome-Daten nicht löschen und die App nicht deinstallieren, sonst sind sie weg.

## Eigene Kopie veröffentlichen

1. Öffentliches Repository auf GitHub anlegen und den Code auf `main` hochladen.
2. Heißt es nicht `training-lukas`, den Namen in `vite.config.ts` (`base`), `playwright.config.ts` und den Tests anpassen.
3. Auf GitHub unter **Settings**, **Pages** als Quelle **GitHub Actions** wählen.

## Für Entwickler

Node.js 26. `npm ci`, danach `npm run dev` (Entwicklung), `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` (braucht einen fertigen Build; lokal mit Microsoft Edge).

Fremde Bestandteile: [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
