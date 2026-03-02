# Local Podcast Generator

React + Node local app that generates a grounded solo podcast episode from topic/notes/URLs and outputs:
- beat sheet
- transcript with timestamps
- receipts report (claims -> evidence)
- single-voice audio

## Setup

1. Install dependencies:
   - `npm install`
2. Configure server env:
   - copy `server/.env.example` to `server/.env`
   - set `OPENAI_API_KEY`
3. Run server:
   - `npm run dev:server`
4. Run client:
   - `npm run dev:client`

Client runs on `http://localhost:5173` and server on `http://localhost:4000`.

## API

- `POST /api/runs` start generation
- `GET /api/runs/:runId/stream` SSE progress
- `GET /api/runs/:runId` fetch final run artifacts
- `GET /api/runs` list runs
- `GET /audio/:file` serve rendered audio

## Notes

- Source retrieval supports notes and URL extraction.
- `provided_plus_web` mode is feature-flagged and currently placeholder text unless you integrate a search provider.
- Runs are saved under `data/runs/<runId>/run.json` with step artifacts.