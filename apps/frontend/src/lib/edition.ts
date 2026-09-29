/**
 * Dispatch edition content contract, version 1.
 *
 * An edition is one committed JSON file at
 * `content/editions/<YYYY>/<YYYY-MM-DD>.json`. The file name, `id` and
 * `edition_date` are the same value: the editorial edition date in
 * `Asia/Manila`, never the timestamp of the run that produced it.
 *
 * The schema is strict. Unknown keys are rejected so a generator cannot
 * smuggle extra (possibly private) material into the public build.
 * Cross-file rules (tracked repositories, duplicate coverage, path/date
 * agreement) live in `scripts/build-content.ts`.
 */
import { z } from "zod";

export const EDITION_SCHEMA = "dispatch.edition/v1";
export const EDITION_TIMEZONE = "Asia/Manila";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const isoDateTime = z
	.string()
	.regex(
		/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/,
		"expected ISO 8601 with offset",
	);
const githubUrl = z
	.string()
	.regex(
		/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/(commit|pull|releases\/tag|issues|blob|tree|compare|discussions)\/\S+$/,
		"source must be a github.com commit, pull request, release, issue, blob, tree, compare or discussion URL",
	);
const repoName = z
	.string()
	.regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, "expected owner/name");
const text = (max: number) => z.string().trim().min(1).max(max);

export const SourceSchema = z
	.object({
		url: githubUrl,
		kind: z.enum([
			"release",
			"pull_request",
			"commit",
			"issue",
			"document",
			"comparison",
			"discussion",
		]),
		label: text(160),
		/** Date the source event happened (merged, released, committed, closed). */
		event_date: isoDate,
	})
	.strict();

export const DevelopmentSchema = z
	.object({
		/** Stable within the edition: `<repo-slug>-<short-topic>`. */
		id: z.string().regex(/^[a-z0-9][a-z0-9-]{2,80}$/),
		repo: repoName,
		category: z.enum([
			"release",
			"merged_pr",
			"engineering_change",
			"issue_resolution",
			"architecture_decision",
		]),
		headline: text(160),
		/** Verified facts only, supported by `sources`. */
		facts: text(1200),
		/** Editorial interpretation. Rendered separately and labeled as analysis. */
		analysis: z.string().trim().max(900).optional(),
		/** Stated when evidence is partial or ambiguous. */
		uncertainty: z.string().trim().max(400).optional(),
		/** URL of a source already covered by an earlier edition that this item follows up. */
		follow_up_of: githubUrl.optional(),
		sources: z.array(SourceSchema).min(1).max(8),
	})
	.strict();

export const CorrectionSchema = z
	.object({
		revision: z.number().int().min(2),
		date: isoDate,
		note: text(400),
	})
	.strict();

export const EditionSchema = z
	.object({
		schema: z.literal(EDITION_SCHEMA),
		id: isoDate,
		edition_date: isoDate,
		timezone: z.literal(EDITION_TIMEZONE),
		/** Window of source activity this edition covers (normally the previous Manila day). */
		coverage: z.object({ from: isoDateTime, to: isoDateTime }).strict(),
		/** `quiet` records a day with no material developments. It is not an error. */
		kind: z.enum(["briefing", "quiet"]),
		title: text(140),
		lead: text(700),
		developments: z.array(DevelopmentSchema).max(8),
		/** Repositories with activity judged routine, and why it was not covered. */
		routine: z
			.array(z.object({ repo: repoName, note: text(240) }).strict())
			.max(20),
		/** Edition-level caveat, for example a repository that could not be read. */
		uncertainty: z.string().trim().max(600).optional(),
		provenance: z
			.object({
				generator: z.enum([
					"chatgpt-scheduled-task",
					"chatgpt-manual",
					"claude-code",
					"human",
				]),
				prompt_version: z.string().regex(/^\d+(\.\d+)*$/),
				generated_at: isoDateTime,
				published_at: isoDateTime,
				publication: z.enum([
					"connector-commit",
					"publish-script",
					"manual-commit",
				]),
				note: z.string().trim().max(400).optional(),
			})
			.strict(),
		revision: z.number().int().min(1),
		corrections: z.array(CorrectionSchema),
	})
	.strict();

export type Edition = z.infer<typeof EditionSchema>;
export type Development = z.infer<typeof DevelopmentSchema>;
export type Source = z.infer<typeof SourceSchema>;

export const TrackedRepoSchema = z
	.object({
		repo: repoName,
		slug: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
		name: text(60),
		kind: z.enum(["tool", "framework", "library", "app", "infrastructure"]),
		/** Only public repositories may be tracked. Private activity never enters the publication. */
		visibility: z.literal("public"),
	})
	.strict();

export const SourcesConfigSchema = z
	.object({
		schema: z.literal("dispatch.sources/v1"),
		collections: z
			.array(
				z
					.object({
						id: z.string().regex(/^[a-z0-9-]+$/),
						title: text(60),
						description: text(300),
						repos: z.array(TrackedRepoSchema).min(1),
					})
					.strict(),
			)
			.min(1),
	})
	.strict();

export type SourcesConfig = z.infer<typeof SourcesConfigSchema>;
