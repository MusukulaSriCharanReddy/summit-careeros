import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  OPPORTUNITIES_CATALOG,
  OPPORTUNITIES_BY_ID,
  RESOURCES_CATALOG,
  getStageLabel,
} from './src/data/catalog.ts';
import {
  formatFriendlyError,
  generateWithModelFallback,
  sanitizeErrorForLog,
  sanitizeScoutCoachOutput,
  sanitizeStrategistOutput,
} from './src/server/aiHelpers.ts';
import { createRateLimiter } from './src/server/rateLimit.ts';
import {
  validateChatRequest,
  validateMatchRequest,
  validateScoutCoachRequest,
  validateStrategistRequest,
} from './src/server/validation.ts';
import type {
  ScoutCoachResult,
  StrategistResult,
  UserProfile,
} from './src/types/career.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_RULES = `You are Summit, a calm, honest AI Career OS built for Indian students and early-career learners.
STRICT RULES FOR EVERY RESPONSE:
1. Write in simple, clear English that a Class 10 student in India can understand easily. Avoid heavy jargon.
2. Be honest and realistic. Never promise guaranteed jobs, admissions, or salaries.
3. Use India context: Indian education boards (CBSE, ICSE, State SSC), streams (MPC, BiPC, CEC, MEC, HEC, Diploma, ITI), entrance paths (JEE, NEET, CUET, CLAT, NID, NIFT, GATE, CAT, etc.), and approximate salary ranges in LPA (Lakhs Per Annum) clearly phrased as approximate ranges.
4. NEVER invent URLs, website links, or specific calendar dates/deadlines.
5. Whenever picking opportunities or learning resources, ONLY pick exact IDs from the provided fixed catalogs.
6. Respect the user's agency: Summit suggests options; the student and their family make the final decisions.`;

/** Creates a server-only Gemini SDK client using GEMINI_API_KEY from process.env. */
function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/** Runs a structured-JSON Gemini call with retry and model fallback chain. */
async function generateStructuredJson<T>(
  label: string,
  contents: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const ai = getAIClient();
  const { data } = await generateWithModelFallback<T>({
    label,
    callModel: async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_RULES,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      return response.text ?? '';
    },
  });
  return data;
}

