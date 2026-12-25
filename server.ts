import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

// Limit JSON payloads (allow moderate base64 images for Doubt Solver)
app.use(express.json({ limit: '6mb' }));

// Basic server-side in-memory rate limit per IP for AI endpoints
const aiRateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 25;

function checkAiRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = aiRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    aiRateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const VALID_TOOLS = new Set([
  'teacher',
  'notes',
  'paper',
  'mcq',
  'homework',
  'doubt',
  'quiz',
]);

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

function safeTrim(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/ai/generate', async (req: Request, res: Response) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAiRateLimit(clientIp)) {
    res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const tool = safeTrim(req.body?.tool, 30);
  const prompt = safeTrim(req.body?.prompt, 4000);
  const subject = safeTrim(req.body?.subject, 80) || 'General';
  const className = safeTrim(req.body?.className, 40) || 'Class 10';
  const board = safeTrim(req.body?.board, 40) || 'CBSE';
  const language = req.body?.language === 'Hindi' ? 'Hindi' : req.body?.language === 'Bilingual' ? 'Bilingual' : 'English';
  const difficulty = safeTrim(req.body?.difficulty, 20) || 'Moderate';
  const countRaw = Number(req.body?.count);
  const questionCount = Number.isFinite(countRaw) ? Math.min(Math.max(Math.round(countRaw), 3), 15) : 5;
  const totalMarksRaw = Number(req.body?.totalMarks);
  const totalMarks = Number.isFinite(totalMarksRaw) ? Math.min(Math.max(Math.round(totalMarksRaw), 10), 100) : 40;
  const imageData = typeof req.body?.imageData === 'string' ? req.body.imageData : '';
  const imageMime = safeTrim(req.body?.imageMime, 40);

  if (!VALID_TOOLS.has(tool)) {
    res.status(400).json({ error: 'Invalid AI tool requested.' });
    return;
  }

  if (!prompt && !imageData) {
    res.status(400).json({ error: 'Please enter a topic, question, or chapter before generating.' });
    return;
  }

  const langInstruction =
    language === 'Hindi'
      ? 'Respond completely in clear, accurate Hindi (Devanagari script), keeping standard mathematical/scientific symbols and formulas clear.'
      : language === 'Bilingual'
      ? 'Provide the explanation in English followed by clear Hindi (Devanagari script) explanations for key terms and summaries.'
      : 'Respond in clear, accessible English appropriate for Indian school students.';

  const basePersona = `You are a senior faculty member at Krishna Coaching Center, Kadipur, Sultanpur, Uttar Pradesh, mentoring Classes 6 to 12 across CBSE, ICSE, UP Board, IIT Foundation, NEET Foundation, Navodaya, and Sainik School preparation. ${langInstruction}`;

  try {
    // Structured JSON outputs for MCQ & Quiz generators
    if (tool === 'mcq' || tool === 'quiz') {
      const systemInstruction = `${basePersona} Generate accurate, syllabus-aligned multiple-choice questions with 4 distinct options (indices 0 to 3), one strictly verified correctAnswerIndex, and a concise explanation.`;
      const userPrompt = `Create exactly ${questionCount} ${difficulty}-level MCQs for ${className} (${board}), Subject: ${subject}, Topic: ${prompt}. Return valid JSON matching the requested schema.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctAnswerIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctAnswerIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'questions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      const questions = Array.isArray(parsed.questions)
        ? parsed.questions
            .filter(
              (q: any) =>
                q &&
                typeof q.question === 'string' &&
                Array.isArray(q.options) &&
                q.options.length >= 2 &&
                typeof q.correctAnswerIndex === 'number'
            )
            .slice(0, 15)
            .map((q: any, idx: number) => ({
              id: `ai-q-${idx + 1}`,
              question: q.question.slice(0, 500),
              options: q.options.slice(0, 4).map((o: any) => String(o).slice(0, 200)),
              correctAnswerIndex: Math.min(Math.max(Math.round(q.correctAnswerIndex), 0), 3),
              explanation: typeof q.explanation === 'string' ? q.explanation.slice(0, 600) : '',
            }))
        : [];

      res.json({
        tool,
        title: typeof parsed.title === 'string' ? parsed.title.slice(0, 160) : `${subject} Practice Set`,
        questions,
      });
      return;
    }

    // Markdown academic responses for Teacher, Notes, Paper, Homework, Doubt
    let systemInstruction = basePersona;
    let userText = '';

    if (tool === 'teacher') {
      systemInstruction += ' Explain the concept like an inspiring classroom teacher: start with core intuition, present definitions and key formulas cleanly, include a worked example, and end with 2 quick practice check questions.';
      userText = `Class: ${className} (${board})\nSubject: ${subject}\nTopic to teach: ${prompt}`;
    } else if (tool === 'notes') {
      systemInstruction += ' Generate crisp, exam-ready chapter revision notes formatted in clean Markdown: Key Definitions, Important Formulas / Laws, Core Concepts (bullet points), Common Mistakes to Avoid, and Quick Revision Summary.';
      userText = `Class: ${className} (${board})\nSubject: ${subject}\nChapter / Topic: ${prompt}`;
    } else if (tool === 'paper') {
      systemInstruction += ' Draft a balanced, printable school examination question paper with clear header (Krishna Coaching Center, Kadipur, Sultanpur), General Instructions, Section A (MCQs / Very Short), Section B (Short Answer), Section C (Long Answer / Numericals), and a concise Answer Key / Marking Scheme at the end.';
      userText = `Class: ${className} (${board})\nSubject: ${subject}\nDifficulty: ${difficulty}\nTotal Marks: ${totalMarks}\nSyllabus / Chapters: ${prompt}`;
    } else if (tool === 'homework') {
      systemInstruction += ' Act as a patient homework guide. Break down the problem step by step so the student learns the method, highlight the formula or rule used at each step, and finish with the verified answer plus a helpful study tip.';
      userText = `Class: ${className} (${board})\nSubject: ${subject}\nHomework question: ${prompt}`;
    } else {
      // doubt
      systemInstruction += ' Solve the student doubt step by step with crystal-clear intermediate reasoning, double-check all arithmetic or scientific steps, and present the final answer clearly.';
      userText = `Class: ${className} (${board})\nSubject: ${subject}\nStudent doubt: ${prompt || 'Please solve the question shown in the attached image step by step.'}`;
    }

    let inputPayload: any = userText;
    if (tool === 'doubt' && imageData) {
      if (!ALLOWED_IMAGE_MIME.has(imageMime)) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported for Doubt Solver.' });
        return;
      }
      const cleanBase64 = imageData.includes(',') ? imageData.split(',')[1] : imageData;
      if (cleanBase64.length > 5_000_000) {
        res.status(400).json({ error: 'Image is too large. Please upload an image smaller than 3.5 MB.' });
        return;
      }
      inputPayload = [
        { type: 'image', mime_type: imageMime, data: cleanBase64 },
        { type: 'text', text: userText },
      ];
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputPayload,
      system_instruction: systemInstruction,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'AI service returned an empty response. Please try again.' });
      return;
    }

    res.json({
      tool,
      text,
    });
  } catch (err: any) {
    console.error('Gemini API error:', err?.message || err);
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    const message =
      status === 429
        ? 'AI usage quota reached. Please try again shortly.'
        : status === 403 || status === 401
        ? 'API key verification failed. Please check GEMINI_API_KEY in Settings > Secrets.'
        : 'Unable to complete the AI request right now. Please try again.';
    res.status(status).json({ error: message });
  }
});

// SEO dynamic routes
app.get('/robots.txt', (req: Request, res: Response) => {
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const now = new Date().toISOString().split('T')[0];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/#about</loc>
    <lastmod>${now}</lastmod>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${origin}/#courses</loc>
    <lastmod>${now}</lastmod>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/#achievements</loc>
    <lastmod>${now}</lastmod>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/#admission</loc>
    <lastmod>${now}</lastmod>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/#contact</loc>
    <lastmod>${now}</lastmod>
    <priority>0.8</priority>
  </url>
</urlset>`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(indexPath);
      });
    } else {
      console.error(
        `Static build folder not found at "${distPath}". Run "npm run build" before starting in production mode.`
      );
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res
          .status(503)
          .send('Static build folder (dist/) not found. Please run "npm run build" before starting the server.');
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Krishna Coaching Center server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
