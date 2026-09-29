import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchBriefings } from "@/lib/api";
import Seo from "@/components/Seo";

export default function BriefingsPage() {
  const [briefings, setBriefings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchBriefings();
        setBriefings(Array.isArray(data) ? data : (data.briefings ?? []));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <>
      <Seo
        title="Briefings"
        description="Archive of daily editorial briefings on tracked public software projects, each with its sources."
        canonicalPath="/briefings"
      />
      <main className="lg:pl-24">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12">
        <section className="pb-6 border-b border-ink mb-8">
          <h1 className="font-disp text-[42px] font-extrabold leading-[1.05] tracking-[-0.025em]">Briefings</h1>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-mute mt-2.5">
            The archive · {briefings.length} filed
          </p>
          {briefings.some((b) => b.edition_kind === "legacy") && (
            <p className="font-disp text-[15px] leading-[1.6] text-ink-soft mt-4 max-w-[640px]">
              Issues marked <span className="font-mono text-[11px] uppercase tracking-[0.14em]">Legacy</span> were
              produced by the retired self-hosted backend in May 2026 and do not carry per-item source links. Later
              issues are committed editions with a source for every development.
            </p>
          )}
        </section>

        {loading ? (
          <p className="font-disp text-base text-ink-soft italic">Loading…</p>
        ) : briefings.length === 0 ? (
          <p className="font-disp text-base text-ink-soft italic">
            The newsroom hasn&apos;t filed yet. Check back after the daily synthesis.
          </p>
        ) : (
          <ul>
            {briefings.map((b) => (
              <li key={b.date}>
                <Link
                  to={`/briefings/${b.date}`}
                  className="grid grid-cols-[72px_1fr] sm:grid-cols-[120px_1fr_auto] gap-x-4 sm:gap-x-6 gap-y-1 sm:gap-y-0 items-center py-5 border-b border-hair hover:bg-paper-deep"
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal font-semibold tabular-nums row-start-1 col-start-1 flex flex-col">
                    <span>#{String(b.issue_no).padStart(3, "0")}</span>
                    <span className="text-[9.5px] tracking-[0.18em] text-ink-mute uppercase mt-1 font-normal">{b.date}</span>
                    {b.edition_kind === "legacy" && (
                      <span className="text-[9px] tracking-[0.18em] text-ink-mute uppercase mt-1 font-normal">Legacy</span>
                    )}
                    {b.edition_kind === "quiet" && (
                      <span className="text-[9px] tracking-[0.18em] text-ink-mute uppercase mt-1 font-normal">Quiet day</span>
                    )}
                  </span>
                  <span className="font-disp text-lg leading-[1.35] font-medium tracking-[-0.005em] text-ink row-start-1 col-start-2">
                    {b.lead_headline}
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-mute font-medium sm:text-right row-start-2 col-start-2 sm:row-start-1 sm:col-start-3 whitespace-nowrap">
                    {b.edition_kind === "legacy" ? `${b.active_count} projects` : `${b.active_count} covered`} · {b.filed_at}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
    </>
  );
}