/** Formats a validated student profile into a structured prompt block. */
function formatProfilePrompt(profile: UserProfile): string {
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

const RESOURCE_IDS = RESOURCES_CATALOG.map((r) => r.id);

const RESOURCES_LIST_TEXT = RESOURCES_CATALOG.map(
  (r) => `- ${r.id} | ${r.title}`
).join('\n');

const STRATEGIST_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Warm, clear 2-3 sentence overview of the student profile and recommended direction in simple English.',
    },
    careers: {
      type: Type.ARRAY,
      description: 'Exactly 3 well-matched career paths ordered by best fit first.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          fit: { type: Type.INTEGER, description: 'Fit score between 0 and 100.' },
          why: { type: Type.STRING, description: 'Simple explanation linking their interests, strengths, and RIASEC answers.' },
          type: { type: Type.STRING, enum: ['Established', 'Emerging'] },
          entry_route: { type: Type.STRING, description: 'Practical India entry route from their current stage.' },
          salary_india: { type: Type.STRING, description: 'Approximate entry-to-mid India salary range in LPA, e.g. "Approx. ₹5–10 LPA starting".' },
          outlook: { type: Type.STRING, description: 'Honest, clear 1-2 sentence future outlook in India.' },
        },
        required: ['title', 'fit', 'why', 'type', 'entry_route', 'salary_india', 'outlook'],
      },
    },
    chosen_career: {
      type: Type.STRING,
      description: 'Exact title of the top recommended career from the 3 careers.',
    },
    next_step_advice: {
      type: Type.STRING,
      description: 'The single most important next step right now. For Class 10 or Intermediate students, give clear stream advice (e.g. MPC, BiPC, CEC, MEC, HEC, Polytechnic Diploma, or ITI) and explain why.',
    },
    roadmap: {
      type: Type.ARRAY,
      description: 'Exactly 4 sequential roadmap phases from now to career launch.',
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING, description: 'Short phase title, e.g. "Phase 1: Build Strong Foundations".' },
          timeframe: { type: Type.STRING, description: 'Relative timeframe without fake calendar dates, e.g. "Months 1–3" or "Class 11–12".' },
          goals: {
            type: Type.ARRAY,
            description: 'Exactly 3 concrete, actionable goals for this phase.',
            items: { type: Type.STRING },
          },
          milestone: { type: Type.STRING, description: 'One clear milestone that proves this phase is complete.' },
        },
        required: ['phase', 'timeframe', 'goals', 'milestone'],
      },
    },
    alternatives: {
      type: Type.ARRAY,
      description: 'Exactly 2 realistic backup or alternative paths.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          when: { type: Type.STRING, description: 'When to consider switching to this path.' },
        },
        required: ['title', 'when'],
      },
    },
    skills: {
      type: Type.ARRAY,
      description: '5 to 7 core skills to build for the chosen career.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          current: { type: Type.INTEGER, description: 'Estimated current level from 0 to 5.' },
          target: { type: Type.INTEGER, description: 'Target level from 1 to 5.' },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          resource_ids: {
            type: Type.ARRAY,
            description: '1 to 3 exact IDs from the provided RESOURCES list only.',
            items: { type: Type.STRING, enum: RESOURCE_IDS },
          },
        },
        required: ['name', 'current', 'target', 'priority', 'resource_ids'],
      },
    },
    daily_plan: {
      type: Type.ARRAY,
      description: 'Exactly 7 days (Day 1 to Day 7) starter learning plan fitting their weekly hours.',
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING, description: 'e.g. "Day 1"' },
          task: { type: Type.STRING, description: 'Simple, concrete action the student can do today.' },
          minutes: { type: Type.INTEGER, description: 'Estimated minutes (e.g. 30, 45, 60).' },
        },
        required: ['day', 'task', 'minutes'],
      },
    },
    projects: {
      type: Type.ARRAY,
      description: 'Exactly 3 hands-on projects: one Beginner, one Intermediate, one Advanced.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          level: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
          description: { type: Type.STRING },
          skills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          steps: {
            type: Type.ARRAY,
            description: '4 clear build steps.',
            items: { type: Type.STRING },
          },
          showcase: { type: Type.STRING, description: 'Practical tip on how to publish and explain this project on GitHub or a portfolio.' },
        },
        required: ['title', 'level', 'description', 'skills', 'steps', 'showcase'],
      },
    },
  },
  required: [
    'summary',
    'careers',
    'chosen_career',
    'next_step_advice',
    'roadmap',
    'alternatives',
    'skills',
    'daily_plan',
    'projects',
  ],
};

function buildScoutCoachSchema(allowedOpportunityIds: string[]) {
  return {
    type: Type.OBJECT,
    properties: {
      opportunities: {
        type: Type.ARRAY,
        description: '4 to 6 unique opportunities picked strictly by ID from the allowed list.',
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING, enum: allowedOpportunityIds },
            why: { type: Type.STRING, description: 'Why this opportunity fits this student right now.' },
            action: { type: Type.STRING, description: 'Concrete first step the student should take on the site (never invent dates or URLs).' },
          },
          required: ['id', 'why', 'action'],
        },
      },
      identity: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING, description: 'Clean, honest headline suitable for a student profile or LinkedIn/GitHub.' },
          about: { type: Type.STRING, description: 'Short 3-4 sentence About section in first person, honest to their current stage.' },
          resume_bullets: {
            type: Type.ARRAY,
            description: 'Exactly 4 honest, well-written starter resume or bio bullets appropriate for their stage.',
            items: { type: Type.STRING },
          },
          portfolio_sections: {
            type: Type.ARRAY,
            description: '4-5 clear sections to include in their simple portfolio or GitHub profile README.',
            items: { type: Type.STRING },
          },
        },
        required: ['headline', 'about', 'resume_bullets', 'portfolio_sections'],
      },
      interview: {
        type: Type.ARRAY,
        description: 'Exactly 5 realistic interview or admission/scholarship Q&As for their stage and chosen career.',
        items: {
          type: Type.OBJECT,
          properties: {
            q: { type: Type.STRING, description: 'Question they are likely to be asked.' },
            tip: { type: Type.STRING, description: 'Simple, practical tip on how to answer honestly and clearly.' },
          },
          required: ['q', 'tip'],
        },
      },
      readiness: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Honest current readiness score from 0 to 100 for their chosen career.' },
          strengths: {
            type: Type.ARRAY,
            description: '3-4 genuine strengths they already bring.',
            items: { type: Type.STRING },
          },
          gaps: {
            type: Type.ARRAY,
            description: '3-4 clear, encouraging gaps to work on next.',
            items: { type: Type.STRING },
          },
        },
        required: ['score', 'strengths', 'gaps'],
      },
      weekly_plan: {
        type: Type.ARRAY,
        description: 'Exactly 5 focused tasks for this week.',
        items: {
          type: Type.OBJECT,
          properties: {
            task: { type: Type.STRING },
            pillar: { type: Type.STRING, description: 'Short pillar label such as Learn, Build, Explore, Profile, or Practice.' },
            effort: { type: Type.STRING, description: 'Estimated effort such as "45 min" or "1.5 hrs".' },
          },
          required: ['task', 'pillar', 'effort'],
        },
      },
    },
    required: ['opportunities', 'identity', 'interview', 'readiness', 'weekly_plan'],
  };
}

