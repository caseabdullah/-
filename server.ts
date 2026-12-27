import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_CANDIDATES: ReadonlyArray<{
  name: string;
  thinkingLevel: 'minimal' | 'low';
}> = [
  { name: 'gemini-helium', thinkingLevel: 'minimal' },
  { name: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
  { name: 'gemini-4-hydrogen', thinkingLevel: 'low' },
];
const MAX_TOPIC_LENGTH = 6000;
const ALLOWED_LANGUAGES = new Set(['English', 'Urdu']);
const ALLOWED_MODES = new Set(['standard', 'simpler']);
const ALLOWED_SOURCE_REFS = new Set([
  'Summary',
  'Example',
  'Key point 1',
  'Key point 2',
  'Key point 3',
]);

type StudyLanguage = 'English' | 'Urdu';
type ExplainMode = 'standard' | 'simpler';

interface RawExplanation {
  title?: unknown;
  summary?: unknown;
  exampleTitle?: unknown;
  example?: unknown;
  keyPoints?: unknown;
  keyTerms?: unknown;
}

interface ExplanationPayload {
  title: string;
  summary: string;
  exampleTitle: string;
  example: string;
  keyPoints: [string, string, string];
  keyTerms: string[];
  mode: ExplainMode;
  language: StudyLanguage;
}

interface RawQuizResponse {
  questions?: unknown;
}

interface QuizQuestionPayload {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  feedback: string;
  weakPoint: string;
  sourceRef: 'Summary' | 'Example' | 'Key point 1' | 'Key point 2' | 'Key point 3';
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Simple in-memory per-IP rate limiter to prevent accidental runaway calls
const requestWindows = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 40;

// In-memory cooldown map so a model that hit its daily/rate quota is skipped temporarily
const modelCooldownUntil = new Map<string, number>();
const DEFAULT_QUOTA_COOLDOWN_MS = 15 * 60_000;
const MAX_QUOTA_COOLDOWN_MS = 60 * 60_000;
const RATE_LIMIT_COOLDOWN_MS = 60_000;

function parseRetryDelayMs(message: string): number | null {
  const match = message.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (!match || (!match[1] && !match[2] && !match[3])) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
  return totalMs > 0 ? Math.min(totalMs, MAX_QUOTA_COOLDOWN_MS) : null;
}

function isRateLimitError(statusCode: number, rawMessage: string): boolean {
  return (
    statusCode === 429 ||
    /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (requestWindows.get(ip) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestWindows.set(ip, recent);
    return true;
  }
  recent.push(now);
  requestWindows.set(ip, recent);
  return false;
}

function cleanText(value: unknown, maxLength = 1200): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; code?: number; message?: string } | undefined;
  const rawMessage = typeof err?.message === 'string' ? err.message : '';
  const statusCode =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.code === 'number'
        ? err.code
        : 0;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        'The study assistant is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets and try again.',
    };
  }

  if (
    statusCode === 403 ||
    /PERMISSION_DENIED|API_KEY_INVALID|invalid api key/i.test(rawMessage)
  ) {
    return {
      status: 502,
      message:
        'The Gemini API key could not be verified. Please check your key in Settings > Secrets.',
    };
  }

  if (isRateLimitError(statusCode, rawMessage)) {
    const isDailyLimit = /per day|daily/i.test(rawMessage);
    return {
      status: 429,
      message: isDailyLimit
        ? 'The daily free-tier limit for Gemini has been reached. Please try again later or select a billing-enabled API key in Settings > Secrets.'
        : 'Too many study requests right now. Please wait a moment and try again.',
    };
  }

  if (/timeout|aborted/i.test(rawMessage)) {
    return {
      status: 504,
      message:
        'The explanation took too long to arrive. Please tap retry with a shorter topic or try again.',
    };
  }

  return {
    status: 502,
    message:
      'Could not prepare your study notes right now. Please try again in a moment.',
  };
}

