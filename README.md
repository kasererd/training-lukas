# Trainings-App

Trainingsprogramm für zu Hause als App fürs Android-Handy (Chrome). Sie funktioniert ohne Internet und speichert alles nur auf dem Handy.

**Stand:** Meilenstein 5. Alle geplanten Funktionen sind enthalten: Starttest, die Einheiten A, B und C, Kurzversion, Fortsetzen, Animationen, Verlauf und Sicherung.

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

## Verlauf

Unter **Verlauf** stehen der Monatskalender, die Einheiten des Monats, der Fortschritt je Übung mit Bestwerten und der Testvergleich. Eine Einheit antippen, um falsche Werte zu ändern oder sie zu löschen.

## Datensicherung

Die Trainingsdaten liegen nur auf dem Handy. Wer die Chrome-Daten löscht oder die App deinstalliert, verliert sie. Deshalb regelmäßig sichern; nach 6 Einheiten ohne Sicherung erinnert die Startseite daran.

- **Sichern:** **Einstellungen**, **Sicherung erstellen**. Die Datei an einem anderen Ort ablegen, zum Beispiel per Mail an sich selbst. Bietet das Handy kein Teilen an, liegt sie im Ordner „Downloads“.
- **Einspielen:** **Einstellungen**, **Sicherung einspielen**, Datei wählen und **Ersetzen** tippen. Der bisherige Stand wird vorher als Datei gespeichert und dann vollständig ersetzt.

## Eigene Kopie veröffentlichen

1. Öffentliches Repository auf GitHub anlegen und den Code auf `main` hochladen.
2. Heißt es nicht `training-lukas`, den Namen in `vite.config.ts` (`base`), `playwright.config.ts` und den Tests anpassen.
3. Auf GitHub unter **Settings**, **Pages** als Quelle **GitHub Actions** wählen.

## Für Entwickler

Node.js 26. `npm ci`, danach `npm run dev` (Entwicklung), `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` (braucht einen fertigen Build; lokal mit Microsoft Edge).

Fremde Bestandteile: [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
