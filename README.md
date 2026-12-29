# Trainings-App

Trainingsprogramm für zu Hause als App fürs Android-Handy (Chrome). Sie funktioniert ohne Internet und speichert alles nur auf dem Handy.

**Stand:** Meilenstein 2. Zu sehen ist weiterhin nur die Musterübung (Rudern an den Ringen). Alle Übungen, Trainingsregeln und das Speichern sind im Hintergrund fertig, die Bildschirme dafür folgen mit Meilenstein 3.

## App am Handy installieren

1. Am Handy in Chrome diese Adresse öffnen: https://kasererd.github.io/training-lukas/
2. Kurz warten, bis die Seite ganz geladen ist.
3. Oben rechts auf die drei Punkte tippen, dann **App installieren** oder **Zum Startbildschirm hinzufügen** wählen.
4. Prüfen: Flugmodus einschalten, die App vom Startbildschirm öffnen. Sie muss normal starten.

## Ton neben Musik prüfen

1. In einer Musik-App ein Lied starten.
2. Die Trainings-App öffnen, **10 s** wählen und **Countdown starten** tippen.
3. Zu hören sind: ein Ton bei der Hälfte, drei kurze Töne in den letzten 3 Sekunden, ein längerer, höherer Ton am Ende. Die Musik soll dabei weiterlaufen.

## Neue Version

Die App lädt neue Versionen im Hintergrund und zeigt dann „Neue Version verfügbar“. Erst beim Tippen auf **Aktualisieren** wird sie gewechselt.

## Datensicherung

Trainingsdaten gibt es noch nicht. Sobald sie gespeichert werden, gilt: Vor einem Handywechsel oder dem Löschen der Chrome-Daten eine Sicherung erstellen.

## Eigene Kopie veröffentlichen

1. Öffentliches Repository auf GitHub anlegen und den Code auf `main` hochladen.
2. Heißt es nicht `training-lukas`, den Namen in `vite.config.ts` (`base`), `playwright.config.ts` und den Tests anpassen.
3. Auf GitHub unter **Settings**, **Pages** als Quelle **GitHub Actions** wählen.

## Für Entwickler

Node.js 26. `npm ci`, danach `npm run dev` (Entwicklung), `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` (braucht einen fertigen Build; lokal mit Microsoft Edge).

Fremde Bestandteile: [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
