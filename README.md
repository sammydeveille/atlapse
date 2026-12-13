# AtLapse

[![CI](https://github.com/sammydeveille/atlapse/actions/workflows/ci.yml/badge.svg)](https://github.com/sammydeveille/atlapse/actions/workflows/ci.yml)

Search a person, movement or idea and explore it on a map, a lineage timeline and an encyclopedia-style reading panel, built from Wikipedia and Wikidata.

![Vincent van Gogh in the dark palette: map, lineage and entry panel](doc/screenshot-van-gogh.png)

![Jazz in the light palette: globe, lineage and entry panel](doc/screenshot-jazz.png)

Built with [Next.js](https://nextjs.org/), [React](https://react.dev/), [Mapbox](https://www.mapbox.com/), [Node.js](https://nodejs.org/), [Redis](https://redis.io/) and Docker.

## Setup

Needs [Docker](https://www.docker.com), [Node.js](https://github.com/nvm-sh/nvm) 22 and a [Mapbox](https://www.mapbox.com) access token (without one the map falls back to a flat SVG map).

```bash
npm i
npm run env    # copies .env.example to .env, then set MAPBOX_ACCESS_TOKEN
npm start      # runs the app in Docker
```

Open http://localhost:3000. `npm stop` shuts it down.

## Commands

```bash
npm test             # tests
npm run typecheck    # type checks
npm run log          # container logs
npm run dev:front    # front end without Docker
npm run dev:api      # API without Docker (run npm run redis:up first)
npm run cache:flush  # clear the Wikipedia and Wikidata cache
```
