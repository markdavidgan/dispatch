/**
 * Static-publication API wrapper.
 *
 * Mirrors the exports of `api.ts` but reads JSON compiled from the committed
 * `content/` directory by `scripts/build-content.ts` into `/data/`. This is
 * the public Dispatch deployment: no backend, database, or AI key at runtime.
 * Self-hosted instances continue to use the live `api.ts`.
 *
 *   npm run build:static
 *
 * `vite.static.config.ts` swaps `@/lib/api` to this module.
 */

export const IS_STATIC = true;

const DATA_BASE = "/data";

async function demoFetch(path: string): Promise<unknown> {
  const cleanPath = path.split("?")[0];
  const resp = await fetch(`${DATA_BASE}${cleanPath}.json`);
  if (!resp.ok) {
    throw new Error(`Published data ${cleanPath} is unavailable (${resp.status})`);
  }
  return resp.json();
}

/* ── Public / reader API ── */

export async function fetchSnapshot() {
  return demoFetch("/snapshot");
}

export async function fetchLive() {
  return demoFetch("/live");
}

export async function fetchBriefings() {
  return demoFetch("/briefings");
}

export async function fetchBriefing(date: string) {
  return demoFetch(`/briefings/${encodeURIComponent(date)}`);
}

export async function fetchProjects() {
  return demoFetch("/projects");
}

export async function fetchPodcasts() {
  return demoFetch("/podcasts");
}

export async function fetchPodcastEpisodes(slug: string) {
  return demoFetch(`/podcast-${encodeURIComponent(slug)}-episodes`);
}

export async function fetchCollections() {
  return demoFetch("/collections");
}

export function audioUrl(_key: string): string {
  // The static publication hosts no podcast audio; the player renders its
  // fallback state. Legacy lead narrations carry absolute URLs instead.
  return "";
}

/* ── Admin API (read-only / no-op) ── */

export async function listSettings(_prefix = "") {
  return { settings: {} };
}

export async function putSetting(_key: string, _value: string) {
  throw new Error("Static publication — settings are read-only.");
}

export async function bulkUpdateSettings(_settings: Record<string, string>) {
  throw new Error("Static publication — settings are read-only.");
}

export async function createAdminProject(_body: object) {
  throw new Error("Static publication — projects are read-only.");
}

export async function updateAdminProject(_slug: string, _body: object) {
  throw new Error("Static publication — projects are read-only.");
}

export async function deleteAdminProject(_slug: string) {
  throw new Error("Static publication — projects are read-only.");
}

export async function listSchedules() {
  return { schedules: [] };
}

export async function updateSchedule(_jobName: string, _body: object) {
  throw new Error("Static publication — schedules are read-only.");
}

export async function listRuns(_params = "") {
  return { runs: [], total: 0 };
}

export async function fetchSetupStatus() {
  return demoFetch("/setup-status");
}

export async function triggerBackup() {
  throw new Error("Static publication — backup is not available.");
}

export async function refreshBriefing() {
  throw new Error("Static publication — briefing generation is not available.");
}

export async function generateBriefing() {
  throw new Error("Static publication — briefing generation is not available.");
}
