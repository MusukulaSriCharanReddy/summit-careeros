import { useRef, type KeyboardEvent } from 'react';
import { getStageLabel, OPPORTUNITIES_BY_ID, RESOURCES_BY_ID } from '../data/catalog.ts';
import type {
  CareerPlan,
  ChatMessage,
  DashboardTab,
  TrackerItem,
  UserProfile,
} from '../types/career.ts';
import { MountainPeakLogo } from './Header.tsx';
import { DiscoverTab, RoadmapTab } from './tabs/DiscoverRoadmapTabs.tsx';
import { BuildTab, LearnTab } from './tabs/LearnBuildTabs.tsx';
import { IdentityTab, OpportunitiesTab } from './tabs/OpportunitiesIdentityTabs.tsx';
import { AgentTab, JobsTab } from './tabs/JobsAgentTabs.tsx';

const TABS: { id: DashboardTab; num: string; label: string }[] = [
  { id: 'discover', num: '1', label: 'Discover' },
  { id: 'roadmap', num: '2', label: 'Roadmap' },
  { id: 'learn', num: '3', label: 'Learn & Upskill' },
  { id: 'build', num: '4', label: 'Build & Showcase' },
  { id: 'opportunities', num: '5', label: 'Opportunities' },
  { id: 'identity', num: '6', label: 'Professional Identity' },
  { id: 'jobs', num: '7', label: 'Internships & Jobs' },
  { id: 'agent', num: '8', label: 'AI Career Agent' },
];

interface DashboardScreenProps {
  profile: UserProfile;
  plan: CareerPlan;
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  checks: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
  tracker: TrackerItem[];
  onTrackOpportunity: (opportunityId: string, name: string, url: string) => void;
  onAddTrackerItem: (item: Omit<TrackerItem, 'id'>) => void;
  onUpdateTrackerItem: (id: string, patch: Partial<TrackerItem>) => void;
  onDeleteTrackerItem: (id: string) => void;
  chat: ChatMessage[];
  onUpdateChat: (messages: ChatMessage[]) => void;
}

