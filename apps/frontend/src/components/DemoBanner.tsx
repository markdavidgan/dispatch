/**
 * Static-publication banner — shown on every page of the public deployment.
 *
 * States plainly how the publication is made so readers never mistake it for
 * a live, self-updating service. Self-hosted instances never render it.
 */
export function DemoBanner() {
  return (
    <div className="bg-paper-deep border-b border-hair-strong text-center py-2 px-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
        Text edition · each issue is a reviewed file committed to{" "}
        <a
          href="https://github.com/markdavidgan/dispatch/tree/main/content"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          GitHub
        </a>{" "}
        · audio paused
      </p>
    </div>
  );
}
