#!/usr/bin/env node
/**
 * Compile committed editorial content into the static reader data.
 *
 *   content/sources.json               tracked public repositories
 *   content/editions/<YYYY>/<date>.json  published editions (dispatch.edition/v1)
 *   content/legacy/                    archive exported from the retired backend
 *        │
 *        ▼  validate everything, fail on any violation
 *   apps/frontend/public/data/*.json   what the static reader fetches
 *
 * Usage:
 *   tsx scripts/build-content.ts            validate + write public/data
 *   tsx scripts/build-content.ts --check    validate only
 *   tsx scripts/build-content.ts --check --verify-links [--only <date>]
 *        also confirm tracked repos are public and source URLs resolve (network)
 *
 * The output is a pure function of the committed files: no clock, no network,
 * no backend. A validation failure exits non-zero, which fails the Vercel
 * build and leaves the previously deployed publication in place.
 */
import {
	mkdir,
	readFile,
	readdir,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
	type Edition,
	EditionSchema,
	type SourcesConfig,
	SourcesConfigSchema,
} from "../src/lib/edition.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = join(__dirname, "..", "..", "..");
const CONTENT = join(REPO, "content");
const OUTDIR = join(__dirname, "..", "public", "data");

const args = process.argv.slice(2);
const CHECK_ONLY = args.includes("--check");
const VERIFY_LINKS = args.includes("--verify-links");
const ONLY = args.includes("--only")
	? args[args.indexOf("--only") + 1]
	: undefined;

const errors: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

/* ── time helpers (Asia/Manila is UTC+08:00, no DST) ── */
const MANILA_OFFSET_MS = 8 * 3600 * 1000;
const manilaDate = (iso: string) =>
	new Date(Date.parse(iso) + MANILA_OFFSET_MS).toISOString().slice(0, 10);
const manilaTime = (iso: string) =>
	new Date(Date.parse(iso) + MANILA_OFFSET_MS).toISOString().slice(11, 16);
const manilaMidnight = (date: string) => Date.parse(`${date}T00:00:00+08:00`);
const DAY = 86400000;

function repoOfUrl(url: string): string {
	const [, owner, name] = new URL(url).pathname.split("/");
	return `${owner}/${name}`.toLowerCase();
}

async function readJson(path: string): Promise<unknown> {
	const raw = await readFile(path, "utf8");
	try {
		return JSON.parse(raw);
	} catch (e) {
		throw new Error(
			`${relative(REPO, path)} is not valid JSON (${(e as Error).message})`,
		);
	}
}

async function listJson(dir: string): Promise<string[]> {
	const out: string[] = [];
	let entries: import("node:fs").Dirent[];
	try {
		entries = await readdir(dir, { withFileTypes: true });
	} catch {
		return out;
	}
	for (const e of entries) {
		const p = join(dir, e.name);
		if (e.isDirectory()) out.push(...(await listJson(p)));
		else if (e.name.endsWith(".json")) out.push(p);
	}
	return out.sort();
}

/* ── load + validate ── */

async function loadSources(): Promise<SourcesConfig> {
	const parsed = SourcesConfigSchema.safeParse(
		await readJson(join(CONTENT, "sources.json")),
	);
	if (!parsed.success) {
		for (const i of parsed.error.issues)
			fail("content/sources.json", `${i.path.join(".")}: ${i.message}`);
		throw new Error("sources.json is invalid");
	}
	const seenRepo = new Set<string>();
	const seenSlug = new Set<string>();
	for (const c of parsed.data.collections)
		for (const r of c.repos) {
			if (seenRepo.has(r.repo.toLowerCase()))
				fail("content/sources.json", `repo ${r.repo} is tracked twice`);
			if (seenSlug.has(r.slug))
				fail("content/sources.json", `slug ${r.slug} is used twice`);
			seenRepo.add(r.repo.toLowerCase());
			seenSlug.add(r.slug);
		}
	return parsed.data;
}

interface LoadedEdition {
	file: string;
	edition: Edition;
}