export function DashboardScreen({
  profile,
  plan,
  activeTab,
  onSelectTab,
  checks,
  onToggleCheck,
  tracker,
  onTrackOpportunity,
  onAddTrackerItem,
  onUpdateTrackerItem,
  onDeleteTrackerItem,
  chat,
  onUpdateChat,
}: DashboardScreenProps) {
  const { strategist, scoutCoach } = plan;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  /** Supports WAI-ARIA keyboard navigation across the 8 Career OS tabs. */
  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % TABS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = TABS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      onSelectTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  // Compute dynamic Progress % from all checkboxes (Roadmap goals + 7-day plan + 5 weekly tasks)
  const allCheckKeys: string[] = [];
  strategist.roadmap.forEach((phase, pIdx) => {
    phase.goals.forEach((_, gIdx) => {
      allCheckKeys.push(`roadmap-${pIdx}-${gIdx}`);
    });
  });
  strategist.daily_plan.forEach((_, dIdx) => {
    allCheckKeys.push(`daily-${dIdx}`);
  });
  scoutCoach.weekly_plan.forEach((_, wIdx) => {
    allCheckKeys.push(`weekly-${wIdx}`);
  });

  const completedCount = allCheckKeys.filter((k) => Boolean(checks[k])).length;
  const totalCount = allCheckKeys.length || 1;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Top Overview Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 sm:p-8 space-y-6 print-break-avoid">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>{getStageLabel(profile.stage)}</span>
              {profile.details && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.details}</span>
                </>
              )}
              {profile.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.location}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{profile.hoursPerWeek} hrs/week</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              {profile.name}’s path → <span className="text-sky-700">{strategist.chosen_career}</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {strategist.summary}
            </p>
          </div>

          {/* Readiness & Progress Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 lg:w-64 shrink-0 lg:border-l lg:border-slate-100 lg:pl-6">
            <div className="space-y-1">
              <div className="text-xs text-slate-500">Readiness score</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
                  {scoutCoach.readiness.score}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">/ 100</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Plan progress</span>
                <span className="font-mono tabular-nums font-semibold text-sky-700">
                  {progressPct}%
                </span>
              </div>
              <div
                className="h-2 bg-slate-100 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall career plan progress"
              >
                <div
                  className="h-full bg-sky-600 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {completedCount} of {totalCount} steps done
              </div>
            </div>
          </div>
        </div>

        {/* Highlighted Most Important Next Step */}
        <div className="p-4 sm:p-5 rounded-xl bg-sky-50/80 border border-sky-200/80 space-y-1">
          <div className="text-xs font-semibold text-sky-800">Most important next step</div>
          <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed">
            {strategist.next_step_advice}
          </p>
        </div>
      </section>

      {/* Main Interactive Workspace (hidden when printing so clean print report renders below) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start no-print">
        {/* Left Sidebar with 8 Numbered Tabs */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24">
          <div
            role="tablist"
            aria-label="Career OS sections"
            className="bg-white rounded-2xl border border-slate-200/80 p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
          >
            {TABS.map((tab, idx) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => onSelectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-sky-50 text-sky-800 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span
                    className={`font-mono tabular-nums text-xs w-4 shrink-0 ${
                      active ? 'text-sky-600 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {tab.num}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Tab Content */}
        <main
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
          className="lg:col-span-9 min-w-0"
        >
          {activeTab === 'discover' && (
            <DiscoverTab profile={profile} strategist={strategist} />
          )}
          {activeTab === 'roadmap' && (
            <RoadmapTab
              strategist={strategist}
              checks={checks}
              onToggleCheck={onToggleCheck}
            />
          )}
          {activeTab === 'learn' && (
            <LearnTab
              strategist={strategist}
              checks={checks}
              onToggleCheck={onToggleCheck}
            />
          )}
          {activeTab === 'build' && <BuildTab strategist={strategist} />}
          {activeTab === 'opportunities' && (
            <OpportunitiesTab
              scoutCoach={scoutCoach}
              tracker={tracker}
              onTrackOpportunity={onTrackOpportunity}
            />
          )}
          {activeTab === 'identity' && <IdentityTab scoutCoach={scoutCoach} />}
          {activeTab === 'jobs' && (
            <JobsTab
              profile={profile}
              strategist={strategist}
              scoutCoach={scoutCoach}
              tracker={tracker}
              onAddTrackerItem={onAddTrackerItem}
              onUpdateTrackerItem={onUpdateTrackerItem}
              onDeleteTrackerItem={onDeleteTrackerItem}
            />
          )}
          {activeTab === 'agent' && (
            <AgentTab
              profile={profile}
              strategist={strategist}
              scoutCoach={scoutCoach}
              checks={checks}
              onToggleCheck={onToggleCheck}
              chat={chat}
              onUpdateChat={onUpdateChat}
            />
          )}
        </main>
      </div>

      {/* Print-only comprehensive report for Save as PDF */}
      <div className="hidden print-only space-y-8 text-slate-900">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-300">
          <MountainPeakLogo className="w-5 h-5" />
          <span className="font-display font-semibold text-base">
            Summit · AI Career OS — Personal Plan for {profile.name}
          </span>
        </div>

        <section className="space-y-3 print-break-avoid">
          <h2 className="text-lg font-semibold">1. Career Options</h2>
          {strategist.careers.map((c) => (
            <div key={c.title} className="p-3 border border-slate-200 rounded-lg space-y-1">
              <div className="font-semibold text-sm">
                {c.title} ({c.fit}% fit · {c.type})
              </div>
              <p className="text-xs text-slate-700">{c.why}</p>
              <p className="text-xs text-slate-600">
                Entry: {c.entry_route} | Salary: {c.salary_india}
              </p>
            </div>
          ))}
        </section>

        <section className="space-y-3 print-break-avoid">
          <h2 className="text-lg font-semibold">2. 4-Phase Roadmap</h2>
          {strategist.roadmap.map((p, i) => (
            <div key={i} className="p-3 border border-slate-200 rounded-lg space-y-1">
              <div className="font-semibold text-sm">
                {p.phase} ({p.timeframe})
              </div>
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {p.goals.map((g, gi) => (
                  <li key={gi}>{g}</li>
                ))}
              </ul>
              <div className="text-xs font-medium">Milestone: {p.milestone}</div>
            </div>
          ))}
        </section>

        <section className="space-y-2 print-break-avoid">
          <h2 className="text-lg font-semibold">3. Skills & Verified Resources</h2>
          {strategist.skills.map((s) => (
            <div key={s.name} className="text-xs">
              <strong>{s.name}</strong> ({s.current}/5 → {s.target}/5, {s.priority}):{' '}
              {s.resource_ids
                .map((id) => RESOURCES_BY_ID[id])
                .filter(Boolean)
                .map((r) => `${r.title} (${r.url})`)
                .join(', ')}
            </div>
          ))}
        </section>

        <section className="space-y-2 print-break-avoid">
          <h2 className="text-lg font-semibold">4. Recommended Projects</h2>
          {strategist.projects.map((proj) => (
            <div key={proj.title} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="font-semibold">
                {proj.title} ({proj.level})
              </div>
              <p>{proj.description}</p>
              <p>Showcase: {proj.showcase}</p>
            </div>
          ))}
        </section>

        <section className="space-y-2 print-break-avoid">
          <h2 className="text-lg font-semibold">5. Verified Opportunities</h2>
          {scoutCoach.opportunities.map((o) => {
            const cat = OPPORTUNITIES_BY_ID[o.id];
            if (!cat) return null;
            return (
              <div key={o.id} className="text-xs">
                <strong>{cat.name}</strong> ({cat.url}) — {o.why} First step: {o.action}
              </div>
            );
          })}
        </section>

        <section className="space-y-2 print-break-avoid">
          <h2 className="text-lg font-semibold">6. This Week’s 5-Task Plan</h2>
          <ul className="list-disc pl-5 text-xs space-y-1">
            {scoutCoach.weekly_plan.map((w, i) => (
              <li key={i}>
                {w.task} ({w.pillar} · {w.effort})
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
