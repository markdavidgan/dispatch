interface Provenance {
	generator: string;
	prompt_version?: string;
	generated_at?: string;
	published_at?: string;
	publication?: string;
	note?: string;
}

interface Correction {
	revision: number;
	date: string;
	note: string;
}

const GENERATOR: Record<string, string> = {
	"chatgpt-scheduled-task": "ChatGPT scheduled task",
	"chatgpt-manual": "ChatGPT, run by hand",
	"claude-code": "Claude Code, same prompt",
	human: "Written by hand",
	"legacy-backend": "Retired self-hosted backend",
};

const PUBLICATION: Record<string, string> = {
	"connector-commit": "Committed by the task through GitHub",
	"publish-script": "Validated and committed with the publish script",
	"manual-commit": "Committed by hand",
};

function manila(iso?: string) {
	if (!iso) return "";
	const d = new Date(Date.parse(iso) + 8 * 3600 * 1000).toISOString();
	return `${d.slice(0, 10)} ${d.slice(11, 16)} PHT`;
}

/**
 * How this edition was made. Shown on every edition so the publication never
 * implies more automation than actually ran.
 */
export default function EditionProvenance({
	kind,
	coverage,
	provenance,
	revision,
	corrections,
	uncertainty,
}: {
	kind: string;
	coverage?: { from: string; to: string };
	provenance?: Provenance;
	revision?: number;
	corrections?: Correction[];
	uncertainty?: string | null;
}) {
	const rows: Array<[string, string]> = [];
	if (kind === "legacy") {
		rows.push(["Made by", GENERATOR["legacy-backend"]]);
	} else if (provenance) {
		rows.push([
			"Covers",
			coverage ? `${manila(coverage.from)} → ${manila(coverage.to)}` : "",
		]);
		rows.push([
			"Made by",
			`${GENERATOR[provenance.generator] ?? provenance.generator} · prompt v${provenance.prompt_version}`,
		]);
		rows.push([
			"Published",
			`${manila(provenance.published_at)} · ${PUBLICATION[provenance.publication ?? ""] ?? ""}`,
		]);
		if (revision && revision > 1) rows.push(["Revision", String(revision)]);
	}

	return (
		<section
			className="mt-14 pt-5 border-t border-ink"
			aria-labelledby="provenance-heading"
		>
			<h2
				id="provenance-heading"
				className="font-mono text-[11px] uppercase tracking-[0.22em] text-ink pb-3.5 font-semibold"
			>
				How this edition was made
			</h2>
			<dl className="m-0">
				{rows.map(([k, v]) => (
					<div
						key={k}
						className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-x-4 py-2.5 border-b border-hair"
					>
						<dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
							{k}
						</dt>
						<dd className="m-0 font-mono text-[12px] text-ink tabular-nums">
							{v}
						</dd>
					</div>
				))}
			</dl>
			{provenance?.note && (
				<p className="mt-4 font-disp text-[14px] leading-[1.6] text-ink-soft max-w-[660px]">
					{provenance.note}
				</p>
			)}
			{uncertainty && (
				<p className="mt-4 font-disp text-[14px] leading-[1.6] text-ink-soft max-w-[660px]">
					<span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute mr-2">
						Caveat
					</span>
					{uncertainty}
				</p>
			)}
			{corrections && corrections.length > 0 && (
				<div className="mt-6">
					<h3 className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-ink font-semibold pb-2 border-b border-hair">
						Corrections
					</h3>
					<ul className="list-none p-0">
						{corrections.map((c) => (
							<li
								key={c.revision}
								className="py-2.5 border-b border-hair font-disp text-[14px] text-ink-soft"
							>
								<span className="font-mono text-[11px] text-ink mr-3 tabular-nums">
									r{c.revision} · {c.date}
								</span>
								{c.note}
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	);
}
