# ADR 002: Public Dispatch is a static publication edited by a scheduled ChatGPT task

**Status:** Accepted
**Date:** 2026-09-29
**Deciders:** markdavidgan

## Context

The public demo (`dispatch-demo.markdavidgan.com`) depended on a continuously running self-hosted backend: FastAPI, SQLite, APScheduler, a Kimi (or other) AI key, Google Cloud TTS and NotebookLM. That backend is no longer running. The demo had been frozen on a May 2026 export since then, its podcast feed host returned HTTP 530, and the hosted podcast episode returned 404.

Keeping the publication alive by standing up another always-on AI service would repeat the same failure mode and add cost.

## Decision

The public deployment becomes a **static publication**:

```
content/sources.json (curated public repos)
        │
ChatGPT scheduled task, 08:00 Asia/Manila
  research → select → write one edition JSON → self-check
        │
        ├─ connector commits content/editions/<YYYY>/<date>.json   (when permitted)
        └─ or returns the JSON; owner runs npm run edition:publish  (handoff)
        │
GitHub main (durable content store)
        │  Vercel Git integration
scripts/build-content.ts  → validate everything, compile public/data/*.json
        │  (a validation failure fails the build; last deployment keeps serving)
Vite static reader (the existing React app, swapped to api.static.ts)
```

- GitHub is the only content store. One edition is one file, so every publish is one atomic commit and trivially auditable.
- ChatGPT does the editorial work. The site never calls an AI provider.
- `apps/frontend/src/lib/edition.ts` defines the strict `dispatch.edition/v1` schema. The build enforces path/date agreement, tracked public repositories only, a source for every development, event dates inside the coverage window, no duplicate coverage across editions without `follow_up_of`, and revision/correction consistency.
- The retired backend's May 2026 briefings are preserved verbatim under `content/legacy/` and labeled as legacy (no per-item source links). Legacy narration still hosted on R2 keeps playing. Podcast production is shown as paused.
- The self-hosted backend (`apps/backend`, `apps/frontend/api`, `docker-compose.yml`) is retained as an optional, separately deployable implementation. It is no longer the public architecture.

## Publication boundary

ChatGPT automations in this account have committed single files to GitHub through the connector before (Studio refresh markers). Whether an unattended scheduled run may commit without a confirmation depends on the connector's approval setting at run time. The task is therefore written to end in exactly one of two honest states: committed, or prepared with a one-command handoff. Neither state is described as "fully automated" unless the first is observed.

## Consequences

**Positive**
- The site has no runtime dependencies: no backend, database, AI key, TTS or storage service.
- A failed or missed run leaves the last good publication online.
- Every claim in an edition links to a public source; provenance is rendered on the page.

**Negative**
- No live event wire, per-project live stats, or on-demand generation in the public edition.
- Audio is paused until an independent, verified production path exists.
- Daily publication may need one human command if the connector requires approval.
