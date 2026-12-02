import { HOURS_OPTIONS, STAGES } from '../data/catalog.ts';
import type {
  RiasecAnswer,
  RiasecKey,
  ScoutCoachResult,
  StageId,
  StrategistResult,
  UserProfile,
} from '../types/career.ts';

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const VALID_STAGES = new Set<string>(STAGES.map((s) => s.id));
const VALID_RIASEC_KEYS: RiasecKey[] = [
  'realistic',
  'investigative',
  'artistic',
  'social',
  'enterprising',
  'conventional',
];
const VALID_RIASEC_ANSWERS = new Set<string>(['No', 'Somewhat', 'Love it']);
const VALID_HOURS = new Set<string>(HOURS_OPTIONS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readBoundedString(
  value: unknown,
  fieldLabel: string,
  maxLength: number,
  required = false
): ValidationResult<string> {
  if (value === undefined || value === null) {
    if (required) {
      return { ok: false, error: `${fieldLabel} is required.` };
    }
    return { ok: true, value: '' };
  }
  if (typeof value !== 'string') {
    return { ok: false, error: `${fieldLabel} must be text.` };
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    return { ok: false, error: `${fieldLabel} cannot be empty.` };
  }
  if (trimmed.length > maxLength) {
    return {
      ok: false,
      error: `${fieldLabel} is too long (maximum ${maxLength} characters).`,
    };
  }
  return { ok: true, value: trimmed };
}

function readStringArray(
  value: unknown,
  fieldLabel: string,
  maxItems: number,
  maxItemLen: number
): ValidationResult<string[]> {
  if (value === undefined || value === null) {
    return { ok: true, value: [] };
  }
  if (!Array.isArray(value)) {
    return { ok: false, error: `${fieldLabel} must be a list.` };
  }
  if (value.length > maxItems) {
    return { ok: false, error: `${fieldLabel} has too many items (max ${maxItems}).` };
  }
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      return { ok: false, error: `${fieldLabel} entries must be text.` };
    }
    const t = item.trim();
    if (t.length > maxItemLen) {
      return {
        ok: false,
        error: `An entry in ${fieldLabel} exceeds ${maxItemLen} characters.`,
      };
    }
    if (t) cleaned.push(t);
  }
  return { ok: true, value: cleaned };
}

/**
 * Validates and normalizes an incoming student profile payload with strict field bounds.
 */
export function validateProfilePayload(raw: unknown): ValidationResult<UserProfile> {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Profile details are required.' };
  }

  const nameRes = readBoundedString(raw.name, 'Name', 100, true);
  if (!nameRes.ok) return nameRes;

  if (typeof raw.stage !== 'string' || !VALID_STAGES.has(raw.stage)) {
    return { ok: false, error: 'Please select a valid education or career stage.' };
  }

  const detailsRes = readBoundedString(raw.details, 'Education details', 300);
  if (!detailsRes.ok) return detailsRes;

  const locationRes = readBoundedString(raw.location, 'City / State', 150);
  if (!locationRes.ok) return locationRes;

  const interestsRes = readStringArray(raw.interests, 'Interests', 20, 80);
  if (!interestsRes.ok) return interestsRes;

  const strengthsRes = readStringArray(raw.strengths, 'Strengths', 20, 80);
  if (!strengthsRes.ok) return strengthsRes;

  const hobbiesRes = readBoundedString(raw.subjectsHobbies, 'Subjects / hobbies', 400);
  if (!hobbiesRes.ok) return hobbiesRes;

  const skillsRes = readBoundedString(raw.existingSkills, 'Existing skills', 400);
  if (!skillsRes.ok) return skillsRes;

  const goalRes = readBoundedString(raw.dreamGoal, 'Dream / goal', 400);
  if (!goalRes.ok) return goalRes;

  const hours =
    typeof raw.hoursPerWeek === 'string' && VALID_HOURS.has(raw.hoursPerWeek)
      ? raw.hoursPerWeek
      : '10';

  const riasecObj: Record<RiasecKey, RiasecAnswer> = {
    realistic: 'Somewhat',
    investigative: 'Somewhat',
    artistic: 'Somewhat',
    social: 'Somewhat',
    enterprising: 'Somewhat',
    conventional: 'Somewhat',
  };

  if (isRecord(raw.riasec)) {
    for (const key of VALID_RIASEC_KEYS) {
      const val = raw.riasec[key];
      if (typeof val === 'string' && VALID_RIASEC_ANSWERS.has(val)) {
        riasecObj[key] = val as RiasecAnswer;
      }
    }
  }

  return {
    ok: true,
    value: {
      name: nameRes.value,
      stage: raw.stage as StageId,
      details: detailsRes.value,
      location: locationRes.value,
      interests: interestsRes.value,
      strengths: strengthsRes.value,
      subjectsHobbies: hobbiesRes.value,
      existingSkills: skillsRes.value,
      dreamGoal: goalRes.value,
      hoursPerWeek: hours,
      riasec: riasecObj,
    },
  };
}

