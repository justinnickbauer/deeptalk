# CodeX – DeepTalk Swipe Game

CodeX ist ein mobiles, barrierearmes Web-Game, das mit kuratierten Fragen tiefe Gespräche erleichtert. Spieler:innen wählen Thema und Tiefe, swipen Fragen nach links zum Überspringen oder nach rechts zum Speichern und verwalten ihre Favoriten lokal.

## Features

- Auswahl aus fünf Themen mit jeweils drei Tiefenstufen (Leicht/Mittel/Tief)
- Swipe- und Button-Steuerung inkl. Tastaturshortcuts (←/K = Skip, →/S = Save)
- `aria-live`-Ansagen, Fokusführung und Screen-Reader-freundliche Komponenten
- Persistente „Gespeichert“-Liste über `localStorage`, optionales Vibrationsfeedback
- Mobile-first UI mit Tailwind CSS, respektiert `prefers-reduced-motion`
- Manuell umschaltbares Hell-/Dunkel-Theme (Standard: Dark Mode)

## Entwicklung

```bash
npm install
npm run dev
```

Die App läuft standardmäßig unter <http://localhost:5173/>. Für einen Produktionsbuild:

```bash
npm run build
npm run preview
```

## Docker (Produktion)

Ein produktionsfertiges Image lässt sich per Multi-Stage-Build erstellen:

```bash
docker build -t codex-game .
docker run --rm -p 8080:80 codex-game
```

Anschließend ist die Anwendung unter <http://localhost:8080> erreichbar. Das Image basiert auf `nginx` und liefert die gebauten Vite-Assets aus; clientseitige Routen werden per SPA-Fallback (`/index.html`) gehandhabt.

## Struktur

- `src/App.tsx` – Hauptlogik (State-Management, Screens, Komponenten)
- `src/data/questions.ts` – Frage-Packs nach Thema und Tiefe
- `src/hooks/` – Hilfs-Hooks für LocalStorage und Reduced-Motion

## Lizenz

MIT – Inhalte können nach Bedarf erweitert oder ersetzt werden.
