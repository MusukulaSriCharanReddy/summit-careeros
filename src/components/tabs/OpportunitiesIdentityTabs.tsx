import { useState } from 'react';
import { Check, ChevronDown, Copy, ExternalLink, Plus } from 'lucide-react';
import { OPPORTUNITIES_BY_ID } from '../../data/catalog.ts';
import type { ScoutCoachResult, TrackerItem } from '../../types/career.ts';

interface OpportunitiesTabProps {
  scoutCoach: ScoutCoachResult;
  tracker: TrackerItem[];
  onTrackOpportunity: (opportunityId: string, name: string, url: string) => void;
}

export function OpportunitiesTab({
  scoutCoach,
  tracker,
  onTrackOpportunity,
}: OpportunitiesTabProps) {
  const trackedIds = new Set(tracker.map((t) => t.opportunityId).filter(Boolean));
  const validPicks = scoutCoach.opportunities
    .map((pick) => ({
      pick,
      catalog: OPPORTUNITIES_BY_ID[pick.id],
    }))
    .filter((entry) => Boolean(entry.catalog));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">Verified opportunities for your stage</h2>
        <p className="text-sm text-slate-500">
          Every link below comes directly from Summit’s verified directory.
        </p>
        <div className="px-4 py-3 rounded-xl bg-sky-50/70 border border-sky-200/70 text-sm text-slate-700">
          Note: dates change every year — confirm details on the official site; you apply yourself.
        </div>
      </div>

      {validPicks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-600">
          No verified opportunities were matched for this plan yet. You can add any opportunity manually in the Internships & Jobs tab.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {validPicks.map(({ pick, catalog }) => {
            const isTracked = trackedIds.has(catalog.id);
            return (
              <article
                key={catalog.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500">{catalog.category}</div>
                    <h3 className="text-base font-semibold text-slate-900">{catalog.name}</h3>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{pick.why}</p>

                  <div className="pt-3 border-t border-slate-100 text-sm text-slate-700">
                    <span className="font-medium text-slate-900">First step: </span>
                    {pick.action}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <a
                    href={catalog.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-800 hover:underline underline-offset-2 whitespace-nowrap"
                  >
                    <span>Open site</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onTrackOpportunity(catalog.id, catalog.name, catalog.url)}
                    disabled={isTracked}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isTracked
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50/50 cursor-pointer'
                    }`}
                  >
                    {isTracked ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tracked</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Track</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface IdentityTabProps {
  scoutCoach: ScoutCoachResult;
}

export function IdentityTab({ scoutCoach }: IdentityTabProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openQuestionIdx, setOpenQuestionIdx] = useState<number | null>(0);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard fallback ignored quietly
    }
  };

  const { identity, interview } = scoutCoach;

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Your professional identity</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Honest, stage-appropriate wording you can copy into LinkedIn, GitHub, or your first resume.
          </p>
        </div>

        {/* Headline */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">Headline</h3>
            <CopyButton
              copied={copiedKey === 'headline'}
              onClick={() => handleCopy('headline', identity.headline)}
            />
          </div>
          <p className="text-base font-medium text-slate-900 leading-relaxed">
            {identity.headline}
          </p>
        </div>

        {/* About */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">About summary</h3>
            <CopyButton
              copied={copiedKey === 'about'}
              onClick={() => handleCopy('about', identity.about)}
            />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {identity.about}
          </p>
        </div>

        {/* Resume bullets */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">Resume / bio bullets</h3>
            <CopyButton
              copied={copiedKey === 'bullets'}
              onClick={() =>
                handleCopy(
                  'bullets',
                  identity.resume_bullets.map((b) => `• ${b}`).join('\n')
                )
              }
            />
          </div>
          <ul className="space-y-2.5">
            {identity.resume_bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="text-sky-600 mt-1 shrink-0">•</span>
                <span className="leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Portfolio sections */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">Portfolio & GitHub sections</h3>
            <CopyButton
              copied={copiedKey === 'portfolio'}
              onClick={() =>
                handleCopy(
                  'portfolio',
                  identity.portfolio_sections.map((s, i) => `${i + 1}. ${s}`).join('\n')
                )
              }
            />
          </div>
          <ol className="space-y-2">
            {identity.portfolio_sections.map((section, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="font-mono tabular-nums text-xs font-semibold text-sky-700 mt-0.5 shrink-0">
                  0{idx + 1}.
                </span>
                <span className="leading-relaxed">{section}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Interview Q&A Accordion */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Interview & admission Q&A prep</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Click any question to read a practical answering tip.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
          {interview.map((item, idx) => {
            const isOpen = openQuestionIdx === idx;
            const panelId = `interview-tip-${idx}`;
            return (
              <div key={idx} className="bg-white">
                <button
                  type="button"
                  onClick={() => setOpenQuestionIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/90 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-medium text-slate-900">
                    <span className="font-mono tabular-nums text-xs text-slate-400 mr-2">
                      Q{idx + 1}
                    </span>
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-sky-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="px-4 pb-4 pt-1 text-sm text-slate-700 leading-relaxed bg-sky-50/40"
                  >
                    <span className="font-medium text-sky-900">Tip: </span>
                    {item.tip}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function CopyButton({ copied, onClick }: { copied: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
        copied
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}
