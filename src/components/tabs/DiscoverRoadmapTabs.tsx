import { Check } from 'lucide-react';
import { RIASEC_ITEMS } from '../../data/catalog.ts';
import type { RiasecAnswer, StrategistResult, UserProfile } from '../../types/career.ts';

interface DiscoverTabProps {
  profile: UserProfile;
  strategist: StrategistResult;
}

const RIASEC_SCORE: Record<RiasecAnswer, number> = {
  No: 20,
  Somewhat: 60,
  'Love it': 100,
};

export function DiscoverTab({ profile, strategist }: DiscoverTabProps) {
  const chosenLower = strategist.chosen_career.trim().toLowerCase();

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Recommended career paths</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Three realistic options matched to your interests, strengths, and stage. Salaries are approximate India ranges.
          </p>
        </div>

        <div className="space-y-4">
          {strategist.careers.map((career, idx) => {
            const isBestFit =
              idx === 0 || career.title.trim().toLowerCase() === chosenLower;

            return (
              <article
                key={career.title}
                className={`rounded-2xl p-6 transition-colors ${
                  isBestFit
                    ? 'bg-sky-50/60 border border-sky-200/90'
                    : 'bg-white border border-slate-200/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {isBestFit && (
                        <>
                          <span className="font-semibold text-sky-700">Best fit</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{career.type} field</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">{career.title}</h3>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="text-2xl font-mono tabular-nums font-semibold text-sky-700">
                      {career.fit}%
                    </div>
                    <div className="text-xs text-slate-500">Profile fit</div>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-700 leading-relaxed">{career.why}</p>

                <dl className="mt-5 pt-5 border-t border-slate-200/70 grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">How to get in</dt>
                    <dd className="mt-1 text-sm text-slate-900 leading-relaxed">
                      {career.entry_route}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Approx. salary (India)</dt>
                    <dd className="mt-1 text-sm font-mono tabular-nums text-slate-900">
                      {career.salary_india}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Future outlook</dt>
                    <dd className="mt-1 text-sm text-slate-900 leading-relaxed">
                      {career.outlook}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Your interest-check summary</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Based on your Quick Interest Check (RIASEC) answers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {RIASEC_ITEMS.map((item) => {
            const answer = profile.riasec[item.key];
            const pct = RIASEC_SCORE[answer];
            return (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900">
                    {item.label}{' '}
                    <span className="font-normal text-slate-500">· {item.statement}</span>
                  </span>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      answer === 'Love it'
                        ? 'text-sky-700'
                        : answer === 'Somewhat'
                        ? 'text-slate-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {answer}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      answer === 'Love it'
                        ? 'bg-sky-600'
                        : answer === 'Somewhat'
                        ? 'bg-sky-300'
                        : 'bg-slate-200'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface RoadmapTabProps {
  strategist: StrategistResult;
  checks: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
}

export function RoadmapTab({ strategist, checks, onToggleCheck }: RoadmapTabProps) {
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Your 4-phase roadmap</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Tick off goals as you complete them. Your top progress bar updates automatically.
          </p>
        </div>

        <div className="relative space-y-5">
          {strategist.roadmap.map((phase, phaseIdx) => {
            const completedInPhase = phase.goals.filter(
              (_, goalIdx) => checks[`roadmap-${phaseIdx}-${goalIdx}`]
            ).length;

            return (
              <div
                key={`${phase.phase}-${phaseIdx}`}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-medium text-sky-700">
                        Phase 0{phaseIdx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{phase.timeframe}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                      {phase.phase}
                    </h3>
                  </div>

                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {completedInPhase}/{phase.goals.length} goals done
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {phase.goals.map((goal, goalIdx) => {
                    const checkKey = `roadmap-${phaseIdx}-${goalIdx}`;
                    const isChecked = Boolean(checks[checkKey]);
                    return (
                      <li key={checkKey}>
                        <label className="flex items-start gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-slate-50/90 transition-colors cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => onToggleCheck(checkKey)}
                            className="sr-only peer"
                          />
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-600 peer-focus-visible:ring-offset-2 ${
                              isChecked
                                ? 'bg-sky-600 border-sky-600 text-white'
                                : 'bg-white border-slate-300 text-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </span>
                          <span
                            className={`text-sm leading-relaxed ${
                              isChecked ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {goal}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-baseline gap-1.5 text-sm">
                  <span className="font-medium text-sky-800 shrink-0">Milestone:</span>
                  <span className="text-slate-700">{phase.milestone}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Alternative paths to keep in mind</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Good plans always include thoughtful backup options if your interests evolve.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {strategist.alternatives.map((alt, idx) => (
            <div key={`${alt.title}-${idx}`} className="py-4 first:pt-1 last:pb-0 space-y-1">
              <h3 className="text-base font-semibold text-slate-900">{alt.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                <span className="font-medium text-slate-800">When to consider: </span>
                {alt.when}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
