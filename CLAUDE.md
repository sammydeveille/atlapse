# AtLapse

Read `doc/README.md` first. It explains what AtLapse is, the decisions made so far, and where the plan, the demos and the design live.

- The current workstream is WS1 (front end on stubbed data), described in `doc/context/workstreams.md`.
- Existing code comes from earlier prototypes and is not the source of truth. When it disagrees with `doc/`, `doc/` wins.
- The new front end lives in `src/front/src/atlas` (logic and data) and `src/front/src/components/atlas` (components). The old screen is at `/legacy`.
- Components read data only through `src/front/src/atlas/data/source.ts`.