async function callGeminiJson<T>(
  systemInstruction: string,
  userPrompt: string,
  schema: Record<string, unknown>,
  retries = 1,
): Promise<T> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('MISSING_API_KEY');
  }

  const now = Date.now();
  const activeCandidates = MODEL_CANDIDATES.filter(
    (candidate) => (modelCooldownUntil.get(candidate.name) ?? 0) <= now,
  );
  // If every model is in cooldown, still probe the fallback list so recovery works immediately
  const candidatesToTry =
    activeCandidates.length > 0 ? activeCandidates : MODEL_CANDIDATES;

  let lastError: unknown;

  for (const candidate of candidatesToTry) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeoutPromise = new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Request timeout')), 45_000);
        });

        const interactionPromise = ai.interactions.create({
          model: candidate.name,
          input: userPrompt,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: candidate.thinkingLevel,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        });

        const interaction = await Promise.race([interactionPromise, timeoutPromise]);
        const outputText = interaction.output_text?.trim() ?? '';
        if (!outputText) {
          throw new Error('Empty response from model');
        }

        const jsonText = extractJsonObject(outputText);
        return JSON.parse(jsonText) as T;
      } catch (error) {
        lastError = error;
        const errObj = error as { status?: number; code?: number; message?: string } | undefined;
        const errMsg = typeof errObj?.message === 'string' ? errObj.message : '';
        const errStatus =
          typeof errObj?.status === 'number'
            ? errObj.status
            : typeof errObj?.code === 'number'
              ? errObj.code
              : 0;

        // Auth or invalid-key errors affect every model equally; stop immediately
        if (
          errStatus === 400 ||
          errStatus === 403 ||
          /MISSING_API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(errMsg)
        ) {
          throw lastError;
        }

        // On rate-limit / quota exhaustion, cool down this model and try the next candidate
        if (isRateLimitError(errStatus, errMsg)) {
          const isDailyLimit = /per day|daily/i.test(errMsg);
          const cooldownMs = isDailyLimit
            ? parseRetryDelayMs(errMsg) ?? DEFAULT_QUOTA_COOLDOWN_MS
            : RATE_LIMIT_COOLDOWN_MS;
          modelCooldownUntil.set(candidate.name, Date.now() + cooldownMs);
          console.warn(
            `[gemini] ${candidate.name} hit rate limit; cooling down for ${Math.round(cooldownMs / 1000)}s and failing over`,
          );
          break;
        }

        // If a model is temporarily unavailable (503 / 404), fail over to the next candidate
        if (errStatus === 404 || errStatus === 503) {
          console.warn(
            `[gemini] ${candidate.name} returned ${errStatus}; failing over`,
          );
          break;
        }

        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        }
      } finally {
        if (timer) {
          clearTimeout(timer);
        }
      }
    }
  }

  throw lastError;
}

const CONCEPT_MAP_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    layout: {
      type: 'string',
      enum: ['map', 'process'],
      description:
        'Use "process" if the topic is primarily a step-by-step sequence, cycle, or workflow (e.g., photosynthesis, digestion, compilation). Use "map" if the topic is a concept with a main idea and connected points (e.g., deadlock, opportunity cost, TCP vs UDP).',
    },
    title: {
      type: 'string',
      description: 'Short 2 to 5 word title for the diagram.',
    },
    nodes: {
      type: 'array',
      description: '4 to 7 concise diagram nodes.',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Short unique ID like n1, n2, n3.',
          },
          label: {
            type: 'string',
            description: 'Very short label (1 to 4 words max).',
          },
          detail: {
            type: 'string',
            description: 'One clear sentence explaining this point from the explanation.',
          },
          isCenter: {
            type: 'boolean',
            description: 'True only for the single main idea node when layout is "map".',
          },
        },
        required: ['id', 'label', 'detail', 'isCenter'],
      },
    },
    edges: {
      type: 'array',
      description: 'Connections linking node IDs with very short relation labels.',
      items: {
        type: 'object',
        properties: {
          from: { type: 'string', description: 'Source node id.' },
          to: { type: 'string', description: 'Target node id.' },
          label: {
            type: 'string',
            description:
              'Very short 1 to 3 word relation label (e.g., "causes", "leads to", "needs", "next").',
          },
        },
        required: ['from', 'to', 'label'],
      },
    },
  },
  required: ['layout', 'title', 'nodes', 'edges'],
};

