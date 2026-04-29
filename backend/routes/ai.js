const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');

const router = express.Router();
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const FAST_MODEL  = 'claude-haiku-4-5-20251001';
const SMART_MODEL = 'claude-sonnet-4-6';

// ── Helpers ───────────────────────────────────────────────────────────────────

async function callClaude(model, system, userMsg, maxTokens = 512) {
  const msg = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: userMsg }],
  });
  return msg.content[0].text;
}

// Strips markdown code fences then parses JSON. Throws a tagged error on
// malformed responses so routes can return a clean 502 to the client.
function parseJSON(raw) {
  const stripped = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch (e) {
    const err = new Error('Malformed AI response');
    err.code = 'BAD_JSON';
    err.raw = stripped.slice(0, 500);
    throw err;
  }
}

// Wraps a route handler so BAD_JSON becomes a 502 (upstream malformed) and
// everything else becomes a 500 with the configured message. Keeps each
// endpoint's try/catch terse.
function aiHandler(label, fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) {
      console.error(`/${label} error:`, e.message);
      if (e.code === 'BAD_JSON') {
        return res.status(502).json({ error: 'AI response was malformed, try again' });
      }
      res.status(500).json({ error: `${label} failed` });
    }
  };
}

// ── POST /api/ai/rewrite ──────────────────────────────────────────────────────
router.post('/rewrite', async (req, res) => {
  const { sentence, context = '', tone = 'clear and concise', count = 1 } = req.body;
  if (!sentence || sentence.length > 2000) return res.status(400).json({ error: 'Invalid input' });

  try {
    const n = count === 1 ? 1 : 3;
    const system = n === 1
      ? `You are a writing editor. Rewrite the sentence to be clearer, shorter, and easier to read.
Tone: ${tone}. Keep the same meaning. Reduce the grade level. Split into two sentences if helpful.
Return ONLY a raw JSON array with exactly 1 string. No markdown, no explanation.
Example: ["The rewritten sentence."]`
      : `You are a writing editor. Rewrite the sentence to be clearer, shorter, and more direct.
Tone: ${tone}.
Return ONLY a raw JSON array of 2-3 rewritten alternatives. No markdown, no explanation.
Example: ["Version one.", "Version two.", "Version three."]`;

    const raw = await callClaude(FAST_MODEL, system,
      `Original: "${sentence}"\nContext: "${context}"\nProvide ${n} rewrite(s).`);
    const rewrites = parseJSON(raw);
    res.json({ rewrites });
  } catch (e) {
    console.error('/rewrite error:', e.message);
    res.status(500).json({ error: 'AI rewrite failed' });
  }
});

// ── POST /api/ai/grammar ──────────────────────────────────────────────────────
router.post('/grammar', async (req, res) => {
  const { text } = req.body;
  if (!text || text.length > 20000) return res.status(400).json({ error: 'Invalid input' });

  try {
    const system = `You are a grammar editor. Fix all grammar, spelling, punctuation, and syntax errors.
Return ONLY a raw JSON object (no markdown, no code fences) with exactly these keys:
- "corrected": the full corrected text as a string
- "changes": array of up to 20 objects, each with keys "original", "fixed", "reason"

Example format:
{"corrected":"Fixed text here.","changes":[{"original":"teh","fixed":"the","reason":"spelling"}]}`;

    const raw = await callClaude(SMART_MODEL, system,
      `Fix the grammar in this text:\n\n${text}`, 4096);
    const data = parseJSON(raw);
    res.json(data);
  } catch (e) {
    console.error('/grammar error:', e.message);
    res.status(500).json({ error: 'Grammar fix failed' });
  }
});

// ── POST /api/ai/synonyms ─────────────────────────────────────────────────────
router.post('/synonyms', async (req, res) => {
  const { word, context = '' } = req.body;
  if (!word || word.length > 100) return res.status(400).json({ error: 'Invalid input' });

  try {
    const system = `You are a thesaurus. Return 5–8 fitting synonyms for the given word in its context.
Return ONLY a raw JSON array of strings. No markdown, no explanation.
Example: ["term1","term2","term3"]`;
    const raw = await callClaude(FAST_MODEL, system,
      `Word: "${word}"\nContext: "${context}"`, 256);
    const synonyms = parseJSON(raw);
    res.json({ synonyms });
  } catch (e) {
    console.error('/synonyms error:', e.message);
    res.status(500).json({ error: 'Synonym lookup failed' });
  }
});

// ── POST /api/ai/review ───────────────────────────────────────────────────────
router.post('/review', async (req, res) => {
  const { text } = req.body;
  if (!text || text.length > 20000) return res.status(400).json({ error: 'Invalid input' });

  try {
    const system = `You are a professional writing coach. Review the text and return structured feedback.
Return ONLY a raw JSON object (no markdown, no code fences) with exactly these keys:
- "score": number 1-10
- "grade": letter "A","B","C","D", or "F"
- "summary": string (1-2 sentences)
- "strengths": array of 3 strings
- "improvements": array of 3 strings
- "suggestions": array of up to 5 objects with keys "issue" and "suggestion"
- "tone": string e.g. "formal"
- "reading_level": number`;

    const raw = await callClaude(SMART_MODEL, system,
      `Review this text:\n\n${text}`, 1200);
    const data = parseJSON(raw);
    res.json(data);
  } catch (e) {
    console.error('/review error:', e.message);
    res.status(500).json({ error: 'Document review failed' });
  }
});

// ── POST /api/ai/tone ─────────────────────────────────────────────────────────
router.post('/tone', async (req, res) => {
  const { text, tone } = req.body;
  const VALID_TONES = ['confident','formal','friendly','casual','persuasive','concise','detailed','academic'];
  if (!text || text.length > 5000) return res.status(400).json({ error: 'Invalid input' });
  if (!VALID_TONES.includes(tone)) return res.status(400).json({ error: 'Invalid tone' });

  try {
    const system = `You are a writing editor. Rewrite the text in a ${tone} tone, preserving all core meaning.
Return ONLY the rewritten text. No prefix, no explanation, no markdown.`;
    const rewritten = await callClaude(SMART_MODEL, system,
      `Rewrite in a ${tone} tone:\n\n${text}`, 2048);
    res.json({ rewritten: rewritten.trim() });
  } catch (e) {
    console.error('/tone error:', e.message);
    res.status(500).json({ error: 'Tone adjustment failed' });
  }
});

// ── POST /api/ai/cleanup ──────────────────────────────────────────────────────
router.post('/cleanup', async (req, res) => {
  const { text } = req.body;
  if (!text || text.length > 10000) return res.status(400).json({ error: 'Invalid input' });

  try {
    const system = `You are a writing editor specializing in conciseness.
Remove wordiness, redundancy, filler phrases, and unclear constructions. Make every word earn its place.
Return ONLY a raw JSON object (no markdown, no code fences) with exactly these keys:
- "cleaned": the full cleaned text as a string
- "removed_count": approximate integer number of words removed
- "examples": array of exactly 3 objects, each with keys "original" and "fixed"

Example format:
{"cleaned":"Cleaned text.","removed_count":12,"examples":[{"original":"in order to","fixed":"to"}]}`;

    const raw = await callClaude(SMART_MODEL, system,
      `Clean up this text:\n\n${text}`, 3000);
    const data = parseJSON(raw);
    res.json(data);
  } catch (e) {
    console.error('/cleanup error:', e.message);
    res.status(500).json({ error: 'Cleanup failed' });
  }
});

module.exports = router;
