export type StageId =
  | 'class10'
  | 'inter'
  | 'college'
  | 'graduate'
  | 'professional';

export type RiasecKey =
  | 'realistic'
  | 'investigative'
  | 'artistic'
  | 'social'
  | 'enterprising'
  | 'conventional';

export type RiasecAnswer = 'No' | 'Somewhat' | 'Love it';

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
}

export interface CareerOption {
  title: string;
  fit: number;
  why: string;
  type: 'Established' | 'Emerging';
  entry_route: string;
  salary_india: string;
  outlook: string;
}

export interface RoadmapPhase {
  phase: string;
  timeframe: string;
  goals: string[];
  milestone: string;
}

export interface AlternativePath {
  title: string;
  when: string;
}

export interface SkillItem {
  name: string;
  current: number;
  target: number;
  priority: 'High' | 'Medium' | 'Low';
  resource_ids: string[];
}

export interface DailyPlanItem {
  day: string;
  task: string;
  minutes: number;
}

export interface ProjectItem {
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  skills: string[];
  steps: string[];
  showcase: string;
}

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

export interface RecommendedOpportunity {
  id: string;
  why: string;
  action: string;
}

export interface ProfessionalIdentity {
  headline: string;
  about: string;
  resume_bullets: string[];
  portfolio_sections: string[];
}

export interface InterviewItem {
  q: string;
  tip: string;
}

export interface ReadinessAssessment {
  score: number;
  strengths: string[];
  gaps: string[];
}

export interface WeeklyPlanTask {
  task: string;
  pillar: string;
  effort: string;
}

export interface ScoutCoachResult {
  opportunities: RecommendedOpportunity[];
  identity: ProfessionalIdentity;
  interview: InterviewItem[];
  readiness: ReadinessAssessment;
  weekly_plan: WeeklyPlanTask[];
}

export interface CareerPlan {
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  generatedAt: string;
}

export interface OpportunityMatchResult {
  match_score: number;
  verdict: string;
  matched_skills: string[];
  missing_skills: string[];
  tailored_bullets: string[];
  cover_note: string;
  prep_plan: string[];
}

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Interview'
  | 'Selected'
  | 'Rejected';

export interface TrackerItem {
  id: string;
  opportunityId?: string;
  name: string;
  url?: string;
  deadline: string;
  status: ApplicationStatus;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  followUps?: string[];
  timestamp: string;
}

export type AgentStatus = 'waiting' | 'running' | 'done' | 'error';

export type DashboardTab =
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs'
  | 'agent';