const EXPLANATION_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short clear heading for the topic (2 to 7 words).',
    },
    summary: {
      type: 'string',
      description:
        'Short and simple explanation in 2 to 4 plain sentences. No markdown, no bullet characters.',
    },
    exampleTitle: {
      type: 'string',
      description:
        'Brief label for the everyday Pakistani example (2 to 5 words).',
    },
    example: {
      type: 'string',
      description:
        'One vivid, accurate everyday Pakistani example in 2 to 4 sentences (e.g., chai dhaba, rickshaw lane, hostel kitchen, cricket match, utility bill counter, bus stand).',
    },
    keyPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 3 crisp, exam-friendly key points.',
    },
    keyTerms: {
      type: 'array',
      items: { type: 'string' },
      description:
        '3 to 6 short exact key words or phrases (1 to 3 words each) that appear verbatim in the summary, example, or keyPoints, to highlight with a yellow marker.',
    },
    conceptMap: CONCEPT_MAP_SCHEMA,
  },
  required: [
    'title',
    'summary',
    'exampleTitle',
    'example',
    'keyPoints',
    'keyTerms',
    'conceptMap',
  ],
};

const QUIZ_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: {
            type: 'string',
            description:
              'Clear multiple-choice question based strictly on the provided explanation.',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exactly 4 distinct, concise answer options.',
          },
          correctIndex: {
            type: 'integer',
            description: 'Zero-based index (0, 1, 2, or 3) of the single right option.',
          },
          feedback: {
            type: 'string',
            description:
              'Short 1 to 2 sentence feedback referencing only the provided explanation.',
          },
          weakPoint: {
            type: 'string',
            description:
              'Short 3 to 8 word revision note describing what to review if missed.',
          },
          sourceRef: {
            type: 'string',
            enum: [
              'Summary',
              'Example',
              'Key point 1',
              'Key point 2',
              'Key point 3',
            ],
            description: 'Which part of the explanation this question tests.',
          },
        },
        required: [
          'question',
          'options',
          'correctIndex',
          'feedback',
          'weakPoint',
          'sourceRef',
        ],
      },
      description: 'Exactly 5 multiple-choice questions.',
    },
  },
  required: ['questions'],
};

function validateExplanation(
  raw: RawExplanation,
  language: StudyLanguage,
  mode: ExplainMode,
): ExplanationPayload {
  const title = cleanText(raw.title, 120);
  const summary = cleanText(raw.summary, 1000);
  const exampleTitle = cleanText(raw.exampleTitle, 90);
  const example = cleanText(raw.example, 1000);

  const rawPoints = Array.isArray(raw.keyPoints)
    ? raw.keyPoints.map((item) => cleanText(item, 320)).filter(Boolean)
    : [];

  if (!title || !summary || !example || rawPoints.length < 3) {
    throw new Error('Incomplete explanation returned');
  }

  const keyPoints: [string, string, string] = [
    rawPoints[0],
    rawPoints[1],
    rawPoints[2],
  ];

  const keyTerms = Array.isArray(raw.keyTerms)
    ? Array.from(
        new Set(
          raw.keyTerms
            .map((item) => cleanText(item, 48))
            .filter((term) => term.length >= 3),
        ),
      ).slice(0, 6)
    : [];

  return {
    title,
    summary,
    exampleTitle:
      exampleTitle ||
      (language === 'Urdu' ? 'روزمرہ مثال' : 'Everyday example'),
    example,
    keyPoints,
    keyTerms,
    mode,
    language,
  };
}

