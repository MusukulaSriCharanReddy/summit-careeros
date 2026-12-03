/** Default HTTP port when process.env.PORT is unset. */
export const DEFAULT_SERVER_PORT = 3000;

/** Network interface bound by the Express server. */
export const SERVER_HOST = '0.0.0.0';

/** Resolved port for the server process. */
export const SERVER_PORT = Number(process.env.PORT) || DEFAULT_SERVER_PORT;

/** Strict maximum JSON request payload accepted by /api routes. */
export const JSON_BODY_LIMIT = '256kb';

/** Fixed-window duration (ms) for per-IP rate limiting. */
export const RATE_LIMIT_WINDOW_MS = 60_000;

/** Maximum requests allowed per IP within a single rate-limit window. */
export const RATE_LIMIT_MAX_REQUESTS = 45;

/** Ordered Gemini model fallback chain prioritized for free-tier reliability. */
export const MODEL_FALLBACK_LIST = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
] as const;

/** Union of supported Gemini model identifiers. */
export type SupportedModel = (typeof MODEL_FALLBACK_LIST)[number];

/** Delay (ms) before retrying a transient model error once. */
export const MODEL_RETRY_DELAY_MS = 1500;

/** Total attempts per model before falling back to the next model. */
export const MODEL_MAX_ATTEMPTS = 2;

/** Maximum pasted opportunity characters embedded into the match prompt. */
export const OPPORTUNITY_PROMPT_MAX_CHARS = 5000;

/** Maximum recent conversation turns sent in chat prompts. */
export const CHAT_HISTORY_PROMPT_LIMIT = 10;

/** Minimum stage-matched opportunities required before widening to full catalog. */
export const MIN_STAGE_OPPORTUNITIES = 4;

/** Custom HTTP User-Agent header sent with Gemini SDK requests. */
export const GEMINI_USER_AGENT = 'aistudio-build';

/** Base prefix for all server JSON endpoints. */
export const API_PREFIX = '/api';

/** Base prefix for rate-limited career AI endpoints. */
export const CAREER_API_PREFIX = '/api/career';

/** Named route paths exposed by the Summit API server. */
export const API_ROUTES = {
  health: '/api/health',
  strategist: '/api/career/strategist',
  scoutCoach: '/api/career/scout-coach',
  match: '/api/career/match',
  chat: '/api/career/chat',
} as const;

/** Reads GEMINI_API_KEY from server environment variables without logging it. */
export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}
