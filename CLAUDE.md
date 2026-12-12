# AtLapse

Read `doc/claude/README.md` first, then `doc/claude/ui-spec.md` (the consolidated screens, with screenshots in `doc/claude/design/screens/` and the canvas files in `doc/claude/design/mockup/`), then `doc/claude/status.md` and `doc/claude/ux-architecture.md`. Together they hold what AtLapse is, the agreed UI, where each workstream stands and how to resume.

- The UI was consolidated on 12 December (boards C01–C20). WS1 (front end on stubbed data, `doc/claude/workstreams.md`) resumed on 12 December on branch `claude/project-thread-6ulm8z`; build from `ui-spec.md`. The backend and its contract are a later phase.
- Existing code comes from earlier prototypes and is not the source of truth. When it disagrees with `doc/claude/`, the docs win.
- The new front end lives in `src/front/src/atlapse`: `data/` (contract, the `AtLapseData` port, the stub over `src/fixtures/demos.ts`), `domain/` (pure rules), `state/` (reducer, URL, history), `map/` and `timeline/` (imperative engines), `hooks/`, `ui/` and `screens/`. The old screen is at `/legacy`.
- Screens read data only through `hooks/`, which go through `data/source.ts`. Swapping the stub for the real API means writing an `HttpData` that implements `data/port.ts`.
- Run it with `cd src/front && npm run dev`. The Mapbox token comes from the repo-root `.env` (`MAPBOX_ACCESS_TOKEN`); without it the map falls back to a flat SVG map.
- The back end (phase 1, `doc/claude/backend.md`) is in `src/back/src/atlapse`: Wikipedia and Wikidata through a raw Redis cache, the model in memory, no database yet. The shared contract is `packages/contract`. `npm start` runs front end, API and Redis in Docker (http://localhost:3000); or run `npm run redis:up`, `npm run dev:api`, then the front end with `NEXT_PUBLIC_DATA=http`. Back-end checks: `cd src/back && npm run atlapse:test && npm run atlapse:typecheck`.
- Checks: `npm test`, `npx tsc --noEmit -p .`, `npm run check:layers` (import direction).
