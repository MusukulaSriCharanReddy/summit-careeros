import { Check, ExternalLink } from 'lucide-react';
import { RESOURCES_BY_ID } from '../../data/catalog.ts';
import type { StrategistResult } from '../../types/career.ts';

interface LearnTabProps {
  strategist: StrategistResult;
  checks: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
}

export function LearnTab({ strategist, checks, onToggleCheck }: LearnTabProps) {
  return (
    <div className="space-y-8">
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Skill map & verified resources</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Current level vs. target level (out of 5). Every link comes from Summit’s verified free & trusted resource directory.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {strategist.skills.map((skill) => {
            const currentPct = (skill.current / 5) * 100;
            const targetPct = (skill.target / 5) * 100;
            const verifiedResources = skill.resource_ids
              .map((id) => RESOURCES_BY_ID[id])
              .filter(Boolean);

            return (
              <div key={skill.name} className="py-5 first:pt-1 last:pb-1 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-slate-900">{skill.name}</h3>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        skill.priority === 'High'
                          ? 'text-sky-700'
                          : skill.priority === 'Medium'
                          ? 'text-slate-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {skill.priority} priority
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600">
                    Current {skill.current}/5 → Target {skill.target}/5
                  </div>
                </div>

                {/* Dual visual bar: target track in light sky, current progress in solid sky */}
                <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-200 rounded-full"
                    style={{ width: `${targetPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-600 rounded-full transition-all duration-300"
                    style={{ width: `${currentPct}%` }}
                  />
                </div>

                {verifiedResources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                    <span className="text-xs text-slate-500">Learn with:</span>
                    {verifiedResources.map((res) => (
                      <a
                        key={res.id}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline underline-offset-2"
                      >
                        <span>{res.title}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Your 7-day starter plan</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Small daily actions sized for your weekly schedule. Check off each day as you go.
          </p>
        </div>

        <ul className="divide-y divide-slate-100">
          {strategist.daily_plan.map((item, idx) => {
            const checkKey = `daily-${idx}`;
            const isChecked = Boolean(checks[checkKey]);
            return (
              <li key={checkKey}>
                <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50/80 -mx-3 px-3 rounded-xl transition-colors">
                  <div className="flex items-start gap-3">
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
                    <div className="space-y-0.5">
                      <div className="text-xs font-medium text-sky-700">{item.day}</div>
                      <p
                        className={`text-sm leading-relaxed ${
                          isChecked ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {item.task}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0 pt-0.5">
                    {item.minutes} min
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

interface BuildTabProps {
  strategist: StrategistResult;
}

export function BuildTab({ strategist }: BuildTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Build & showcase projects</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Three practical projects from beginner to advanced. Real work speaks louder than certificates.
        </p>
      </div>

      <div className="space-y-5">
        {strategist.projects.map((project, idx) => (
          <article
            key={`${project.title}-${idx}`}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums text-sky-700 font-medium">
                  Project 0{idx + 1}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">{project.level}</span>
                {project.skills.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{project.skills.join(', ')}</span>
                  </>
                )}
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{project.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{project.description}</p>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-500">Step-by-step build guide</h4>
              <ol className="space-y-2">
                {project.steps.map((step, sIdx) => (
                  <li key={sIdx} className="flex items-start gap-2.5 text-sm text-slate-800">
                    <span className="font-mono tabular-nums text-xs text-sky-700 font-semibold mt-0.5 shrink-0">
                      {sIdx + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/70 text-sm text-slate-800 leading-relaxed">
              <span className="font-semibold text-sky-900">GitHub showcase tip: </span>
              {project.showcase}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
