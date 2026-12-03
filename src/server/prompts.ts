import {
  OPPORTUNITIES_BY_ID,
  RESOURCES_CATALOG,
  getStageLabel,
  type OpportunityCatalogItem,
} from '../data/catalog.ts';
import type { ScoutCoachResult, StrategistResult, UserProfile } from '../types/career.ts';
import { CHAT_HISTORY_PROMPT_LIMIT, OPPORTUNITY_PROMPT_MAX_CHARS } from './config.ts';
import type { ChatHistoryEntry } from './validation.ts';

/** Shared system prompt enforcing honest, India-grounded, zero-hallucinated-URL responses. */
export const SYSTEM_RULES = `You are Summit, a calm, honest AI Career OS built for Indian students and early-career learners.
STRICT RULES FOR EVERY RESPONSE:
1. Write in simple, clear English that a Class 10 student in India can understand easily. Avoid heavy jargon.
2. Be honest and realistic. Never promise guaranteed jobs, admissions, or salaries.
3. Use India context: Indian education boards (CBSE, ICSE, State SSC), streams (MPC, BiPC, CEC, MEC, HEC, Diploma, ITI), entrance paths (JEE, NEET, CUET, CLAT, NID, NIFT, GATE, CAT, etc.), and approximate salary ranges in LPA (Lakhs Per Annum) clearly phrased as approximate ranges.
4. NEVER invent URLs, website links, or specific calendar dates/deadlines.
5. Whenever picking opportunities or learning resources, ONLY pick exact IDs from the provided fixed catalogs.
6. Respect the user's agency: Summit suggests options; the student and their family make the final decisions.`;

const RESOURCES_LIST_TEXT = RESOURCES_CATALOG.map((r) => `- ${r.id} | ${r.title}`).join('\n');

/** Formats a validated student profile into a structured prompt block. */
export function formatProfilePrompt(profile: UserProfile): string {
  const stageLabel = getStageLabel(profile.stage);
  return `STUDENT PROFILE:
- Name: ${profile.name}
- Current Stage: ${stageLabel} (stage_id: "${profile.stage}")
- Education / Work Details: ${profile.details || 'Not specified'}
- City / State: ${profile.location || 'India'}
- Interests: ${profile.interests.length > 0 ? profile.interests.join(', ') : 'Still exploring'}
- Strengths: ${profile.strengths.length > 0 ? profile.strengths.join(', ') : 'Still discovering'}
- Favourite subjects / hobbies: ${profile.subjectsHobbies || 'Not specified'}
- Skills already have: ${profile.existingSkills || 'None yet'}
- Dream / Goal: ${profile.dreamGoal || 'Not sure yet'}
- Time available: ${profile.hoursPerWeek} hours per week
- Quick Interest Check (RIASEC):
  * Realistic (Building or fixing things): ${profile.riasec.realistic}
  * Investigative (Solving puzzles, how things work): ${profile.riasec.investigative}
  * Artistic (Drawing, designing, writing, music): ${profile.riasec.artistic}
  * Social (Helping, teaching people): ${profile.riasec.social}
  * Enterprising (Leading, convincing, starting things): ${profile.riasec.enterprising}
  * Conventional (Organising data and plans): ${profile.riasec.conventional}`;
}

/** Builds the prompt for Agent Call A (Profile Analyst + Career Strategist). */
export function buildStrategistPrompt(profile: UserProfile): string {
  return `${formatProfilePrompt(profile)}

FIXED RESOURCES CATALOG (ONLY use exact IDs from this list in skills[].resource_ids):
${RESOURCES_LIST_TEXT}

TASK:
Act as Profile Analyst and Career Strategist.
1. Analyze the student's stage, details, interests, strengths, hobbies, existing skills, available hours, and RIASEC responses.
2. Recommend 3 realistic career paths suited to India, highlight the best fit as chosen_career.
3. Provide clear next_step_advice. If stage is Class 10 or Intermediate (11–12), explicitly give clear stream advice (like MPC, BiPC, CEC, MEC, HEC, Polytechnic Diploma, or ITI) and explain why in plain language.
4. Create a 4-phase roadmap (3 goals per phase + 1 milestone), 2 alternative paths, 5–7 skills with honest current (0–5) vs target (0–5) ratings and verified resource_ids, a 7-day starter daily_plan matching their ${profile.hoursPerWeek} hrs/week budget, and 3 projects (Beginner, Intermediate, Advanced) with steps and GitHub showcase tips.
Remember: simple English, honest approximate LPA salary ranges, zero invented URLs or dates.`;
}

