# content/

The durable store of the public Dispatch publication. Everything the public site shows is compiled from this directory by `apps/frontend/scripts/build-content.ts`. See `docs/architecture/adr/002-static-publication-chatgpt-editorial.md`.

| Path | What | Who writes it |
|---|---|---|
| `sources.json` | Curated, **public** repositories Dispatch may cover, grouped into collections (`open-source`, `workshop`) | Owner, by hand |
| `editions/<YYYY>/<YYYY-MM-DD>.json` | One daily edition, schema `dispatch.edition/v1` (`apps/frontend/src/lib/edition.ts`) | The daily ChatGPT task, or `npm run edition:publish` |
| `legacy/` | Verbatim export of the retired self-hosted backend (May 2026 briefings, podcast metadata) | Nobody. Read-only archive |

## Rules

- The editorial workflow writes only under `editions/`. It never changes application code, configuration or `sources.json`.
- The file name, `id` and `edition_date` are the same Manila date. The coverage window is normally the previous Manila day.
- Every development cites at least one public GitHub source in the same tracked repository. Facts and analysis are separate fields.
- A day with nothing worth covering is published as `kind: "quiet"`, not padded.
- Published editions are never deleted or silently edited. Corrections bump `revision` and append a note to `corrections`.

## Adding a tracked repository

1. Confirm it is public: `gh api repos/<owner>/<name> --jq .visibility`.
2. Add it to a collection in `sources.json` with a unique `slug`, `"visibility": "public"`.
3. `cd apps/frontend && npm run content:verify` (checks every tracked repo is public through the GitHub API).
4. Commit `content/sources.json` on its own.

Private repositories are never tracked, even for the `workshop` collection.

## Commands (from `apps/frontend/`)

| Command | Does |
|---|---|
| `npm run content:check` | Validate all content; no network |
| `npm run content:verify` | Also confirm repos are public and source links resolve anonymously |
| `npm run edition:publish -- <file \| ->` | Validate, link-check, commit one edition file, push |
| `npm run edition:publish -- <file> --correction` | Publish a revision of an existing edition |
| `npm run build:static` | Compile content and build the public site |
