# AtLapse

Read `doc/claude/README.md` first, then `doc/claude/ui-spec.md` (the consolidated screens, with screenshots in `doc/claude/design/screens/` and the canvas files in `doc/claude/design/mockup/`), then `doc/claude/status.md` and `doc/claude/ux-architecture.md`. Together they hold what AtLapse is, the agreed UI, where each workstream stands and how to resume.

- The UI was consolidated on 12 December (boards C01–C20). WS1 (front end on stubbed data, `doc/claude/workstreams.md`) is paused until the user says to resume; when it resumes, build from `ui-spec.md`.
- Existing code comes from earlier prototypes and is not the source of truth. When it disagrees with `doc/claude/`, the docs win.
- The new front end lives in `src/front/src/atlas` (logic and data) and `src/front/src/components/atlas` (components). The old screen is at `/legacy`.
- Components read data only through `src/front/src/atlas/data/source.ts`.
