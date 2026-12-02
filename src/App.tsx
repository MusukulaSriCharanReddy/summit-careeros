import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AgentPipelineScreen,
  type PipelineAgent,
} from './components/AgentPipelineScreen.tsx';
import { DashboardScreen } from './components/DashboardScreen.tsx';
import { Header } from './components/Header.tsx';
import { OnboardingScreen } from './components/OnboardingScreen.tsx';
import { DEFAULT_PROFILE } from './data/catalog.ts';
import {
  clearAllStoredState,
  loadStoredState,
  saveChat,
  saveChecks,
  savePlan,
  saveProfile,
  saveTab,
  saveTracker,
} from './lib/storage.ts';
import type {
  CareerPlan,
  ChatMessage,
  DashboardTab,
  ScoutCoachResult,
  StrategistResult,
  TrackerItem,
  UserProfile,
} from './types/career.ts';

type Screen = 'onboarding' | 'pipeline' | 'dashboard';

const INITIAL_AGENTS: PipelineAgent[] = [
  {
    id: 'analyst',
    name: 'Profile Analyst',
    role: 'Reviewing your stage, strengths, and interest check',
    status: 'waiting',
  },
  {
    id: 'strategist',
    name: 'Career Strategist',
    role: 'Mapping careers, stream advice, roadmap, skills, and projects',
    status: 'waiting',
  },
  {
    id: 'scout',
    name: 'Opportunity Scout',
    role: 'Matching verified Indian hackathons, scholarships, and portals',
    status: 'waiting',
  },
  {
    id: 'coach',
    name: 'Identity Coach',
    role: 'Drafting your headline, starter resume bullets, and interview prep',
    status: 'waiting',
  },
  {
    id: 'planner',
    name: 'Weekly Planner',
    role: 'Scoring readiness and building your 5-task weekly action plan',
    status: 'waiting',
  },
];

