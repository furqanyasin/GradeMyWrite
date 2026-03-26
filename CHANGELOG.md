# Changelog

All notable changes to GradeMyWrite are documented here.

Format: [Semantic Versioning](https://semver.org) — `Added`, `Changed`, `Fixed`, `Removed`.

---

## [1.0.0] — 2026-03-27

### Initial Release

#### Added — Core Editor
- `contenteditable` rich-text editor with real-time highlighting
- Debounced analysis (300ms) with cursor position preservation
- Write / Edit mode toggle (`Ctrl+E`)
- Auto-save to `localStorage` with "Saved / Unsaved changes" indicator
- Placeholder text when editor is empty

#### Added — Highlight Types
- 🔴 **Very hard sentences** — Flesch-Kincaid grade > target + 5
- 🟡 **Hard sentences** — FK grade > target
- 🔵 **Adverbs** — regex + 30-word exclusion list
- 🔵 **Passive voice** — `be/was/were + past participle` regex
- 🔵 **Qualifiers** — 30 hedging phrases (maybe, sort of, I think…)
- 🟣 **Complex words** — map of 60+ complex→simple word pairs
- 🟠 **Clichés** — 80+ overused phrases (at the end of the day, deep dive…)
- 🩵 **Word repetition** — words used > 3× per 100 words, excludes stop words
- 🩷 **Consecutive sentence starts** — pink underline on repeated opening words

#### Added — Stats Sidebar
- Flesch-Kincaid readability grade (large display)
- Good / OK / Needs Work label with colour coding
- Target audience selector: Accessible (6) / Default (9) / Technical (12)
- Word count, reading time, speaking time
- Expandable full stats: letters, characters, sentences, paragraphs
- Per-category issue counts with eye toggle to show/hide each highlight type
- Weakeners section (adverbs + passive + qualifiers) with expand/collapse
- AI quota meter (used / limit with colour bar)

#### Added — Interactivity
- Click any highlight → tooltip with description and action buttons
- **Qualifier Remove** button — deletes qualifier inline
- **Complex word swap** — replaces word with simpler alternative inline
- Click hard/very-hard sentence → **Sentence Simplify Modal** (side-by-side)
- Double-click any word → AI synonym suggestions popup
- Sentence Length Rhythm Chart below editor (green/yellow/red bars)

#### Added — AI Features (requires backend + Anthropic API key)
- **Sentence Simplify Modal** — original vs AI suggestion side-by-side with grade scores, "Get another suggestion", "Use suggestion"
- **Fix Grammar** — full document grammar correction with diff view, accept all / keep original
- **Document Review** — score (1–10), letter grade, tone detection, strengths, improvements, paragraph-level suggestions
- **Clean Up Writing** — removes wordiness and redundancy, shows before/after examples
- **Tone Adjustment** — 8 tones: Confident, Formal, Friendly, Casual, Persuasive, Concise, Detailed, Academic
- **Synonym Suggestions** — context-aware, double-click any word
- AI quota system: rewrite/cleanup/tone counted (5,000/month default), grammar/review/synonyms unlimited
- Monthly quota reset (tracked in localStorage)

#### Added — Toolbar
- Write/Edit toggle
- AI dropdown menu (Fix Grammar, Review Document, Clean Up Writing, Adjust Tone)
- Export: .txt / .md / .html
- Import: .txt / .md files
- Copy to clipboard
- Clear with confirmation dialog
- Dark mode toggle (☀️ / 🌙)
- Save status indicator
- "⚠️ AI offline" badge when backend unavailable

#### Added — Feedback Tab
- Floating "Feedback" button on right edge
- Slide-in panel with: type (Bug / Feature / General), star rating, message, optional email
- Submits to backend SQLite → JSON database
- Falls back to localStorage if backend unavailable
- Admin export endpoint: `GET /api/feedback?secret=...`

#### Added — Backend (Node.js + Express)
- `/api/ai/rewrite` — sentence rewrite (1 or 3 alternatives)
- `/api/ai/grammar` — full document grammar fix with diff
- `/api/ai/synonyms` — context-aware synonym lookup
- `/api/ai/review` — full document review and scoring
- `/api/ai/tone` — tone rewriting (8 tones)
- `/api/ai/cleanup` — wordiness removal
- `/api/feedback` POST — store feedback (lowdb JSON)
- `/api/feedback` GET — admin export with secret key
- `/api/health` — health check
- Rate limiting: 15 AI req/min per IP, 5 feedback submissions per 10 min
- CORS configured for frontend origin
- `parseJSON()` helper strips markdown code fences from Claude responses

#### Added — Polish
- Dark mode with adjusted highlight colours for dark backgrounds
- Responsive layout (sidebar collapses on narrow screens)
- Keyboard shortcuts: `Ctrl+E`, `Ctrl+Shift+G`, `Ctrl+Shift+D`
- `start.bat` one-click Windows launcher
- `.env.example` template
- Standalone `index.html` (no-build fallback)
- Improved Flesch-Kincaid syllable counter (matches Hemingway more closely)

---

## Unreleased / Roadmap

- User accounts + server-side quota enforcement
- Stripe payment integration
- .docx file import (mammoth.js)
- Cloud sync
- Mobile sidebar drawer
- Browser extension