async function loadEditions(
	tracked: Map<string, { slug: string; name: string }>,
): Promise<LoadedEdition[]> {
	const files = await listJson(join(CONTENT, "editions"));
	const loaded: LoadedEdition[] = [];
	const today = manilaDate(new Date().toISOString());

	for (const path of files) {
		const file = relative(REPO, path);
		let data: unknown;
		try {
			data = await readJson(path);
		} catch (e) {
			fail(file, (e as Error).message);
			continue;
		}
		const parsed = EditionSchema.safeParse(data);
		if (!parsed.success) {
			for (const i of parsed.error.issues)
				fail(file, `${i.path.join(".") || "(root)"}: ${i.message}`);
			continue;
		}
		const ed = parsed.data;

		const expected = `content/editions/${ed.id.slice(0, 4)}/${ed.id}.json`;
		if (file !== expected)
			fail(
				file,
				`must live at ${expected} (path is derived from the edition id)`,
			);
		if (ed.id !== ed.edition_date)
			fail(file, "id and edition_date must be equal");
		if (ed.edition_date > today)
			fail(
				file,
				`edition_date ${ed.edition_date} is in the future (Manila today is ${today})`,
			);

		const from = Date.parse(ed.coverage.from);
		const to = Date.parse(ed.coverage.to);
		if (!(from < to)) fail(file, "coverage.from must be before coverage.to");
		if (to > manilaMidnight(ed.edition_date))
			fail(
				file,
				"coverage must end no later than the start of the edition date (Manila)",
			);
		if (to - from > 7 * DAY)
			fail(file, "coverage window may not exceed 7 days");

		if (ed.kind === "quiet" && ed.developments.length > 0)
			fail(file, "a quiet edition has no developments");
		if (ed.kind === "briefing" && ed.developments.length === 0)
			fail(file, "a briefing needs at least one development (use kind: quiet)");

		if (ed.revision !== ed.corrections.length + 1)
			fail(file, "revision must equal corrections.length + 1");
		ed.corrections.forEach((c, i) => {
			if (c.revision !== i + 2)
				fail(file, `corrections[${i}].revision must be ${i + 2}`);
			if (c.date < ed.edition_date)
				fail(file, `corrections[${i}].date precedes the edition`);
		});
		if (
			Date.parse(ed.provenance.generated_at) >
			Date.parse(ed.provenance.published_at)
		)
			fail(file, "provenance.generated_at must not be after published_at");

		const fromDate = manilaDate(ed.coverage.from);
		const toDate = manilaDate(new Date(to - 1).toISOString());
		const devIds = new Set<string>();
		const urls = new Set<string>();
		for (const d of ed.developments) {
			if (devIds.has(d.id)) fail(file, `duplicate development id ${d.id}`);
			devIds.add(d.id);
			if (!tracked.has(d.repo.toLowerCase()))
				fail(file, `${d.id}: ${d.repo} is not a tracked repository`);
			for (const s of d.sources) {
				if (repoOfUrl(s.url) !== d.repo.toLowerCase())
					fail(file, `${d.id}: source ${s.url} is not in ${d.repo}`);
				if (urls.has(s.url))
					fail(file, `source ${s.url} is cited by two developments`);
				urls.add(s.url);
				if (
					!d.follow_up_of &&
					(s.event_date < fromDate || s.event_date > toDate)
				)
					fail(
						file,
						`${d.id}: source event_date ${s.event_date} is outside coverage ${fromDate}..${toDate} (set follow_up_of for older material)`,
					);
			}
		}
		for (const r of ed.routine)
			if (!tracked.has(r.repo.toLowerCase()))
				fail(file, `routine: ${r.repo} is not a tracked repository`);

		loaded.push({ file, edition: ed });
	}

	// Cross-edition duplicate coverage: a source already covered may only be
	// cited again by a development that declares follow_up_of.
	const covered = new Map<string, string>();
	for (const { file, edition } of loaded.sort((a, b) =>
		a.edition.id.localeCompare(b.edition.id),
	)) {
		for (const d of edition.developments) {
			if (d.follow_up_of && !covered.has(d.follow_up_of))
				fail(
					file,
					`${d.id}: follow_up_of ${d.follow_up_of} was not covered by an earlier edition`,
				);
			for (const s of d.sources) {
				const prior = covered.get(s.url);
				if (prior && !d.follow_up_of)
					fail(file, `${d.id}: ${s.url} was already covered on ${prior}`);
			}
		}
		for (const d of edition.developments)
			for (const s of d.sources)
				if (!covered.has(s.url)) covered.set(s.url, edition.id);
	}
	return loaded;
}

