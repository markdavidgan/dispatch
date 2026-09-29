#!/usr/bin/env node
/**
 * Publish one Dispatch edition: the handoff path when the scheduled ChatGPT
 * task prepares an edition but cannot (or may not) commit it itself.
 *
 *   npm run edition:publish -- <edition.json> [--correction] [--no-push]
 *   pbpaste | npm run edition:publish -- - [--correction]
 *
 * Guarantees:
 *   - the file is written only to content/editions/<YYYY>/<id>.json
 *   - it is validated with every other edition (schema, tracked public repos,
 *     duplicate coverage) and its source links are checked anonymously
 *   - re-publishing identical content is a no-op (idempotent)
 *   - an existing edition is never overwritten unless --correction is given,
 *     and a correction must bump `revision` and append a correction note
 *   - the commit contains that one path and nothing else
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EditionSchema } from "../src/lib/edition.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = join(__dirname, "..", "..", "..");
const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith("--"));
const CORRECTION = args.includes("--correction");
const NO_PUSH = args.includes("--no-push");

const git = (...a: string[]) =>
	execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8" }).trim();
const die = (msg: string): never => {
	console.error(`✗ ${msg}`);
	process.exit(1);
};

async function readInput(): Promise<string> {
	if (!input)
		die(
			"usage: edition:publish -- <edition.json | -> [--correction] [--no-push]",
		);
	if (input === "-") {
		const chunks: Buffer[] = [];
		for await (const c of process.stdin) chunks.push(c as Buffer);
		return Buffer.concat(chunks).toString("utf8");
	}
	return readFile(input as string, "utf8");
}

async function main() {
	let raw = (await readInput()).trim();
	// Accept a pasted fenced block from a chat transcript.
	raw = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch (e) {
		die(`input is not valid JSON: ${(e as Error).message}`);
	}
	const parsed = EditionSchema.safeParse(data);
	if (!parsed.success)
		die(
			parsed.error.issues
				.map((i) => `${i.path.join(".")}: ${i.message}`)
				.join("\n  "),
		);
	if (!parsed.success) throw new Error("unreachable");
	const edition = parsed.data;
	const rel = `content/editions/${edition.id.slice(0, 4)}/${edition.id}.json`;
	const target = join(REPO, rel);
	const body = `${JSON.stringify(edition, null, 2)}\n`;

	if (git("status", "--porcelain", "--", "content/editions"))
		die("content/editions has uncommitted changes; resolve them first");

	if (existsSync(target)) {
		const existing = JSON.parse(await readFile(target, "utf8"));
		if (JSON.stringify(existing) === JSON.stringify(edition)) {
			console.log(
				`= ${rel} is already published with identical content. Nothing to do.`,
			);
			return;
		}
		if (!CORRECTION)
			die(
				`${rel} already exists. Re-run with --correction to publish a revision.`,
			);
		if (edition.revision !== existing.revision + 1)
			die(`a correction must set revision to ${existing.revision + 1}`);
		if (edition.corrections.length !== existing.corrections.length + 1)
			die("a correction must append exactly one corrections[] entry");
	} else if (CORRECTION) {
		die(
			`${rel} does not exist; --correction only applies to a published edition`,
		);
	}

	await mkdir(dirname(target), { recursive: true });
	await writeFile(target, body);

	try {
		execFileSync(
			"npx",
			[
				"tsx",
				join(__dirname, "build-content.ts"),
				"--check",
				"--verify-links",
				"--only",
				edition.id,
			],
			{
				cwd: join(__dirname, ".."),
				stdio: "inherit",
			},
		);
	} catch {
		if (!CORRECTION)
			await import("node:fs/promises").then((fs) => fs.rm(target));
		else git("checkout", "--", rel);
		die("validation failed; the edition was not published");
	}

	git("add", "--", rel);
	const staged = git("diff", "--cached", "--name-only")
		.split("\n")
		.filter(Boolean);
	if (staged.length !== 1 || staged[0] !== rel)
		die(`refusing to commit: staged paths are ${staged.join(", ")}`);

	const message = CORRECTION
		? `correction(${edition.id}): r${edition.revision} ${(edition.corrections.at(-1)?.note ?? "").slice(0, 60)}`
		: `edition(${edition.id}): ${edition.title.slice(0, 72)}`;
	git("commit", "-m", message, "--", rel);
	console.log(`✓ committed ${rel}`);
	if (NO_PUSH) return;
	git("pull", "--rebase", "--autostash", "origin", "main");
	git("push", "origin", "HEAD:main");
	console.log(
		"✓ pushed to main. Vercel will rebuild; verify the deployment before calling it published.",
	);
}

main();