function validateQuiz(raw: RawQuizResponse): QuizQuestionPayload[] {
  if (!Array.isArray(raw.questions) || raw.questions.length < 5) {
    throw new Error('Expected 5 quiz questions');
  }

  const validated: QuizQuestionPayload[] = [];
  for (let i = 0; i < 5; i++) {
    const item = raw.questions[i] as Record<string, unknown> | undefined;
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid quiz question at index ${i}`);
    }

    const question = cleanText(item.question, 360);
    const rawOptions = Array.isArray(item.options)
      ? item.options.map((opt) => cleanText(opt, 200)).filter(Boolean)
      : [];

    if (!question || rawOptions.length < 4) {
      throw new Error(`Incomplete quiz options at index ${i}`);
    }

    const options: [string, string, string, string] = [
      rawOptions[0],
      rawOptions[1],
      rawOptions[2],
      rawOptions[3],
    ];

    const numericIndex = Number(item.correctIndex);
    const correctIndex =
      Number.isInteger(numericIndex) && numericIndex >= 0 && numericIndex <= 3
        ? numericIndex
        : 0;

    const feedback = cleanText(item.feedback, 360);
    const weakPoint = cleanText(item.weakPoint, 120);
    const rawRef = typeof item.sourceRef === 'string' ? item.sourceRef.trim() : 'Summary';
    const sourceRef = (
      ALLOWED_SOURCE_REFS.has(rawRef) ? rawRef : 'Summary'
    ) as QuizQuestionPayload['sourceRef'];

    if (!feedback || !weakPoint) {
      throw new Error(`Missing quiz feedback at index ${i}`);
    }

    validated.push({
      id: i + 1,
      question,
      options,
      correctIndex,
      feedback,
      weakPoint,
      sourceRef,
    });
  }

  return validated;
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/upload-extract', upload.single('file'), async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'No file uploaded. Please select a PDF, DOCX, or TXT file.' });
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'File is too large. Maximum allowed file size is 5 MB.' });
    return;
  }

  const originalName = file.originalname.toLowerCase();
  const isPdf = originalName.endsWith('.pdf') || file.mimetype === 'application/pdf';
  const isDocx = originalName.endsWith('.docx') || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const isTxt = originalName.endsWith('.txt') || file.mimetype === 'text/plain';

  if (!isPdf && !isDocx && !isTxt) {
    res.status(400).json({ error: 'Unsupported file type. Please upload a PDF, DOCX, or TXT file.' });
    return;
  }

  try {
    let extractedText = '';

    if (isTxt) {
      extractedText = file.buffer.toString('utf8');
    } else if (isDocx) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extractedText = result.value || '';
    } else if (isPdf) {
      try {
        const data = new Uint8Array(file.buffer);
        const pdf = await getDocumentProxy(data);
        const result = await extractText(pdf, { mergePages: true });
        const resText = (result as { text?: unknown }).text;
        extractedText = typeof resText === 'string'
          ? resText
          : Array.isArray(resText)
            ? (resText as string[]).join('\n')
            : String(resText || '');
      } catch (pdfErr) {
        console.error('[api/upload-extract] PDF extraction error:', pdfErr);
        throw new Error('This PDF could not be read. It may be password-protected, corrupted, or scanned without text.');
      }
    }

    const cleanedText = extractedText.replace(/\r\n/g, '\n').trim();
    if (!cleanedText) {
      res.status(400).json({ error: 'The uploaded file is empty or contains no readable text.' });
      return;
    }

    let truncated = false;
    let finalOutput = cleanedText;
    if (cleanedText.length > 6000) {
      finalOutput = cleanedText.slice(0, 6000);
      truncated = true;
    }

    res.json({
      text: finalOutput,
      truncated,
      fileName: file.originalname,
    });
  } catch (error) {
    console.error('[api/upload-extract] error:', error);
    const msg = error instanceof Error && error.message ? error.message : 'Could not extract text from the file. Please try another file.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/explain', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const rawTopic = typeof body?.topic === 'string' ? body.topic.trim() : '';
  const rawLanguage =
    typeof body?.language === 'string' ? body.language.trim() : '';
  const rawMode =
    typeof body?.mode === 'string' ? body.mode.trim() : 'standard';
  const previousExplanation =
    typeof body?.previousExplanation === 'string'
      ? body.previousExplanation.trim().slice(0, 2000)
      : '';

  if (!rawTopic) {
    res.status(400).json({
      error: 'Please enter a topic or paste your notes before continuing.',
    });
    return;
  }

  if (rawTopic.length > MAX_TOPIC_LENGTH) {
    res.status(400).json({
      error: `Your notes are a bit too long. Please keep them under ${MAX_TOPIC_LENGTH} characters.`,
    });
    return;
  }

  if (!ALLOWED_LANGUAGES.has(rawLanguage)) {
    res.status(400).json({
      error: 'Please choose either English or Urdu.',
    });
    return;
  }

  if (!ALLOWED_MODES.has(rawMode)) {
    res.status(400).json({ error: 'Invalid explanation mode requested.' });
    return;
  }

  const language = rawLanguage as StudyLanguage;
  const mode = rawMode as ExplainMode;

  const languageInstruction =
    language === 'Urdu'
      ? `Write ALL output strictly in natural, clear Urdu script (اردو - Perso-Arabic Nastaliq script). NEVER write in Hindi script, Devanagari script, or any other non-Urdu script. Keep standard technical terms (like "deadlock", "process", "resource", "CPU", "memory", "database") in English or transliterated in Urdu script as Pakistani university students naturally use them. Use warm, clear, friendly Urdu phrasing.`
      : `Write ALL output in clear, warm, easy-to-read English suitable for Pakistani university students who find textbook English heavy. Avoid stiff academic phrasing and rare words.`;

  const difficultyInstruction =
    mode === 'simpler'
      ? `The student tapped "Simpler please" because the previous explanation still felt confusing. Rewrite it in MUCH easier, shorter everyday words — like a sharp hostel roommate explaining it in 30 seconds over chai the night before an exam. Use short sentences, zero jargon, a crystal-clear everyday Pakistani analogy, and 3 very brief, memorable key points.`
      : `Give a crisp, exam-ready beginner explanation. Keep the summary short (2 to 4 plain sentences), give ONE vivid everyday Pakistani example (for example: traffic at a narrow Lahore/Karachi lane or rickshaw choke point, a chai dhaba, hostel kitchen, cricket match, university canteen queue, or bus stand), and EXACTLY 3 clear key points that directly help in an exam.`;

  const systemInstruction = [
    'You are Samjhao, a calm, clear study helper for university students in Pakistan.',
    'Explain concepts accurately without fluff, emojis, markdown symbols, or headings inside text fields.',
    languageInstruction,
    difficultyInstruction,
    'Every item in keyTerms must be copied verbatim (exact substring) from the summary, example, or keyPoints so the UI can highlight them with a marker.',
    'Also populate conceptMap (4 to 7 concise nodes, labels 1 to 4 words max, each detail strictly 1 short sentence, short 1 to 3 word edge labels like "causes" or "leads to"). Use layout="process" if the topic is a step-by-step sequence/cycle (e.g. photosynthesis, water cycle, sorting), otherwise use layout="map" with exactly one node having isCenter=true.',
    'Never invent unrelated facts if the student pasted specific notes — explain the pasted notes accurately.',
  ].join('\n');

  const userPromptParts = [
    `Topic or pasted notes:\n"""\n${rawTopic}\n"""`,
    `Language: ${language}`,
    `Mode: ${mode}`,
  ];
  if (mode === 'simpler' && previousExplanation) {
    userPromptParts.push(
      `Previous explanation that felt too hard (make this version noticeably easier):\n"""\n${previousExplanation}\n"""`,
    );
  }

  try {
    const raw = await callGeminiJson<RawExplanation & { conceptMap?: RawConceptMapResponse }>(
      systemInstruction,
      userPromptParts.join('\n\n'),
      EXPLANATION_SCHEMA,
      1,
    );
    const explanation = validateExplanation(raw, language, mode);
    let conceptMap: ConceptMapPayload | null = null;
    if (raw.conceptMap && typeof raw.conceptMap === 'object') {
      try {
        conceptMap = validateConceptMap(raw.conceptMap, language);
      } catch (mapErr) {
        console.warn(
          '[api/explain] conceptMap skipped:',
          mapErr instanceof Error ? mapErr.message : mapErr,
        );
      }
    }
    res.json({ explanation, conceptMap });
  } catch (error) {
    const formatted = formatGeminiError(error);
    console.error('[api/explain] error:', error instanceof Error ? error.message : error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/quiz', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const rawLanguage =
    typeof body?.language === 'string' ? body.language.trim() : '';
  const exp = body?.explanation as Record<string, unknown> | undefined;

  if (!ALLOWED_LANGUAGES.has(rawLanguage)) {
    res.status(400).json({
      error: 'Please choose either English or Urdu.',
    });
    return;
  }

  const title = cleanText(exp?.title, 160);
  const summary = cleanText(exp?.summary, 1200);
  const exampleTitle = cleanText(exp?.exampleTitle, 120);
  const example = cleanText(exp?.example, 1200);
  const rawPoints = Array.isArray(exp?.keyPoints)
    ? exp.keyPoints.map((p) => cleanText(p, 400)).filter(Boolean)
    : [];

  if (!title || !summary || !example || rawPoints.length < 3) {
    res.status(400).json({
      error: 'Please generate an explanation first before starting the quiz.',
    });
    return;
  }

  const language = rawLanguage as StudyLanguage;

  const languageInstruction =
    language === 'Urdu'
      ? `Write ALL questions, options, feedback, and weakPoint labels strictly in natural Urdu script (اردو - Perso-Arabic Nastaliq script). NEVER write in Hindi script or Devanagari script. Keep core technical terms in English or Urdu transliteration when natural.`
      : `Write ALL questions, options, feedback, and weakPoint labels in clear, simple English matching the explanation tone.`;

  const systemInstruction = [
    'You are Samjhao, writing a quick 5-question multiple-choice check for a university student.',
    'STRICT GROUNDING RULE: Base every single question, option, and feedback ONLY on the explanation provided below. Do NOT test outside textbook facts, definitions, formulas, or names that are NOT explicitly mentioned in the provided explanation (for example, do not ask about Coffman conditions or Banker algorithm unless they appear in the text below).',
    'Create EXACTLY 5 distinct questions that cover different parts of the explanation: Summary, Example, Key point 1, Key point 2, and Key point 3.',
    'Write natural exam-style question stems. Do NOT mention labels like "Summary", "Key point 1", "Key point 2", "Key point 3", or "mutabiq" inside the question text itself.',
    'Each question must have EXACTLY 4 concise, believable options with ONE clearly correct answer. Avoid "All of the above" or "None of the above".',
    'Vary correctIndex across the 5 questions (do not put every answer at index 0).',
    'No emojis, no markdown, no prefixes like "A)" or "1." inside options.',
    'Keep feedback factual and neutral in 1 to 2 plain sentences explaining why the right answer matches the notes. Do NOT start feedback with praise words like "Correct!", "Great!", "Bilkul sahi!", "Shabash!", or "Zabardast!", because the same feedback is shown for both right and wrong picks.',
    'Keep weakPoint short (3 to 8 words) so the results screen can list exactly what to revise.',
    languageInstruction,
  ].join('\n');

  const userPrompt = [
    'Grounded Explanation (ONLY use facts from this text):',
    `Title: ${title}`,
    `Summary: ${summary}`,
    `Example (${exampleTitle || 'Everyday example'}): ${example}`,
    `Key point 1: ${rawPoints[0]}`,
    `Key point 2: ${rawPoints[1]}`,
    `Key point 3: ${rawPoints[2]}`,
    '',
    'Generate exactly 5 multiple-choice questions testing only the text above.',
  ].join('\n');

  try {
    const raw = await callGeminiJson<RawQuizResponse>(
      systemInstruction,
      userPrompt,
      QUIZ_SCHEMA,
      1,
    );
    const questions = validateQuiz(raw);
    res.json({ questions });
  } catch (error) {
    const formatted = formatGeminiError(error);
    console.error('[api/quiz] error:', error instanceof Error ? error.message : error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

interface RawConceptMapResponse {
  layout?: unknown;
  title?: unknown;
  nodes?: unknown;
  edges?: unknown;
}

interface ConceptMapPayload {
  layout: 'map' | 'process';
  title: string;
  nodes: Array<{ id: string; label: string; detail: string; isCenter?: boolean }>;
  edges: Array<{ from: string; to: string; label: string }>;
  language: StudyLanguage;
}

function validateConceptMap(
  raw: RawConceptMapResponse,
  language: StudyLanguage,
): ConceptMapPayload {
  const layout: 'map' | 'process' = raw.layout === 'process' ? 'process' : 'map';
  const title = cleanText(raw.title, 80) || 'Concept map';

  const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const nodes: ConceptMapPayload['nodes'] = [];
  const seenIds = new Set<string>();

  for (const entry of rawNodes) {
    if (nodes.length >= 7) break;
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const label = cleanText(obj.label, 44);
    const detail = cleanText(obj.detail, 220);
    if (!label || !detail) continue;

    let id = cleanText(obj.id, 16).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id || seenIds.has(id)) {
      id = `n${nodes.length + 1}`;
    }
    seenIds.add(id);

    nodes.push({
      id,
      label,
      detail,
      isCenter: Boolean(obj.isCenter),
    });
  }

  if (nodes.length < 4) {
    throw new Error('Concept map needs at least 4 nodes');
  }

  // Normalize center flag cleanly
  if (layout === 'map') {
    const firstCenterIdx = nodes.findIndex((n) => n.isCenter);
    const centerIdx = firstCenterIdx >= 0 ? firstCenterIdx : 0;
    nodes.forEach((n, idx) => {
      n.isCenter = idx === centerIdx;
    });
  } else {
    nodes.forEach((n) => {
      n.isCenter = false;
    });
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  const rawEdges = Array.isArray(raw.edges) ? raw.edges : [];
  const seenEdges = new Set<string>();
  const edges: ConceptMapPayload['edges'] = [];

  for (const entry of rawEdges) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const from = cleanText(obj.from, 16).replace(/[^a-zA-Z0-9_-]/g, '');
    const to = cleanText(obj.to, 16).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!nodeIds.has(from) || !nodeIds.has(to) || from === to) continue;

    const edgeKey = `${from}->${to}`;
    if (seenEdges.has(edgeKey)) continue;
    seenEdges.add(edgeKey);

    const label =
      cleanText(obj.label, 24) ||
      (layout === 'process'
        ? language === 'Urdu'
          ? 'پھر'
          : 'next'
        : language === 'Urdu'
          ? 'جڑا ہے'
          : 'connects');

    edges.push({ from, to, label });
    if (edges.length >= 10) break;
  }

  // Guarantee the diagram is connected even if the model returned sparse edges
  if (edges.length < Math.min(3, nodes.length - 1)) {
    if (layout === 'process') {
      for (let i = 0; i < nodes.length - 1; i++) {
        const key = `${nodes[i].id}->${nodes[i + 1].id}`;
        if (!seenEdges.has(key)) {
          edges.push({
            from: nodes[i].id,
            to: nodes[i + 1].id,
            label: language === 'Urdu' ? 'اگلا قدم' : 'next',
          });
          seenEdges.add(key);
        }
      }
    } else {
      const center = nodes.find((n) => n.isCenter) ?? nodes[0];
      for (const node of nodes) {
        if (node.id === center.id) continue;
        const key = `${center.id}->${node.id}`;
        if (!seenEdges.has(key)) {
          edges.push({
            from: center.id,
            to: node.id,
            label: language === 'Urdu' ? 'حصہ' : 'includes',
          });
          seenEdges.add(key);
        }
      }
    }
  }

  return { layout, title, nodes, edges, language };
}

app.post('/api/concept-map', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const rawLanguage =
    typeof body?.language === 'string' ? body.language.trim() : '';
  const exp = body?.explanation as Record<string, unknown> | undefined;

  if (!ALLOWED_LANGUAGES.has(rawLanguage)) {
    res.status(400).json({
      error: 'Please choose either English or Urdu.',
    });
    return;
  }

  const title = cleanText(exp?.title, 160);
  const summary = cleanText(exp?.summary, 1200);
  const exampleTitle = cleanText(exp?.exampleTitle, 120);
  const example = cleanText(exp?.example, 1200);
  const rawPoints = Array.isArray(exp?.keyPoints)
    ? exp.keyPoints.map((p) => cleanText(p, 400)).filter(Boolean)
    : [];

  if (!title || !summary || rawPoints.length < 3) {
    res.status(400).json({
      error: 'Please generate an explanation first before drawing a concept map.',
    });
    return;
  }

  const language = rawLanguage as StudyLanguage;

  const languageInstruction =
    language === 'Urdu'
      ? `Write ALL titles, node labels, edge labels, and one-line details strictly in natural Urdu script (اردو - Perso-Arabic Nastaliq script). NEVER write in Hindi script or Devanagari script. Keep standard technical words in English or Urdu script when natural.`
      : `Write ALL titles, node labels, edge labels, and one-line details in clear, simple English matching the study notes.`;

  const systemInstruction = [
    'You are Samjhao, turning a short student explanation into a clean visual diagram.',
    'Choose layout="process" if the topic is a step-by-step sequence or cycle (such as photosynthesis, water cycle, digestion, compilation, sorting). Choose layout="map" if the topic is a concept with a main idea and connected ideas/causes/conditions (such as deadlock, opportunity cost, TCP vs UDP).',
    'Include 4 to 7 concise nodes. Keep EVERY node label super short (1 to 4 words max) so boxes never overflow.',
    'Keep EVERY detail strictly to ONE short sentence explaining that node from the notes.',
    'For layout="map", mark EXACTLY ONE node with isCenter=true (the main topic) and connect it cleanly to all other key points with short 1 to 3 word relation labels on edges (like "causes", "leads to", "needs", "fixed by", "example").',
    'For layout="process", set isCenter=false on every node, order nodes in exact step order (first step first, last step last), and connect them sequentially (n1->n2, n2->n3, ...) with short 1 to 3 word transition labels.',
    'Base everything on the provided explanation. No emojis, no markdown.',
    languageInstruction,
  ].join('\n');

  const userPrompt = [
    'Build a Concept Map or Process Flowchart JSON for these notes:',
    `Title: ${title}`,
    `Summary: ${summary}`,
    example ? `Example (${exampleTitle || 'Everyday example'}): ${example}` : '',
    `Key point 1: ${rawPoints[0]}`,
    `Key point 2: ${rawPoints[1]}`,
    `Key point 3: ${rawPoints[2]}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const raw = await callGeminiJson<RawConceptMapResponse>(
      systemInstruction,
      userPrompt,
      CONCEPT_MAP_SCHEMA,
      1,
    );
    const conceptMap = validateConceptMap(raw, language);
    res.json({ conceptMap });
  } catch (error) {
    const formatted = formatGeminiError(error);
    console.error(
      '[api/concept-map] error:',
      error instanceof Error ? error.message : error,
    );
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Samjhao server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
