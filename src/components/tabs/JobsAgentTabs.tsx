import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  ApplicationStatus,
  ChatMessage,
  OpportunityMatchResult,
  ScoutCoachResult,
  StrategistResult,
  TrackerItem,
  UserProfile,
} from '../../types/career.ts';

const STATUS_OPTIONS: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
];

function getDaysLeftInfo(deadline: string): { label: string; tone: string } {
  if (!deadline) {
    return { label: 'No date set', tone: 'text-slate-400' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${deadline}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { label: 'Invalid date', tone: 'text-slate-400' };
  }
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      label: `${Math.abs(diffDays)}d overdue`,
      tone: 'text-rose-700 font-medium',
    };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'text-amber-700 font-semibold' };
  }
  if (diffDays <= 7) {
    return { label: `${diffDays}d left`, tone: 'text-amber-700 font-medium' };
  }
  return { label: `${diffDays}d left`, tone: 'text-emerald-700 font-medium' };
}

/** Validates that a stored external URL uses http(s) before rendering it in an anchor tag. */
function isSafeHttpUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Parses an API response as JSON while protecting the UI against non-JSON error payloads. */
async function parseJsonResponse<T>(res: Response, fallbackError: string): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const raw = await res.text();
  let parsed: unknown = null;

  if (contentType.includes('application/json') || raw.trim().startsWith('{')) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const serverMessage =
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : fallbackError;
    throw new Error(serverMessage);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error(fallbackError);
  }

  return parsed as T;
}

interface JobsTabProps {
  profile: UserProfile;
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  tracker: TrackerItem[];
  onAddTrackerItem: (item: Omit<TrackerItem, 'id'>) => void;
  onUpdateTrackerItem: (id: string, patch: Partial<TrackerItem>) => void;
  onDeleteTrackerItem: (id: string) => void;
}

