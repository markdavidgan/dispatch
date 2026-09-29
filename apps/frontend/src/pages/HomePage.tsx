import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchSnapshot, fetchLive, IS_STATIC } from "@/lib/api";
import Seo from "@/components/Seo";
import { formatTimeLocalShort } from "@/lib/time";
import Masthead from "@/components/Masthead";
import Numeral from "@/components/Numeral";
import LeadHero from "@/components/LeadHero";
import Addendum from "@/components/Addendum";
import ProjectList from "@/components/ProjectList";
import AudioPlayer from "@/components/AudioPlayer";
import RefreshButton from "@/components/RefreshButton";
import FilingTicker from "@/components/FilingTicker";
import EditionDevelopments from "@/components/EditionDevelopments";
import EditionProvenance from "@/components/EditionProvenance";

function isoWeek(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export default function HomePage() {
  const [snapshot, setSnapshot] = useState<any>(null);
  const [live, setLive] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [snap, liveData] = await Promise.all([fetchSnapshot(), fetchLive()]);
        setSnapshot(snap);
        setLive(liveData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <>
        <Seo title="Today" canonicalPath="/" />
        <main className="max-w-[1400px] mx-auto px-4 sm:px-8 py-24 text-center">
          <p className="font-disp text-base text-ink-soft">Loading…</p>
        </main>
      </>
    );
  }

  const brief = snapshot?.brief;

  if (!brief) {
    return (
      <>
        <Seo title="Today" canonicalPath="/" />
        <main className="max-w-[1400px] mx-auto px-4 sm:px-8 py-24 text-center">
          <p className="font-disp text-base text-ink-soft mb-6">
            {IS_STATIC
              ? "No edition has been published yet."
              : "The newsroom hasn't filed yet."}
          </p>
          {!IS_STATIC && (
            <RefreshButton
              variant="button"
              label="Generate Briefing"
              onSuccess={() => window.location.reload()}
            />
          )}
        </main>
      </>
    );
  }

  const counts = {
    active: brief.projects.filter((p: any) => p.status === "active").length,
    held: brief.projects.filter((p: any) => p.status === "held").length,
  };

  const tickerRows = (snapshot?.recent_events ?? [])
    .slice(0, 12)
    .map((e: any, i: number) => ({
      time: formatTimeLocalShort(e.occurred_at),
      slug: e.project_slug,
      isLatest: i === 0,
    }));

  return (
    <>
      <Seo
        title={`Issue ${brief.issue_no}`}
        description={brief.lead_headline}
        canonicalPath="/"
      />
      <div className="lg:pl-24">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
          <Masthead
            issueNo={brief.issue_no}
            date={brief.date}
            filedAt={brief.filed_at ?? undefined}
            durationSec={brief.audio?.lead_duration_s ?? undefined}
          />
          <FilingTicker rows={tickerRows} />
          {!IS_STATIC && (
            <div className="flex items-center justify-end gap-3 py-2">
              <RefreshButton />
            </div>
          )}

          <main className="pt-12 pb-24 grid grid-cols-1 lg:grid-cols-[minmax(0,8fr)_minmax(0,3fr)] gap-16">
            <article>
              <Numeral
                issueNo={brief.issue_no}
                date={brief.date}
                activeCount={counts.active}
                heldCount={counts.held}
                eventsToday={brief.developments?.length ?? snapshot?.recent_events?.length ?? 0}
                countLabel={brief.developments ? "stories filed" : "events today"}
                weekNo={isoWeek(brief.date)}
              />
              {brief.audio?.lead_url && (
                <div className="-mt-6 mb-10">
                  <AudioPlayer
                    leadUrl={brief.audio.lead_url}
                    addendumUrl={brief.audio.addendum_url}
                  />
                </div>
              )}
              <LeadHero headline={brief.lead_headline} body={brief.lead_body} />
              {brief.addendums?.map((a: any, i: number) => (
                <Addendum key={`${a.filed_at}-${i}`} label={a.label} body={a.body} />
              ))}
              {brief.developments && (
                <EditionDevelopments
                  developments={brief.developments}
                  routine={brief.routine ?? []}
                  quiet={brief.edition_kind === "quiet"}
                />
              )}
              <ProjectList
                projects={brief.projects}
                liveStats={live?.projects}
              />
              {brief.edition_kind && (
                <EditionProvenance
                  kind={brief.edition_kind}
                  coverage={brief.coverage}
                  provenance={brief.provenance}
                  revision={brief.revision}
                  corrections={brief.corrections}
                  uncertainty={brief.uncertainty}
                />
              )}
            </article>

            <aside className="font-disp text-sm">
              <section className="mb-12">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.22em] text-ink pb-3 border-b border-ink mb-4.5 font-semibold flex justify-between">
                  Today
                  <span className="font-normal text-ink-mute">
                    {brief.date.slice(5).replace("-", "·")}
                  </span>
                </h3>
                <div className="grid grid-cols-2 border-t border-b border-hair">
                  <Cell
                    n={String(brief.developments?.length ?? snapshot?.recent_events?.length ?? 0)}
                    l={brief.developments ? "Stories" : "Events"}
                  />
                  <Cell n={String(counts.active)} l="Projects" />
                </div>
              </section>

              {snapshot?.episodes?.[0] && (
                <section className="mb-12">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.22em] text-ink pb-3 border-b border-ink mb-4.5 font-semibold flex justify-between">
                    Latest Transmission
                    <span className="font-normal text-ink-mute">Podcast</span>
                  </h3>
                  <div className="font-mono text-[64px] font-bold leading-[0.95] tracking-[-0.03em] text-ink tabular-nums">
                    {String(snapshot.episodes[0].episode_no ?? 0).padStart(3, "0")}
                  </div>
                  {snapshot.episodes[0].podcast_title ? (
                    <>
                      <div className="font-disp text-lg font-semibold leading-tight mt-2 mb-1">
                        {snapshot.episodes[0].podcast_title}
                      </div>
                      <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-mute mb-4">
                        {snapshot.episodes[0].title}
                      </div>
                    </>
                  ) : (
                    <div className="font-disp text-lg font-semibold leading-tight mt-2 mb-4">
                      {snapshot.episodes[0].title}
                    </div>
                  )}
                </section>
              )}

              <section>
                <Link
                  to="/briefings"
                  className="flex items-baseline justify-between py-4.5 border-t border-b border-ink font-disp text-lg font-semibold tracking-[-0.01em] text-ink hover:text-signal"
                >
                  All Briefings{" "}
                  <span className="font-mono text-[11px] tracking-[0.14em] text-ink-mute font-normal tabular-nums">
                    {brief.issue_no} →
                  </span>
                </Link>
              </section>
            </aside>
          </main>
        </div>
      </div>
      {import.meta.env.VITE_SHOW_GITHUB_LINK === "true" && (
        <footer className="border-t border-ink mt-8">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6 flex items-center justify-between">
            <a
              href="https://github.com/markdavidgan/dispatch"
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-mute hover:text-ink transition-colors"
            >
              Open source on GitHub ↗
            </a>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-mute">
              MIT License
            </span>
          </div>
        </footer>
      )}
    </>
  );
}

function Cell({ n, l }: { n: string; l: string }) {
  return (
    <div className="py-3.5 border-r border-hair-strong last:border-r-0 last:pl-4.5">
      <div className="font-disp text-[32px] font-bold leading-none tabular-nums">{n}</div>
      <div className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-ink-mute mt-1.5 font-medium">
        {l}
      </div>
    </div>
  );
}
