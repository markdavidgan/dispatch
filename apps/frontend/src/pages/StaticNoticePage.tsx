import Seo from "@/components/Seo";
import { Link } from "react-router-dom";

const NOTICES = {
	operator: {
		title: "Not part of the public edition",
		body: "Settings, schedules, run history and on-demand generation belong to a self-hosted Dispatch instance. This publication is built from committed files, so there is nothing here to operate.",
	},
	podcast: {
		title: "Audio is paused",
		body: "Narrated briefings and the weekly podcast were produced by the retired self-hosted backend. That production is not running, and no episode is currently hosted. Archived editions that kept their narration still play it.",
	},
} as const;

export default function StaticNoticePage({
	kind,
}: { kind: keyof typeof NOTICES }) {
	const n = NOTICES[kind];
	return (
		<>
			<Seo title={n.title} canonicalPath="/" />
			<main className="lg:pl-24">
				<div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-24">
					<h1 className="font-disp text-[42px] font-extrabold leading-[1.05] tracking-[-0.025em] max-w-[18ch]">
						{n.title}
					</h1>
					<p className="font-disp text-[17px] leading-[1.7] text-ink-soft max-w-[620px] mt-6">
						{n.body}
					</p>
					<Link
						to="/"
						className="inline-block mt-10 font-mono text-[11px] uppercase tracking-[0.18em] text-ink border border-ink px-3.5 py-2.5 hover:bg-ink hover:text-paper"
					>
						← Today's edition
					</Link>
				</div>
			</main>
		</>
	);
}
