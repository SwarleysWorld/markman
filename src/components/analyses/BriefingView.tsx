import type { AnalysisResult } from "@/lib/ai/schema";
import type { PatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";
import { RegulatoryEnrichmentPanel } from "./RegulatoryEnrichmentPanel";

export function DisclaimerBanner() {
  return (
    <div className="rounded-md border border-caution-500/30 bg-caution-500/10 px-4 py-3 text-sm text-caution-600 dark:text-caution-500">
      Technical triage only — this is not legal advice and never states an infringement or validity conclusion. Use
      it to get oriented; the legal judgment is yours.
    </div>
  );
}

export function BriefingView({
  result,
  regulatoryEnrichment = null,
}: {
  result: AnalysisResult;
  regulatoryEnrichment?: Record<string, PatentHorizonEnrichment> | null;
}) {
  if (result.type === "declined") {
    return (
      <div className="flex flex-col gap-4">
        <RegulatoryEnrichmentPanel regulatoryEnrichment={regulatoryEnrichment} />
        <DisclaimerBanner />
        <div className="rounded-md border border-danger-500/30 bg-danger-500/10 px-4 py-3 text-sm">
          <p className="font-medium text-danger-600 dark:text-danger-500">This request was outside what Markman does.</p>
          <p className="mt-1 text-black/70 dark:text-white/70">{result.declinedReason}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <RegulatoryEnrichmentPanel regulatoryEnrichment={regulatoryEnrichment} />
      <DisclaimerBanner />

      {result.patentSummaries && result.patentSummaries.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold tracking-wide text-black/50 uppercase dark:text-white/50">
            What each patent covers
          </h2>
          <div className="flex flex-col gap-4">
            {result.patentSummaries.map((p) => (
              <div key={p.patentIdentifier} className="rounded-md border border-black/10 p-4 dark:border-white/10">
                <p className="font-mono text-xs text-black/50 dark:text-white/50">{p.patentIdentifier}</p>
                {p.title && <h3 className="mt-0.5 font-medium">{p.title}</h3>}
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{p.plainLanguageSummary}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {result.referenceCoverage && result.referenceCoverage.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-black/50 uppercase dark:text-white/50">
            Reference coverage ({result.referenceCoverage.length})
          </h2>
          <div className="flex flex-col divide-y divide-black/10 rounded-md border border-black/10 dark:divide-white/10 dark:border-white/10">
            {result.referenceCoverage.map((r) => (
              <div key={r.referenceIdentifier} className="flex items-start gap-3 px-3 py-2 text-sm">
                <span
                  className={
                    r.hasNotableOverlap
                      ? "mt-0.5 shrink-0 rounded-full bg-brand-500/15 px-2 py-0.5 text-xs font-medium text-brand-600 dark:text-brand-400"
                      : "mt-0.5 shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-black/50 dark:bg-white/10 dark:text-white/50"
                  }
                >
                  {r.hasNotableOverlap ? "Overlap found" : "No notable overlap"}
                </span>
                <div>
                  <span className="font-mono text-xs text-black/50 dark:text-white/50">
                    {r.referenceIdentifier}
                  </span>
                  <p className="text-black/70 dark:text-white/70">{r.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {result.elementComparison && result.elementComparison.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">
            Element-by-element comparison
          </h2>
          <div className="overflow-x-auto rounded-md border border-black/10 dark:border-white/10">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-xs text-black/50 uppercase dark:border-white/10 dark:text-white/50">
                  <th className="px-3 py-2 font-medium">Claim element</th>
                  <th className="px-3 py-2 font-medium">Plain-English explanation</th>
                  <th className="px-3 py-2 font-medium">Matching reference(s)</th>
                </tr>
              </thead>
              <tbody>
                {result.elementComparison.map((row) => (
                  <tr key={row.subjectElementNumber} className="border-b border-black/5 align-top last:border-b-0 dark:border-white/5">
                    <td className="px-3 py-2">
                      <span className="font-mono text-xs text-black/50 dark:text-white/50">
                        [{row.subjectElementNumber}]
                      </span>{" "}
                      {row.subjectElementText}
                    </td>
                    <td className="px-3 py-2 text-black/70 dark:text-white/70">{row.explanation}</td>
                    <td className="px-3 py-2">
                      {row.matches.length === 0 ? (
                        <span className="text-black/40 dark:text-white/40">None</span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {row.matches.map((m, i) => (
                            <div key={i}>
                              <span className="font-mono text-xs text-black/50 dark:text-white/50">
                                {m.referenceIdentifier}:
                              </span>{" "}
                              <span className="text-black/70 dark:text-white/70">{m.elementText}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result.relatedConcepts && result.relatedConcepts.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">
            Where the claim language appears related
          </h2>
          <div className="flex flex-col gap-4">
            {result.relatedConcepts.map((c, i) => (
              <div
                key={i}
                className="rounded-md border border-brand-500/30 bg-brand-500/5 p-4"
              >
                <h3 className="font-medium">{c.concept}</h3>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{c.explanation}</p>
                {c.claimLanguage.length > 0 && (
                  <div className="mt-3 flex flex-col gap-2">
                    {c.claimLanguage.map((cl, j) => (
                      <blockquote
                        key={j}
                        className="border-l-2 border-brand-500/50 pl-3 text-sm text-black/70 italic dark:text-white/70"
                      >
                        <span className="mr-1 font-mono text-xs not-italic text-black/40 dark:text-white/40">
                          {cl.patentIdentifier}:
                        </span>
                        {cl.excerpt}
                      </blockquote>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {result.technicalBackground && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-black/50 uppercase dark:text-white/50">
            Technical background
          </h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.technicalBackground}</p>
        </section>
      )}

      {result.worthCloserLook && result.worthCloserLook.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-black/50 uppercase dark:text-white/50">
            Worth a closer look
          </h2>
          <ul className="flex flex-col gap-3">
            {result.worthCloserLook.map((item, i) => (
              <li key={i} className="rounded-md border border-black/10 p-3 text-sm dark:border-white/10">
                <p className="font-medium">{item.topic}</p>
                <p className="mt-1 text-black/70 dark:text-white/70">{item.whyItMightMatter}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