function validateStrategistSummaryObject(raw: unknown): ValidationResult<StrategistResult> {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Career strategist plan is required.' };
  }
  const chosenRes = readBoundedString(raw.chosen_career, 'Chosen career', 160, true);
  if (!chosenRes.ok) return chosenRes;

  const nextStepRes = readBoundedString(raw.next_step_advice, 'Next step advice', 1500);
  if (!nextStepRes.ok) return nextStepRes;

  if (raw.skills !== undefined && !Array.isArray(raw.skills)) {
    return { ok: false, error: 'Skills list in plan is invalid.' };
  }

  return { ok: true, value: raw as unknown as StrategistResult };
}

/** Validates POST /api/career/strategist body. */
export function validateStrategistRequest(
  body: unknown
): ValidationResult<{ profile: UserProfile }> {
  if (!isRecord(body)) {
    return { ok: false, error: 'Invalid request body.' };
  }
  const profileRes = validateProfilePayload(body.profile);
  if (!profileRes.ok) return profileRes;
  return { ok: true, value: { profile: profileRes.value } };
}

/** Validates POST /api/career/scout-coach body. */
export function validateScoutCoachRequest(
  body: unknown
): ValidationResult<{ profile: UserProfile; strategist: StrategistResult }> {
  if (!isRecord(body)) {
    return { ok: false, error: 'Invalid request body.' };
  }
  const profileRes = validateProfilePayload(body.profile);
  if (!profileRes.ok) return profileRes;

  const stratRes = validateStrategistSummaryObject(body.strategist);
  if (!stratRes.ok) return stratRes;

  return {
    ok: true,
    value: { profile: profileRes.value, strategist: stratRes.value },
  };
}

/** Validates POST /api/career/match body. */
export function validateMatchRequest(body: unknown): ValidationResult<{
  profile: UserProfile;
  strategist: StrategistResult;
  opportunityText: string;
}> {
  if (!isRecord(body)) {
    return { ok: false, error: 'Invalid request body.' };
  }
  const oppRes = readBoundedString(
    body.opportunityText,
    'Opportunity description',
    8000,
    true
  );
  if (!oppRes.ok) {
    return {
      ok: false,
      error:
        oppRes.error === 'Opportunity description is required.' ||
        oppRes.error === 'Opportunity description cannot be empty.'
          ? 'Please paste an internship, job, or hackathon description first.'
          : oppRes.error,
    };
  }

  const profileRes = validateProfilePayload(body.profile);
  if (!profileRes.ok) return profileRes;

  const stratRes = validateStrategistSummaryObject(body.strategist);
  if (!stratRes.ok) return stratRes;

  return {
    ok: true,
    value: {
      profile: profileRes.value,
      strategist: stratRes.value,
      opportunityText: oppRes.value,
    },
  };
}

export interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  content: string;
}

/** Validates POST /api/career/chat body. */
export function validateChatRequest(body: unknown): ValidationResult<{
  profile: UserProfile;
  strategist: StrategistResult;
  scoutCoach: ScoutCoachResult;
  history: ChatHistoryEntry[];
  message: string;
  mode: 'chat' | 'mock_interview';
}> {
  if (!isRecord(body)) {
    return { ok: false, error: 'Invalid request body.' };
  }

  const msgRes = readBoundedString(body.message, 'Message', 2000, true);
  if (!msgRes.ok) {
    return {
      ok: false,
      error:
        msgRes.error === 'Message is required.' || msgRes.error === 'Message cannot be empty.'
          ? 'Please type a message to ask your Career Agent.'
          : msgRes.error,
    };
  }

  const profileRes = validateProfilePayload(body.profile);
  if (!profileRes.ok) return profileRes;

  const stratRes = validateStrategistSummaryObject(body.strategist);
  if (!stratRes.ok) return stratRes;

  if (!isRecord(body.scoutCoach)) {
    return { ok: false, error: 'Career coach plan data is required.' };
  }

  const mode = body.mode === 'mock_interview' ? 'mock_interview' : 'chat';

  const history: ChatHistoryEntry[] = [];
  if (body.history !== undefined) {
    if (!Array.isArray(body.history)) {
      return { ok: false, error: 'Chat history must be a list.' };
    }
    if (body.history.length > 60) {
      return { ok: false, error: 'Chat history exceeds the allowed size.' };
    }
    for (const entry of body.history) {
      if (!isRecord(entry)) continue;
      if (entry.role !== 'user' && entry.role !== 'assistant') continue;
      if (typeof entry.content !== 'string') continue;
      history.push({
        role: entry.role,
        content: entry.content.slice(0, 4000),
      });
    }
  }

  return {
    ok: true,
    value: {
      profile: profileRes.value,
      strategist: stratRes.value,
      scoutCoach: body.scoutCoach as unknown as ScoutCoachResult,
      history,
      message: msgRes.value,
      mode,
    },
  };
}