const MATCH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    match_score: { type: Type.INTEGER, description: 'Honest match percentage from 0 to 100.' },
    verdict: { type: Type.STRING, description: 'Short honest verdict in 1-2 sentences (e.g. Good stretch opportunity / Strong match / Build basics first).' },
    matched_skills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    missing_skills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    tailored_bullets: {
      type: Type.ARRAY,
      description: 'Exactly 4 honest resume or application bullets tailored to this opportunity without fabricating fake experience.',
      items: { type: Type.STRING },
    },
    cover_note: {
      type: Type.STRING,
      description: 'Short, authentic 4-5 sentence cover note or message the student can adapt and send.',
    },
    prep_plan: {
      type: Type.ARRAY,
      description: '4 clear preparation steps before applying or interviewing.',
      items: { type: Type.STRING },
    },
  },
  required: [
    'match_score',
    'verdict',
    'matched_skills',
    'missing_skills',
    'tailored_bullets',
    'cover_note',
    'prep_plan',
  ],
};

const CHAT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Clear, encouraging, honest response in simple English tailored to the student profile and Career OS plan. Never invent URLs or dates.',
    },
    follow_ups: {
      type: Type.ARRAY,
      description: '2 to 3 short, helpful follow-up questions the student can click next.',
      items: { type: Type.STRING },
    },
  },
  required: ['reply', 'follow_ups'],
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Safe, iframe-compatible security headers for all responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  // Strict JSON payload size limit for API endpoints
  app.use('/api', express.json({ limit: '256kb' }));

  // Per-IP rate limiter on /api routes (45 requests per 60s window)
  const apiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 45,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/career', (req, res, next) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const decision = apiRateLimiter.check(clientIp);
    res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests in a short time. Please wait a few seconds and try again.',
      });
      return;
    }
    next();
  });

  // Agent Call A: Profile Analyst + Career Strategist
  app.post('/api/career/strategist', async (req, res) => {
    try {
      const validation = validateStrategistRequest(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const { profile } = validation.value;
      const prompt = `${formatProfilePrompt(profile)}

FIXED RESOURCES CATALOG (ONLY use exact IDs from this list in skills[].resource_ids):
${RESOURCES_LIST_TEXT}

TASK:
Act as Profile Analyst and Career Strategist.
1. Analyze the student's stage, details, interests, strengths, hobbies, existing skills, available hours, and RIASEC responses.
2. Recommend 3 realistic career paths suited to India, highlight the best fit as chosen_career.
3. Provide clear next_step_advice. If stage is Class 10 or Intermediate (11–12), explicitly give clear stream advice (like MPC, BiPC, CEC, MEC, HEC, Polytechnic Diploma, or ITI) and explain why in plain language.
4. Create a 4-phase roadmap (3 goals per phase + 1 milestone), 2 alternative paths, 5–7 skills with honest current (0–5) vs target (0–5) ratings and verified resource_ids, a 7-day starter daily_plan matching their ${profile.hoursPerWeek} hrs/week budget, and 3 projects (Beginner, Intermediate, Advanced) with steps and GitHub showcase tips.
Remember: simple English, honest approximate LPA salary ranges, zero invented URLs or dates.`;

      const parsed = await generateStructuredJson<StrategistResult>(
        'strategist',
        prompt,
        STRATEGIST_SCHEMA
      );

      res.json(sanitizeStrategistOutput(parsed));
    } catch (err) {
      console.error('Strategist API error:', sanitizeErrorForLog(err));
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  // Agent Call B: Opportunity Scout + Identity Coach + Weekly Planner
  app.post('/api/career/scout-coach', async (req, res) => {
    try {
      const validation = validateScoutCoachRequest(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const { profile, strategist } = validation.value;
      const stageEligible = OPPORTUNITIES_CATALOG.filter((o) =>
        o.stages.includes(profile.stage)
      );
      const eligibleCatalog =
        stageEligible.length >= 4 ? stageEligible : OPPORTUNITIES_CATALOG;
      const eligibleIds = eligibleCatalog.map((o) => o.id);
      const eligibleListText = eligibleCatalog
        .map((o) => `- ${o.id} | ${o.name} | ${o.category}`)
        .join('\n');

      const prompt = `${formatProfilePrompt(profile)}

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

      const parsed = await generateStructuredJson<ScoutCoachResult>(
        'scout-coach',
        prompt,
        buildScoutCoachSchema(eligibleIds)
      );

      res.json(sanitizeScoutCoachOutput(parsed));
    } catch (err) {
      console.error('Scout-Coach API error:', sanitizeErrorForLog(err));
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  // Tab 7: Match me to an opportunity
  app.post('/api/career/match', async (req, res) => {
    try {
      const validation = validateMatchRequest(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const { profile, strategist, opportunityText } = validation.value;
      const skillsSummary = (strategist.skills || [])
        .map((s) => `${s.name} (current ${s.current}/5)`)
        .join(', ');
      const prompt = `${formatProfilePrompt(profile)}

CHOSEN CAREER: ${strategist.chosen_career}
CURRENT SKILLS IN PLAN: ${skillsSummary || 'Not specified'}

OPPORTUNITY DESCRIPTION PASTED BY STUDENT:
"""
${opportunityText.slice(0, 5000)}
"""

TASK:
Honestly evaluate how well ${profile.name} matches this opportunity right now.
- Return match_score (0–100), a clear honest verdict, matched_skills, missing_skills, 4 tailored honest resume/application bullets (never invent fake experience), a short cover_note, and a 4-step prep_plan.
- Keep English simple, encouraging, and grounded in India context. Never invent URLs or dates.`;

      const parsed = await generateStructuredJson<Record<string, unknown>>(
        'match',
        prompt,
        MATCH_SCHEMA
      );

      res.json({
        ...parsed,
        match_score: Math.max(0, Math.min(100, Math.round(Number(parsed.match_score) || 0))),
      });
    } catch (err) {
      console.error('Match API error:', sanitizeErrorForLog(err));
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  // Tab 8: Contextual AI Career Agent Chat & Mock Interview
  app.post('/api/career/chat', async (req, res) => {
    try {
      const validation = validateChatRequest(req.body);
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const { profile, strategist, scoutCoach, history, message, mode } = validation.value;

      const oppNames = (scoutCoach.opportunities || [])
        .map((o) => OPPORTUNITIES_BY_ID[o.id]?.name)
        .filter(Boolean)
        .join(', ');

      const recentHistory = history
        .slice(-10)
        .map((h) => `${h.role === 'user' ? profile.name : 'Summit'}: ${h.content}`)
        .join('\n');

      const modeInstruction =
        mode === 'mock_interview'
          ? 'MOCK INTERVIEW MODE: Act as a warm, realistic interviewer for this student’s stage and career path. Ask ONE clear question at a time, wait for their answer, give brief honest feedback (what worked + 1 tip to improve), and then ask the next question.'
          : 'CAREER COACH MODE: Answer clearly and warmly using the student’s full Career OS plan. Use short paragraphs or simple bullet points when helpful.';

      const prompt = `${formatProfilePrompt(profile)}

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

      const parsed = await generateStructuredJson<{
        reply: string;
        follow_ups: string[];
      }>(mode === 'mock_interview' ? 'mock_interview' : 'chat', prompt, CHAT_SCHEMA);

      res.json(parsed);
    } catch (err) {
      console.error('Chat API error:', sanitizeErrorForLog(err));
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  // Ensure unmatched /api routes and API parsing errors always return JSON, never index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('API middleware error:', sanitizeErrorForLog(err));
      const isTooLarge =
        typeof err === 'object' &&
        err !== null &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large';
      res.status(isTooLarge ? 413 : 400).json({
        error: isTooLarge
          ? 'Request payload is too large. Please shorten your input and try again.'
          : 'Invalid API request. Please try again.',
      });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Summit — AI Career OS running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', sanitizeErrorForLog(err));
  process.exit(1);
});