export default function App() {
  const initial = loadStoredState();

  const [profile, setProfile] = useState<UserProfile>(
    initial.profile ?? DEFAULT_PROFILE
  );
  const [plan, setPlan] = useState<CareerPlan | null>(initial.plan);
  const [checks, setChecks] = useState<Record<string, boolean>>(initial.checks);
  const [tracker, setTracker] = useState<TrackerItem[]>(initial.tracker);
  const [chat, setChat] = useState<ChatMessage[]>(initial.chat);
  const [activeTab, setActiveTab] = useState<DashboardTab>(initial.tab);
  const [screen, setScreen] = useState<Screen>(
    initial.plan && initial.profile ? 'dashboard' : 'onboarding'
  );

  // Pipeline state
  const [agents, setAgents] = useState<PipelineAgent[]>(INITIAL_AGENTS);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const cachedStrategistRef = useRef<StrategistResult | null>(null);
  const pipelineInFlightRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const setAgentStatuses = (map: Record<string, PipelineAgent['status']>) => {
    setAgents((prev) =>
      prev.map((a) => (map[a.id] ? { ...a, status: map[a.id] } : a))
    );
  };

  /** Executes Agent Call A (Strategist) followed by Agent Call B (Scout/Coach/Planner). */
  const runPipeline = useCallback(async (targetProfile: UserProfile, reuseStrategist = false) => {
    if (pipelineInFlightRef.current) return;
    pipelineInFlightRef.current = true;
    clearTimers();
    setPipelineError(null);
    setScreen('pipeline');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!reuseStrategist) {
      cachedStrategistRef.current = null;
      setAgents(
        INITIAL_AGENTS.map((a) => ({
          ...a,
          status: a.id === 'analyst' ? 'running' : 'waiting',
        }))
      );
    }

    const parsePipelineJson = async <T,>(res: Response, fallback: string): Promise<T> => {
      const raw = await res.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = null;
      }
      if (!res.ok) {
        const msg =
          typeof parsed === 'object' &&
          parsed !== null &&
          'error' in parsed &&
          typeof (parsed as { error?: unknown }).error === 'string'
            ? (parsed as { error: string }).error
            : fallback;
        throw new Error(msg);
      }
      if (!parsed || typeof parsed !== 'object') {
        throw new Error(fallback);
      }
      return parsed as T;
    };

    try {
      let strategistData = reuseStrategist ? cachedStrategistRef.current : null;

      // Agent Call A: Profile Analyst -> Career Strategist
      if (!strategistData) {
        const t1 = window.setTimeout(() => {
          setAgentStatuses({ analyst: 'done', strategist: 'running' });
        }, 700);
        timersRef.current.push(t1);

        const resA = await fetch('/api/career/strategist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ profile: targetProfile }),
        });
        strategistData = await parsePipelineJson<StrategistResult>(
          resA,
          'Career Strategist could not finish right now. Please try again.'
        );
        cachedStrategistRef.current = strategistData;
      }

      clearTimers();
      setAgentStatuses({
        analyst: 'done',
        strategist: 'done',
        scout: 'running',
        coach: 'waiting',
        planner: 'waiting',
      });

      // Agent Call B: Opportunity Scout -> Identity Coach -> Weekly Planner
      const t2 = window.setTimeout(() => {
        setAgentStatuses({ scout: 'done', coach: 'running' });
      }, 1500);
      const t3 = window.setTimeout(() => {
        setAgentStatuses({ coach: 'done', planner: 'running' });
      }, 3200);
      timersRef.current.push(t2, t3);

      const resB = await fetch('/api/career/scout-coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          profile: targetProfile,
          strategist: strategistData,
        }),
      });
      const scoutCoachData = await parsePipelineJson<ScoutCoachResult>(
        resB,
        'Opportunity Scout could not finish right now. Please try again.'
      );

      clearTimers();
      setAgentStatuses({
        analyst: 'done',
        strategist: 'done',
        scout: 'done',
        coach: 'done',
        planner: 'done',
      });

      const fullPlan: CareerPlan = {
        strategist: strategistData,
        scoutCoach: scoutCoachData,
        generatedAt: new Date().toISOString(),
      };

      setProfile(targetProfile);
      setPlan(fullPlan);
      setChecks({});
      setTracker([]);
      setChat([]);
      setActiveTab('discover');

      saveProfile(targetProfile);
      savePlan(fullPlan);
      saveChecks({});
      saveTracker([]);
      saveChat([]);
      saveTab('discover');

      const tDone = window.setTimeout(() => {
        setScreen('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 450);
      timersRef.current.push(tDone);
    } catch (err) {
      clearTimers();
      setAgents((prev) =>
        prev.map((a) => (a.status === 'running' ? { ...a, status: 'error' } : a))
      );
      setPipelineError(
        err instanceof Error
          ? err.message
          : 'Summit is busy right now. Please click Try again.'
      );
    } finally {
      pipelineInFlightRef.current = false;
    }
  }, []);

  const handleOnboardingSubmit = (submittedProfile: UserProfile) => {
    setProfile(submittedProfile);
    saveProfile(submittedProfile);
    void runPipeline(submittedProfile, false);
  };

  const handleRetryPipeline = () => {
    void runPipeline(profile, Boolean(cachedStrategistRef.current));
  };

  const handleNewProfile = () => {
    clearTimers();
    clearAllStoredState();
    cachedStrategistRef.current = null;
    setProfile(DEFAULT_PROFILE);
    setPlan(null);
    setChecks({});
    setTracker([]);
    setChat([]);
    setActiveTab('discover');
    setPipelineError(null);
    setScreen('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePdf = () => {
    window.print();
  };

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    saveTab(tab);
  };

  const handleToggleCheck = (key: string) => {
    setChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      saveChecks(next);
      return next;
    });
  };

  const handleTrackOpportunity = (opportunityId: string, name: string, url: string) => {
    setTracker((prev) => {
      if (prev.some((t) => t.opportunityId === opportunityId)) return prev;
      const next: TrackerItem[] = [
        ...prev,
        {
          id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          opportunityId,
          name,
          url,
          deadline: '',
          status: 'Saved',
        },
      ];
      saveTracker(next);
      return next;
    });
  };

  const handleAddTrackerItem = (item: Omit<TrackerItem, 'id'>) => {
    setTracker((prev) => {
      const next: TrackerItem[] = [
        ...prev,
        {
          ...item,
          id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ];
      saveTracker(next);
      return next;
    });
  };

  const handleUpdateTrackerItem = (id: string, patch: Partial<TrackerItem>) => {
    setTracker((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, ...patch } : t));
      saveTracker(next);
      return next;
    });
  };

  const handleDeleteTrackerItem = (id: string) => {
    setTracker((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTracker(next);
      return next;
    });
  };

  const handleUpdateChat = (messages: ChatMessage[]) => {
    setChat(messages);
    saveChat(messages);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFE] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:text-sky-700 focus:border focus:border-sky-300 focus:rounded-lg focus:text-sm focus:font-medium no-print"
      >
        Skip to main content
      </a>

      <Header
        hasPlan={Boolean(plan)}
        onNewProfile={handleNewProfile}
        onSavePdf={handleSavePdf}
      />

      <div id="main-content" className="flex-1">
        {screen === 'onboarding' && (
          <OnboardingScreen
            initialProfile={profile}
            onSubmit={handleOnboardingSubmit}
          />
        )}

        {screen === 'pipeline' && (
          <AgentPipelineScreen
            studentName={profile.name}
            agents={agents}
            errorMessage={pipelineError}
            onRetry={handleRetryPipeline}
            onBackToOnboarding={() => {
              clearTimers();
              setScreen('onboarding');
            }}
          />
        )}

        {screen === 'dashboard' && plan && (
          <DashboardScreen
            profile={profile}
            plan={plan}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            checks={checks}
            onToggleCheck={handleToggleCheck}
            tracker={tracker}
            onTrackOpportunity={handleTrackOpportunity}
            onAddTrackerItem={handleAddTrackerItem}
            onUpdateTrackerItem={handleUpdateTrackerItem}
            onDeleteTrackerItem={handleDeleteTrackerItem}
            chat={chat}
            onUpdateChat={handleUpdateChat}
          />
        )}
      </div>

      <footer className="mt-12 border-t border-slate-200/70 bg-white/60 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>You stay in control — Summit suggests, you decide.</span>
          <span>Summit · AI Career OS</span>
        </div>
      </footer>
    </div>
  );
}