interface LegacyBrief {
	date: string;
	issue_no: number;
	lead_headline: string;
	lead_body: string;
	lead_article: string | null;
	projects: unknown[];
	audio_lead_url: string | null;
	audio_addendum_url: string | null;
	[k: string]: unknown;
}

async function loadLegacy(): Promise<LegacyBrief[]> {
	const out: LegacyBrief[] = [];
	for (const path of await listJson(join(CONTENT, "legacy", "briefings"))) {
		const file = relative(REPO, path);
		const b = (await readJson(path)) as LegacyBrief;
		if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !file.endsWith(`${b.date}.json`))
			fail(file, "legacy briefing date/file mismatch");
		if (
			typeof b.issue_no !== "number" ||
			!b.lead_headline ||
			!Array.isArray(b.projects)
		)
			fail(file, "legacy briefing is missing required fields");
		out.push(b);
	}
	return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ── network verification (publish time only, never in the build) ── */

async function verifyLinks(sources: SourcesConfig, editions: LoadedEdition[]) {
	const headers: Record<string, string> = {
		"User-Agent": "dispatch-content-check",
		Accept: "application/vnd.github+json",
	};
	if (process.env.GITHUB_TOKEN)
		headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	for (const c of sources.collections)
		for (const r of c.repos) {
			const resp = await fetch(`https://api.github.com/repos/${r.repo}`, {
				headers,
			});
			if (!resp.ok)
				fail("content/sources.json", `${r.repo}: GitHub API ${resp.status}`);
			else if ((await resp.json()).private)
				fail(
					"content/sources.json",
					`${r.repo} is private and may not be tracked`,
				);
		}
	for (const { file, edition } of editions) {
		if (ONLY && edition.id !== ONLY) continue;
		for (const d of edition.developments)
			for (const s of d.sources) {
				// Anonymous request: a URL that only resolves with credentials is not public.
				const resp = await fetch(s.url, { method: "HEAD", redirect: "follow" });
				if (!resp.ok) fail(file, `${d.id}: ${s.url} returned ${resp.status}`);
			}
	}
}

/* ── compile ── */

