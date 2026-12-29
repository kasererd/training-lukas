# Trainings-App (offline, Android)

Verbindliche Vorgabe ist `local/plan.md` (nicht in Git, weil sie Persönliches enthält). Trainingsinhalte nie eigenmächtig ändern, bei Unklarheit fragen. Allgemeine Regeln: `..\..\CLAUDE.md`.

# Befehle
- Node liegt in `C:\Program Files\nodejs`. Fehlt `npm` im Pfad: in PowerShell `$env:Path = "$env:ProgramFiles\nodejs;$env:Path"`, in Git Bash `export PATH="/c/Program Files/nodejs:$PATH"`.
- Prüfbefehle (für `verifier`), im Projektordner: `npm run typecheck`, `npm test` und `npm run build` (gleichzeitig möglich), danach `npm run e2e` (prüft `dist/`). Exit 0 = bestanden.

# Konventionen
- Das Repository ist öffentlich: keine Namen, Körperdaten, Testwerte oder Gesundheitsangaben in Code, Doku, Testdaten oder Commit-Nachrichten. Commits mit der GitHub-noreply-Adresse (in diesem Repo eingestellt).
- Doku und Commits deutsch, Code und Kommentare englisch. Direkt auf `main`.
- Ein Meilenstein nach dem anderen (Plan, Abschnitt 8). Danach prüfen, über `deliver` pushen (Projektregel) und auf Freigabe warten.
- Logik in `src/logic/` ohne Zugriff auf Oberfläche oder Speicher.
- Animationen: Übungen sind reine Daten in `src/animation/poses/`, je Ansicht ein Skelett (`side.ts`, `front.ts`, `closeups.ts`). Hände und Füße hängen an Kontaktpunkten; `tests/unit/animation.test.ts` prüft Kontakte und Gelenkgrenzen. Neue Posen zusätzlich ansehen.

# Stolperfallen
- `base` in `vite.config.ts` muss dem Namen des GitHub-Repos entsprechen.
- `npm audit` meldet mittlere Lücken in Bauwerkzeugen von `vite-plugin-pwa` (glob, minimatch). Sie landen nicht in der App.