/** Builds the prompt for Agent Call B (Opportunity Scout + Identity Coach + Weekly Planner). */
export function buildScoutCoachPrompt(
  profile: UserProfile,
  strategist: StrategistResult,
  eligibleCatalog: OpportunityCatalogItem[]
): string {
  const eligibleListText = eligibleCatalog
    .map((o) => `- ${o.id} | ${o.name} | ${o.category}`)
    .join('\n');

  return `${formatProfilePrompt(profile)}

CHOSEN CAREER & PLAN SUMMARY:
- Chosen Career: ${strategist.chosen_career}
- Next Step Advice: ${strategist.next_step_advice}
- Key Skills to Build: ${(strategist.skills || []).map((s) => `${s.name} (${s.current}/5 -> ${s.target}/5)`).join(', ')}

FIXED OPPORTUNITIES CATALOG FOR THIS STAGE (pick 4 to 6 UNIQUE IDs strictly from this list):
${eligibleListText}

TASK:
Act as Opportunity Scout, Identity Coach, and Weekly Planner.
1. Pick 4 to 6 unique opportunities by ID from the catalog above that make the most sense for ${profile.name} (${getStageLabel(profile.stage)}) aiming for ${strategist.chosen_career}. Explain why each fits and give one simple first step. NEVER include URLs or dates in your text.
2. Build an honest Professional Identity (headline, about, 4 starter resume/bio bullets, portfolio_sections) matched to a ${getStageLabel(profile.stage)} student — never invent fake jobs or degrees.
3. Provide 5 realistic interview / admission / scholarship questions with clear, simple tips.
4. Assess Readiness honestly (score 0–100, 3–4 strengths, 3–4 gaps).
5. Create a 5-task weekly_plan balanced across their ${profile.hoursPerWeek} hrs/week.`;
}

/** Builds the prompt for Tab 7 opportunity matching. */
export function buildMatchPrompt(
  profile: UserProfile,
  strategist: StrategistResult,
  opportunityText: string
): string {
  const skillsSummary = (strategist.skills || [])
    .map((s) => `${s.name} (current ${s.current}/5)`)
    .join(', ');

  return `${formatProfilePrompt(profile)}

CHOSEN CAREER: ${strategist.chosen_career}
CURRENT SKILLS IN PLAN: ${skillsSummary || 'Not specified'}

OPPORTUNITY DESCRIPTION PASTED BY STUDENT:
"""
${opportunityText.slice(0, OPPORTUNITY_PROMPT_MAX_CHARS)}
"""

TASK:
Honestly evaluate how well ${profile.name} matches this opportunity right now.
- Return match_score (0–100), a clear honest verdict, matched_skills, missing_skills, 4 tailored honest resume/application bullets (never invent fake experience), a short cover_note, and a 4-step prep_plan.
- Keep English simple, encouraging, and grounded in India context. Never invent URLs or dates.`;
}

/** Parameters required to construct a contextual Career Agent chat prompt. */
export interface ChatPromptInput {
  profile: UserProfile;
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  history: ChatHistoryEntry[];
  message: string;
  mode: 'chat' | 'mock_interview';
}

/** Builds the prompt for Tab 8 contextual AI Career Agent chat and mock interview mode. */
export function buildChatPrompt({
  profile,
  strategist,
  scoutCoach,
  history,
  message,
  mode,
}: ChatPromptInput): string {
  const oppNames = (scoutCoach.opportunities || [])
    .map((o) => OPPORTUNITIES_BY_ID[o.id]?.name)
    .filter(Boolean)
    .join(', ');

  const recentHistory = history
    .slice(-CHAT_HISTORY_PROMPT_LIMIT)
    .map((h) => `${h.role === 'user' ? profile.name : 'Summit'}: ${h.content}`)
    .join('\n');

  const modeInstruction =
    mode === 'mock_interview'
      ? 'MOCK INTERVIEW MODE: Act as a warm, realistic interviewer for this student’s stage and career path. Ask ONE clear question at a time, wait for their answer, give brief honest feedback (what worked + 1 tip to improve), and then ask the next question.'
      : 'CAREER COACH MODE: Answer clearly and warmly using the student’s full Career OS plan. Use short paragraphs or simple bullet points when helpful.';

  return `${formatProfilePrompt(profile)}

STUDENT'S FULL CAREER OS PLAN:
- Chosen Career: ${strategist.chosen_career}
- Other Explored Careers: ${(strategist.careers || []).map((c) => `${c.title} (${c.fit}% fit)`).join(', ')}
- Most Important Next Step: ${strategist.next_step_advice}
- Roadmap Phases: ${(strategist.roadmap || []).map((p) => `${p.phase} (${p.timeframe})`).join(' -> ')}
- Skills Focus: ${(strategist.skills || []).map((s) => `${s.name} (${s.current}/5 to ${s.target}/5)`).join(', ')}
- Recommended Opportunities: ${oppNames || 'Catalog picks'}
- Readiness Score: ${scoutCoach.readiness?.score ?? 0}/100 (Strengths: ${(scoutCoach.readiness?.strengths || []).join('; ')} | Gaps: ${(scoutCoach.readiness?.gaps || []).join('; ')})
- This Week's Plan: ${(scoutCoach.weekly_plan || []).map((w) => `${w.task} [${w.pillar}, ${w.effort}]`).join(' | ')}

${modeInstruction}

RECENT CONVERSATION:
${recentHistory || '(Start of conversation)'}

LATEST MESSAGE FROM ${profile.name}:
${message}

Respond in simple English. NEVER invent URLs or specific calendar dates.`;
}