async function main() {
	const sources = await loadSources();
	const trackedList = sources.collections.flatMap((c) =>
		c.repos.map((r) => ({ ...r, collection: c.id, collection_title: c.title })),
	);
	const tracked = new Map(trackedList.map((r) => [r.repo.toLowerCase(), r]));
	const editions = await loadEditions(tracked);
	const legacy = await loadLegacy();

	const lastLegacy = legacy.at(-1);
	for (const { file, edition } of editions)
		if (lastLegacy && edition.id <= lastLegacy.date)
			fail(
				file,
				`edition date overlaps the legacy archive (ends ${lastLegacy.date})`,
			);

	if (VERIFY_LINKS) await verifyLinks(sources, editions);

	if (errors.length) {
		console.error(`Dispatch content is invalid (${errors.length}):`);
		for (const e of errors) console.error(`  ✗ ${e}`);
		process.exit(1);
	}

	const baseIssue = lastLegacy?.issue_no ?? 0;
	const ordered = editions
		.map((e) => e.edition)
		.sort((a, b) => a.id.localeCompare(b.id));

	const current = ordered.map((ed, i) => {
		const counts = new Map<string, number>();
		for (const d of ed.developments)
			counts.set(
				d.repo.toLowerCase(),
				(counts.get(d.repo.toLowerCase()) ?? 0) + 1,
			);
		const projects = trackedList.map((r) => {
			const n = counts.get(r.repo.toLowerCase()) ?? 0;
			return {
				slug: r.slug,
				name: r.name,
				status: "active",
				kind: r.kind,
				collection: r.collection,
				stat: n ? `${n} ${n === 1 ? "ITEM" : "ITEMS"}` : "QUIET",
				bullet: n ? "red" : "sand",
			};
		});
		return {
			date: ed.id,
			issue_no: baseIssue + i + 1,
			edition_kind: ed.kind,
			timezone: ed.timezone,
			coverage: ed.coverage,
			lead_headline: ed.title,
			lead_body: ed.lead,
			lead_article: null,
			addendums: [],
			projects,
			active_count: counts.size,
			filed_at: manilaTime(ed.provenance.published_at),
			audio_lead_url: null,
			audio_addendum_url: null,
			recent_events: [],
			developments: ed.developments.map((d) => ({
				...d,
				repo_slug: tracked.get(d.repo.toLowerCase())?.slug,
				repo_name: tracked.get(d.repo.toLowerCase())?.name,
			})),
			routine: ed.routine,
			uncertainty: ed.uncertainty ?? null,
			provenance: ed.provenance,
			revision: ed.revision,
			corrections: ed.corrections,
		};
	});

	const archived = legacy.map((b) => ({
		...b,
		edition_kind: "legacy",
		provenance: {
			generator: "legacy-backend",
			note: "Generated by the retired self-hosted Dispatch backend (FastAPI + scheduled AI synthesis). Per-item source links were not retained in the export.",
		},
	}));

	const all = [...archived, ...current].sort((a, b) =>
		b.date.localeCompare(a.date),
	);
	const latest = all[0];

	const index = {
		briefings: all.map((b) => ({
			date: b.date,
			issue_no: b.issue_no,
			lead_headline: b.lead_headline,
			active_count: (b as { active_count?: number }).active_count ?? 0,
			filed_at: (b as { filed_at?: string }).filed_at ?? "",
			edition_kind: b.edition_kind,
			revision: (b as { revision?: number }).revision ?? 1,
		})),
		total: all.length,
	};

	const snapshot = {
		version: "2",
		generated_from: "content",
		brief: latest
			? {
					...latest,
					audio: latest.audio_lead_url
						? {
								lead_url: latest.audio_lead_url,
								addendum_url: latest.audio_addendum_url ?? null,
							}
						: null,
				}
			: null,
		projects: trackedList.map((r) => ({
			slug: r.slug,
			name: r.name,
			status: "active",
			kind: r.kind,
			github_repo: r.repo,
			collection: r.collection,
			summary: `${r.collection_title} · ${r.repo}`,
			from_the_desk: null,
			from_the_desk_generated_at: null,
			mentioned_in_briefings: current
				.flatMap((b) =>
					b.developments
						.filter((d) => d.repo.toLowerCase() === r.repo.toLowerCase())
						.map((d) => ({
							date: b.date,
							issue_no: b.issue_no,
							excerpt: d.headline,
						})),
				)
				.reverse()
				.slice(0, 5),
		})),
		recent_events: [],
		episodes: [],
	};

	const projects = trackedList.map((r) => ({
		slug: r.slug,
		display_name: r.name,
		status: "active",
		kind: r.kind,
		color_hint: null,
		github_repo: r.repo,
		local_path: null,
		collection: r.collection,
		collection_title: r.collection_title,
		mentioned_in: current
			.filter((b) =>
				b.developments.some(
					(d) => d.repo.toLowerCase() === r.repo.toLowerCase(),
				),
			)
			.map((b) => ({
				date: b.date,
				issue_no: b.issue_no,
				headline: b.lead_headline,
			}))
			.reverse(),
	}));

	const collections = sources.collections.map((c) => ({
		id: c.id,
		title: c.title,
		description: c.description,
	}));

	if (CHECK_ONLY) {
		console.log(
			`Dispatch content valid. ${current.length} edition(s), ${archived.length} legacy briefing(s), ${trackedList.length} tracked public repositories.`,
		);
		return;
	}

	// Write to a sibling temp dir, then swap, so a partial write never ships.
	const tmp = `${OUTDIR}.tmp`;
	await rm(tmp, { recursive: true, force: true });
	await mkdir(join(tmp, "briefings"), { recursive: true });
	const write = (name: string, data: unknown) =>
		writeFile(join(tmp, `${name}.json`), `${JSON.stringify(data, null, 2)}\n`);
	await write("snapshot", snapshot);
	await write("briefings", index);
	for (const b of all) await write(`briefings/${b.date}`, b);
	await write("projects", projects);
	await write("collections", collections);
	await write("live", { as_of: null, projects: {} });
	await write("podcasts", { podcasts: [] });
	await write("setup-status", { static_publication: true });
	await rm(OUTDIR, { recursive: true, force: true });
	await rename(tmp, OUTDIR);

	console.log(
		`Compiled ${current.length} edition(s) + ${archived.length} legacy briefing(s) → ${relative(REPO, OUTDIR)}`,
	);
}

main().catch((e) => {
	console.error(e instanceof Error ? e.message : e);
	for (const err of errors) console.error(`  ✗ ${err}`);
	process.exit(1);
});