export function JobsTab({
  profile,
  strategist,
  scoutCoach,
  tracker,
  onAddTrackerItem,
  onUpdateTrackerItem,
  onDeleteTrackerItem,
}: JobsTabProps) {
  const [opportunityText, setOpportunityText] = useState('');
  const [matchResult, setMatchResult] = useState<OpportunityMatchResult | null>(null);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const matchingRef = useRef(false);

  // New tracker entry form
  const [newName, setNewName] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newStatus, setNewStatus] = useState<ApplicationStatus>('Saved');

  const runMatch = async () => {
    if (matchingRef.current) return;
    if (!opportunityText.trim()) {
      setMatchError('Paste an internship, hackathon, scholarship, or job description first.');
      return;
    }
    matchingRef.current = true;
    setMatching(true);
    setMatchError(null);
    try {
      const res = await fetch('/api/career/match', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          profile,
          strategist,
          opportunityText: opportunityText.trim(),
        }),
      });
      const data = await parseJsonResponse<OpportunityMatchResult>(
        res,
        'Could not evaluate this opportunity right now. Please try again.'
      );
      setMatchResult(data);
    } catch (err) {
      setMatchError(
        err instanceof Error
          ? err.message
          : 'Summit could not connect right now. Please try again.'
      );
    } finally {
      matchingRef.current = false;
      setMatching(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleAddTracker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddTrackerItem({
      name: newName.trim(),
      deadline: newDeadline,
      status: newStatus,
    });
    setNewName('');
    setNewDeadline('');
    setNewStatus('Saved');
  };

  return (
    <div className="space-y-8">
      {/* Readiness strengths & gaps */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Readiness snapshot</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Where you stand today for {strategist.chosen_career}.
            </p>
          </div>
          <div className="text-2xl font-mono tabular-nums font-semibold text-sky-700">
            {scoutCoach.readiness.score}/100
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-emerald-800">What you already bring</h3>
            <ul className="space-y-2">
              {scoutCoach.readiness.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="text-emerald-600 mt-0.5 shrink-0">+</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-amber-800">Gaps to focus on next</h3>
            <ul className="space-y-2">
              {scoutCoach.readiness.gaps.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="text-amber-600 mt-0.5 shrink-0">–</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Match me to an opportunity */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Match me to an opportunity</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Paste any internship, job, scholarship, or hackathon description. Summit will score your match, highlight gaps, and draft honest resume bullets and a cover note.
          </p>
        </div>

        <div className="space-y-3">
          <label htmlFor="opportunity-description-input" className="sr-only">
            Paste internship, job, scholarship, or hackathon description
          </label>
          <textarea
            id="opportunity-description-input"
            rows={5}
            value={opportunityText}
            onChange={(e) => setOpportunityText(e.target.value)}
            placeholder="Paste the opportunity description, requirements, or problem statement here..."
            className="w-full px-4 py-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors resize-y"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Honest check — Summit will never invent fake experience.
            </span>
            <button
              type="button"
              onClick={runMatch}
              disabled={matching}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {matching && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{matching ? 'Checking match...' : 'Check my match'}</span>
            </button>
          </div>
        </div>

        {matchError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-2 text-sm text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{matchError}</span>
            </div>
            <button
              type="button"
              onClick={runMatch}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 cursor-pointer shrink-0 self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        )}

        {matchResult && (
          <div className="pt-5 border-t border-slate-100 space-y-6">
            <div className="p-5 rounded-xl bg-sky-50/70 border border-sky-200/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-sky-800">Honest verdict</div>
                <p className="text-sm text-slate-900 leading-relaxed">{matchResult.verdict}</p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-3xl font-mono tabular-nums font-semibold text-sky-700">
                  {matchResult.match_score}%
                </div>
                <div className="text-xs text-slate-500">Match score</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">Matched skills</h3>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {matchResult.matched_skills.length > 0 ? (
                    matchResult.matched_skills.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-600">+</span>
                        <span>{s}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-slate-500">Still building baseline skills for this role.</li>
                  )}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">Missing skills to build</h3>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {matchResult.missing_skills.length > 0 ? (
                    matchResult.missing_skills.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600">–</span>
                        <span>{s}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-slate-500">No major gaps detected.</li>
                  )}
                </ul>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-slate-900">4 tailored resume bullets</h3>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'match-bullets',
                      matchResult.tailored_bullets.map((b) => `• ${b}`).join('\n')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'match-bullets' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {matchResult.tailored_bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-sky-600 mt-0.5">•</span>
                    <span className="leading-relaxed">{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-slate-900">Cover note draft</h3>
                <button
                  type="button"
                  onClick={() => handleCopy('cover-note', matchResult.cover_note)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'cover-note' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="p-4 rounded-xl bg-slate-50/90 border border-slate-200/70 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {matchResult.cover_note}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">Preparation plan</h3>
              <ol className="space-y-1.5 text-sm text-slate-700">
                {matchResult.prep_plan.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono tabular-nums text-xs font-semibold text-sky-700 mt-0.5">
                      {i + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* Application Tracker */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Application tracker</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track hackathons, scholarships, internships, or jobs you plan to apply for. Add deadlines you confirm on the official site.
          </p>
        </div>

        <form onSubmit={handleAddTracker} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <label htmlFor="tracker-name-input" className="sr-only">
            Opportunity name
          </label>
          <input
            id="tracker-name-input"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Opportunity name (e.g., Smart India Hackathon)"
            className="sm:col-span-5 px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          />
          <input
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
            aria-label="Deadline date"
            className="sm:col-span-3 px-3 py-2 text-sm font-mono tabular-nums text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ApplicationStatus)}
            aria-label="Application status"
            className="sm:col-span-2 px-3 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-sky-600 rounded-xl hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>

        {tracker.length === 0 ? (
          <div className="py-8 px-4 rounded-xl bg-slate-50/70 border border-slate-200/70 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700">No tracked opportunities yet</p>
            <p className="text-xs text-slate-500">
              Click “+ Track” on any card in the Opportunities tab, or add one above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Opportunity</th>
                  <th className="py-2.5 px-3">Deadline</th>
                  <th className="py-2.5 px-3">Time left</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tracker.map((item) => {
                  const daysInfo = getDaysLeftInfo(item.deadline);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{item.name}</span>
                          {isSafeHttpUrl(item.url) && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${item.name} in a new tab`}
                              className="text-sky-600 hover:text-sky-800"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="date"
                          value={item.deadline}
                          onChange={(e) =>
                            onUpdateTrackerItem(item.id, { deadline: e.target.value })
                          }
                          aria-label={`Deadline for ${item.name}`}
                          className="px-2 py-1 text-xs font-mono tabular-nums text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
                        />
                      </td>
                      <td className={`py-3 px-3 text-xs font-mono tabular-nums whitespace-nowrap ${daysInfo.tone}`}>
                        {daysInfo.label}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            onUpdateTrackerItem(item.id, {
                              status: e.target.value as ApplicationStatus,
                            })
                          }
                          aria-label={`Status for ${item.name}`}
                          className="px-2.5 py-1 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTrackerItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const QUICK_PROMPTS = [
  'What should I focus on this week?',
  'Which hackathon should I try first?',
  'Explain my stream choice simply',
  'How do I explain this plan to my parents?',
];

interface AgentTabProps {
  profile: UserProfile;
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  checks: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
  chat: ChatMessage[];
  onUpdateChat: (messages: ChatMessage[]) => void;
}

export function AgentTab({
  profile,
  strategist,
  scoutCoach,
  checks,
  onToggleCheck,
  chat,
  onUpdateChat,
}: AgentTabProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastAttempt, setLastAttempt] = useState<{
    text: string;
    mode: 'chat' | 'mock_interview';
  } | null>(null);
  const [mockMode, setMockMode] = useState(false);
  const sendingRef = useRef(false);

  const sendMessage = async (text: string, mode: 'chat' | 'mock_interview' = 'chat') => {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...chat, userMsg];
    onUpdateChat(nextHistory);
    setInput('');
    sendingRef.current = true;
    setSending(true);
    setChatError(null);
    setLastAttempt({ text: trimmed, mode });

    try {
      const res = await fetch('/api/career/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          profile,
          strategist,
          scoutCoach,
          history: chat.map((m) => ({ role: m.role, content: m.content })),
          message: trimmed,
          mode,
        }),
      });
      const data = await parseJsonResponse<{ reply: string; follow_ups?: string[] }>(
        res,
        'Could not reach your Career Agent right now. Please try again.'
      );

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        followUps: Array.isArray(data.follow_ups) ? data.follow_ups : [],
        timestamp: new Date().toISOString(),
      };
      onUpdateChat([...nextHistory, assistantMsg]);
    } catch (err) {
      // Keep user message visible, show friendly retry bar
      setChatError(
        err instanceof Error
          ? err.message
          : 'Summit could not reply right now. Please try again.'
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleRetryLast = async () => {
    if (!lastAttempt || sendingRef.current) return;
    // Retry without duplicating the last user message
    sendingRef.current = true;
    setSending(true);
    setChatError(null);
    try {
      const prior = chat.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch('/api/career/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          profile,
          strategist,
          scoutCoach,
          history: prior,
          message: lastAttempt.text,
          mode: lastAttempt.mode,
        }),
      });
      const data = await parseJsonResponse<{ reply: string; follow_ups?: string[] }>(
        res,
        'Could not reach your Career Agent right now. Please try again.'
      );
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        followUps: Array.isArray(data.follow_ups) ? data.follow_ups : [],
        timestamp: new Date().toISOString(),
      };
      onUpdateChat([...chat, assistantMsg]);
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Summit could not reply right now. Please try again.'
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleStartMockInterview = () => {
    setMockMode(true);
    void sendMessage(
      `Start a friendly mock interview for me as a ${profile.stage} student preparing for ${strategist.chosen_career}. Ask me question 1 now.`,
      'mock_interview'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input, mockMode ? 'mock_interview' : 'chat');
  };

  return (
    <div className="space-y-8">
      {/* This week's 5-task plan */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">This week’s 5-task plan</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Balanced across your {profile.hoursPerWeek} hours/week. Tick tasks as you finish them.
          </p>
        </div>

        <ul className="divide-y divide-slate-100">
          {scoutCoach.weekly_plan.map((item, idx) => {
            const checkKey = `weekly-${idx}`;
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
                      <p
                        className={`text-sm leading-relaxed ${
                          isChecked ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {item.task}
                      </p>
                      <div className="text-xs text-slate-500">
                        <span>{item.pillar}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{item.effort}</span>
                      </div>
                    </div>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {/* AI Career Agent Chat */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Ask your AI Career Agent</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Knows your profile, roadmap, skills, and recommended opportunities.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartMockInterview}
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-200/80 rounded-xl hover:bg-sky-100/80 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Start mock interview</span>
          </button>
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => {
                setMockMode(false);
                void sendMessage(q, 'chat');
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/90 rounded-xl hover:bg-sky-50 hover:text-sky-800 hover:border-sky-200 disabled:opacity-50 transition-colors cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat transcript */}
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="AI Career Agent conversation"
          className="min-h-[260px] max-h-[460px] overflow-y-auto rounded-xl border border-slate-200/80 bg-[#F9FCFF] p-4 space-y-4"
        >
          {chat.length === 0 ? (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 space-y-2">
              <p className="text-sm font-medium text-slate-700">
                Ready whenever you have a question, {profile.name}
              </p>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                Pick one of the quick prompts above, start a mock interview, or ask anything about your stream, projects, or plan.
              </p>
            </div>
          ) : (
            chat.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'bg-white text-slate-800 border border-slate-200/80'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'assistant' && msg.followUps && msg.followUps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[90%]">
                    {msg.followUps.map((fu, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendMessage(fu, mockMode ? 'mock_interview' : 'chat')}
                        className="px-3 py-1.5 text-xs text-sky-800 bg-white border border-sky-200/80 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer text-left"
                      >
                        {fu}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500 pl-1">
              <Loader2 className="w-3.5 h-3.5 text-sky-600 animate-spin" aria-hidden="true" />
              <span>Summit is thinking...</span>
            </div>
          )}
        </div>

        {chatError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
          >
            <span className="text-sm text-rose-800">{chatError}</span>
            <button
              type="button"
              onClick={handleRetryLast}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 cursor-pointer shrink-0 self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <label htmlFor="career-agent-chat-input" className="sr-only">
            Message your AI Career Agent
          </label>
          <input
            id="career-agent-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mockMode
                ? 'Type your interview answer here...'
                : 'Ask anything about your career path, stream, or weekly plan...'
            }
            disabled={sending}
            className="flex-1 px-4 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
