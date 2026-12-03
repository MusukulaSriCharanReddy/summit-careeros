/** Supported Indian education and early-career stage identifiers. */
export type StageId = 'class10' | 'inter' | 'college' | 'graduate' | 'professional';

/** Holland Code (RIASEC) interest dimensions used in onboarding. */
export type RiasecKey =
  'realistic' | 'investigative' | 'artistic' | 'social' | 'enterprising' | 'conventional';

/** Possible responses for each Quick Interest Check statement. */
export type RiasecAnswer = 'No' | 'Somewhat' | 'Love it';

/** Supported Intermediate (11–12) stream templates for subject-wise marks. */
export type InterStreamId = 'mpc' | 'bipc' | 'cec' | 'mec' | 'hec';

/** Single subject mark entry on a 0–100 scale. */
export interface SubjectMark {
  subject: string;
  score: number;
}

/** Optional stage-adaptive academic marks captured during onboarding. */
export interface AcademicMarks {
  stream?: InterStreamId;
  cgpa?: number;
  subjects: SubjectMark[];
}

/** Student onboarding profile captured in Screen 1. */
export interface UserProfile {
  name: string;
  stage: StageId;
  details: string;
  location: string;
  interests: string[];
  strengths: string[];
  subjectsHobbies: string;
  existingSkills: string;
  dreamGoal: string;
  hoursPerWeek: string;
  riasec: Record<RiasecKey, RiasecAnswer>;
  marks?: AcademicMarks;
}

/** Single career recommendation returned by the Career Strategist agent. */
export interface CareerOption {
  title: string;
  fit: number;
  why: string;
  type: 'Established' | 'Emerging';
  entry_route: string;
  salary_india: string;
  outlook: string;
}

/** One phase in the student's 4-phase career roadmap. */
export interface RoadmapPhase {
  phase: string;
  timeframe: string;
  goals: string[];
  milestone: string;
}

/** Backup or alternative career path suggestion. */
export interface AlternativePath {
  title: string;
  when: string;
}

/** Core skill gap entry linked to verified catalog resource IDs. */
export interface SkillItem {
  name: string;
  current: number;
  target: number;
  priority: 'High' | 'Medium' | 'Low';
  resource_ids: string[];
}

/** One day's concrete learning action in the 7-day starter plan. */
export interface DailyPlanItem {
  day: string;
  task: string;
  minutes: number;
}

/** Hands-on portfolio project recommendation. */
export interface ProjectItem {
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  skills: string[];
  steps: string[];
  showcase: string;
}

/** Structured response payload from Agent Call A (Profile Analyst + Career Strategist). */
export interface StrategistResult {
  summary: string;
  careers: CareerOption[];
  chosen_career: string;
  next_step_advice: string;
  roadmap: RoadmapPhase[];
  alternatives: AlternativePath[];
  skills: SkillItem[];
  daily_plan: DailyPlanItem[];
  projects: ProjectItem[];
}

/** Opportunity pick referencing a verified catalog ID. */
export interface RecommendedOpportunity {
  id: string;
  why: string;
  action: string;
}

/** Copy-ready professional identity assets generated for the student's stage. */
export interface ProfessionalIdentity {
  headline: string;
  about: string;
  resume_bullets: string[];
  portfolio_sections: string[];
}

/** Single interview or admission Q&A item. */
export interface InterviewItem {
  q: string;
  tip: string;
}

/** Honest readiness score, strengths, and focus gaps. */
export interface ReadinessAssessment {
  score: number;
  strengths: string[];
  gaps: string[];
}

/** Single task in the student's 5-task weekly action plan. */
export interface WeeklyPlanTask {
  task: string;
  pillar: string;
  effort: string;
}

/** Structured response payload from Agent Call B (Opportunity Scout + Identity Coach + Weekly Planner). */
export interface ScoutCoachResult {
  opportunities: RecommendedOpportunity[];
  identity: ProfessionalIdentity;
  interview: InterviewItem[];
  readiness: ReadinessAssessment;
  weekly_plan: WeeklyPlanTask[];
}

/** Complete persisted Career OS plan combining both agent calls. */
export interface CareerPlan {
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  generatedAt: string;
}

/** Structured response payload from Tab 7 opportunity matcher. */
export interface OpportunityMatchResult {
  match_score: number;
  verdict: string;
  matched_skills: string[];
  missing_skills: string[];
  tailored_bullets: string[];
  cover_note: string;
  prep_plan: string[];
}

/** Application progress status values in the tracker table. */
export type ApplicationStatus = 'Saved' | 'Applied' | 'Interview' | 'Selected' | 'Rejected';

/** Tracked opportunity entry stored in localStorage. */
export interface TrackerItem {
  id: string;
  opportunityId?: string;
  name: string;
  url?: string;
  deadline: string;
  status: ApplicationStatus;
  notes?: string;
}

/** Message entry in the Tab 8 AI Career Agent conversation. */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  followUps?: string[];
  timestamp: string;
}

/** Conversation mode supported by the AI Career Agent. */
export type ChatMode = 'chat' | 'mock_interview';

/** Execution status for an individual agent in the 5-agent pipeline. */
export type AgentStatus = 'waiting' | 'running' | 'done' | 'error';

/** Display descriptor and live status for a pipeline agent row. */
export interface PipelineAgent {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
}

/** Top-level application view screens. */
export type AppScreen = 'onboarding' | 'pipeline' | 'dashboard';

/** Identifier for the 8 Career OS dashboard tabs. */
export type DashboardTab =
  'discover' | 'roadmap' | 'learn' | 'build' | 'opportunities' | 'identity' | 'jobs' | 'agent';
