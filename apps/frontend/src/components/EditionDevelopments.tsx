import { Link } from "react-router-dom";

interface Source {
	url: string;
	kind: string;
	label: string;
	event_date: string;
}

interface Development {
	id: string;
	repo: string;
	repo_slug?: string;
	repo_name?: string;
	category: string;
	headline: string;
	facts: string;
	analysis?: string;
	uncertainty?: string;
	follow_up_of?: string;
	sources: Source[];
}

interface Routine {
	repo: string;
	note: string;
}

const CATEGORY: Record<string, string> = {
	release: "Release",
	merged_pr: "Merged PR",
	engineering_change: "Engineering",
	issue_resolution: "Issue resolved",
	architecture_decision: "Decision",
};

const SOURCE_KIND: Record<string, string> = {
	release: "Release",
	pull_request: "PR",
	commit: "Commit",
	issue: "Issue",
	document: "Doc",
	comparison: "Diff",
	discussion: "Discussion",
};

/**
 * The developments of a repository-backed edition. Source facts and editorial
 * analysis are set apart typographically and by label so a reader can always
 * tell what the record shows from what the desk thinks it means.
 */
export default function EditionDevelopments({
	developments,
	routine,
	quiet,
}: {
	developments: Development[];
	routine: Routine[];
	quiet: boolean;
}) {
	return (
		<section
			className="mt-14 pt-5 border-t border-ink"
			aria-labelledby="developments-heading"
		>
			<h2
				id="developments-heading"
				className="font-mono text-[11px] uppercase tracking-[0.22em] text-ink pb-3.5 font-semibold flex justify-between items-baseline"
			>
				Developments
				<span className="text-ink-mute font-normal">
					{String(developments.length).padStart(2, "0")} filed
				</span>
			</h2>

			{quiet && (
				<p className="font-disp text-base text-ink-soft italic py-6 border-b border-hair max-w-[680px]">
					A quiet day. Nothing in the tracked repositories met the bar for
					coverage, so the desk filed no developments rather than inflate
					routine activity.
				</p>
			)}

			<ol className="list-none p-0 m-0">
				{developments.map((d, i) => (
					<li key={d.id} className="py-8 border-b border-hair">
						<div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.18em] mb-3">
							<span className="text-ink-mute tabular-nums">
								{String(i + 1).padStart(2, "0")}
							</span>
							{d.repo_slug ? (
								<Link
									to={`/projects/${d.repo_slug}`}
									className="text-ink font-semibold hover:text-signal"
								>
									{d.repo_name ?? d.repo}
								</Link>
							) : (
								<span className="text-ink font-semibold">{d.repo}</span>
							)}
							<span className="text-ink-mute">
								{CATEGORY[d.category] ?? d.category}
							</span>
							{d.follow_up_of && (
								<span className="text-ink-mute">Follow-up</span>
							)}
						</div>
						<h3 className="font-disp text-[24px] leading-[1.2] font-bold tracking-[-0.015em] text-ink max-w-[720px] mb-4">
							{d.headline}
						</h3>
						<p className="font-disp text-[17px] leading-[1.7] text-ink max-w-[680px]">
							{d.facts}
						</p>
						{d.analysis && (
							<div className="mt-5 pl-4 border-l-2 border-ink max-w-[660px]">
								<div className="font-mono text-[10px] uppercase tracking-[0.22em] text-ink-mute font-semibold mb-1.5">
									Analysis
								</div>
								<p className="font-disp italic text-[16px] leading-[1.65] text-ink-soft">
									{d.analysis}
								</p>
							</div>
						)}
						{d.uncertainty && (
							<p className="mt-4 font-mono text-[11px] leading-[1.6] tracking-[0.02em] text-ink-soft max-w-[660px]">
								<span className="uppercase tracking-[0.18em] text-ink-mute mr-2">
									Caveat
								</span>
								{d.uncertainty}
							</p>
						)}
						<ul
							className="mt-5 list-none p-0 flex flex-col gap-1.5"
							aria-label="Sources"
						>
							{d.sources.map((s) => (
								<li
									key={s.url}
									className="font-mono text-[11.5px] tabular-nums flex flex-wrap gap-x-3 items-baseline"
								>
									<span className="uppercase tracking-[0.16em] text-[10px] text-ink-mute w-[64px] shrink-0">
										{SOURCE_KIND[s.kind] ?? s.kind}
									</span>
									<a
										href={s.url}
										target="_blank"
										rel="noreferrer"
										className="text-ink underline decoration-ink-mute underline-offset-[3px] hover:text-signal hover:decoration-signal break-all"
									>
										{s.label} ↗
									</a>
									<span className="text-ink-mute">{s.event_date}</span>
								</li>
							))}
						</ul>
					</li>
				))}
			</ol>

			{routine.length > 0 && (
				<div className="mt-8">
					<h3 className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-ink-mute font-semibold pb-2 border-b border-hair">
						Also moved · routine, not covered
					</h3>
					<ul className="list-none p-0">
						{routine.map((r) => (
							<li
								key={r.repo}
								className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-x-4 py-2.5 border-b border-hair"
							>
								<span className="font-mono text-[11px] text-ink">{r.repo}</span>
								<span className="font-disp text-[14px] text-ink-soft">
									{r.note}
								</span>
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	);
}
