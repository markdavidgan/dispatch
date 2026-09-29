# Dispatch — Agent Instructions

Dispatch is a daily editorial briefing on curated public GitHub repositories.

**The public site is a static publication** (ADR 002, 2026-09-29): editions are JSON files under `content/editions/`, prepared by a scheduled ChatGPT task (`docs/operations/chatgpt-daily-edition.md`), validated and compiled by `apps/frontend/scripts/build-content.ts`, and served by the Vite reader via `vite.static.config.ts`. It must build with no backend, database, AI key, TTS or storage service.

Rules for the public publication:

- Editorial writes touch only `content/editions/`. Never widen that boundary for convenience.
- Never track or cite a private repository. `content/sources.json` is public repos only.
- Keep validation strict. Fix the edition, never loosen the schema to admit it.
- Never describe publishing as unattended unless a scheduled connector commit has been observed.

The self-hosted implementation below (the original extraction from the marklab monorepo: Docker all-in-one or Vercel + backend, single-admin, perimeter-trusting) remains supported as an optional deployment.

## Doc conventions

- Plans: `docs/plans/YYYY-MM-DD-<short-desc>.md` → archive to `docs/plans/completed/YYYY-MM/` on completion.
- Brainstorms: `docs/brainstorm/YYYY-MM-DD-<short-desc>/` (folder with `notes.md`).
- Specs: `docs/specs/YYYY-MM-DD-<short-desc>.md`.
- Insights: `docs/insights/YYYY-MM/`.

Do NOT write planning docs to `docs/superpowers/`, `.superpowers/`, or repo root.

## Architecture invariants

- **No app-layer authentication.** The backend trusts its deployment perimeter (Cloudflare Access, Tailscale, Caddy basic auth, Authelia). No login page, no users table, no JWT in the app. Admin-only logic is gated by route prefix: `/api/admin/*` for operator-only endpoints, public reader paths (`/`, `/briefings/*`, `/podcasts/*`, `/api/snapshot`) for everyone.
- **Editorial design is immutable.** See `DESIGN.md`. Framework can change; the look cannot.
- **Single required env var.** `DISPATCH_MASTER_KEY` (encrypts settings at rest). Every other credential lives in the DB, configured via admin UI.

## Phase ordering

Each phase has its own plan in `docs/plans/`. Phases 2–7 are **complete** (Vite SPA frontend, encrypted DB-backed settings, admin APIs, pluggable storage, enhanced ingest, and Vercel serverless hybrid mode).

## When in doubt

Read `docs/brainstorm/2026-05-23-dispatch-operational-gaps/notes.md` first — it is the current source of truth and supersedes the original brainstorm on authentication and frontend framework. Then read `docs/brainstorm/2026-05-23-standalone-dispatch/notes.md` for original context (note: its §2 auth design and Next.js choice have been replaced).
