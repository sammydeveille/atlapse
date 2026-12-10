# AtLapse

Read `doc/claude/README.md` first, then `doc/claude/status.md` and `doc/claude/ux-architecture.md`. Together they hold what AtLapse is, the agreed UI, where each workstream stands and how to resume.

- UI design is active; WS1 (front end on stubbed data, `doc/claude/workstreams.md`) is paused until the user says to resume.
- Existing code comes from earlier prototypes and is not the source of truth. When it disagrees with `doc/claude/`, the docs win.
- The new front end lives in `src/front/src/atlas` (logic and data) and `src/front/src/components/atlas` (components). The old screen is at `/legacy`.
- Components read data only through `src/front/src/atlas/data/source.ts`.
