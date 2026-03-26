# GradeMyWrite v2 — AI Features & Full Product Plan

> Competitor reference: hemingwayapp.com/hemingway-editor-plus
> Goal: Build a production-quality, sellable writing clarity tool with AI features.

---

## Architecture Decision

Moving from single-file to a **proper multi-file project**:

```
GradeMyWrite/
├── backend/                  Node.js + Express API server
│   ├── server.js             Entry point
│   ├── routes/
│   │   ├── ai.js             All AI endpoints (rewrite, grammar, etc.)
│   │   └── feedback.js       Feedback collection endpoint
│   ├── db/
│   │   └── feedback.db       SQLite database (auto-created)
│   └── package.json
│
├── frontend/                 React app (Vite build)
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx          Entry point
│   │   ├── App.jsx           Root component
│   │   ├── components/
│   │   │   ├── Editor.jsx    contenteditable editor + highlight engine
│   │   │   ├── Sidebar.jsx   Stats + issue counts + eye toggles
│   │   │   ├── Toolbar.jsx   Top toolbar
│   │   │   ├── Tooltip.jsx   Click-on-highlight popup
│   │   │   ├── RhythmChart.jsx  Sentence length bar chart
│   │   │   ├── AIPanel.jsx   AI rewrite / grammar / synonym panel
│   │   │   └── FeedbackTab.jsx  In-app feedback form
│   │   ├── analysis/
│   │   │   ├── index.js      Orchestrates all analyzers
│   │   │   ├── sentences.js  FK grade, sentence splitting
│   │   │   ├── adverbs.js
│   │   │   ├── passive.js
│   │   │   ├── qualifiers.js
│   │   │   ├── complex.js
│   │   │   ├── cliches.js
│   │   │   ├── repetition.js
│   │   │   └── consecutive.js
│   │   ├── constants/
│   │   │   ├── wordlists.js  ADVERB_EXCLUSIONS, QUALIFIERS, COMPLEX_WORDS, etc.
│   │   │   └── cliches.js
│   │   ├── utils/
│   │   │   ├── cursor.js     getCaretPosition / setCaretPosition
│   │   │   ├── highlight.js  buildHighlightedHTML
│   │   │   ├── stats.js      computeStats, computeFK, gradeLabel
│   │   │   └── export.js     handleExport
│   │   └── hooks/
│   │       ├── useAnalysis.js
│   │       ├── useLocalStorage.js
│   │       └── useAI.js      AI API calls + quota tracking
│   └── package.json
│
└── plan-v2-ai.md             This file
```

---

## Backend API Endpoints

### AI Endpoints (`/api/ai/*`)

| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/ai/rewrite` | `{ text, tone, instruction }` | `{ rewritten }` |
| POST | `/api/ai/grammar` | `{ text }` | `{ corrected, changes[] }` |
| POST | `/api/ai/synonyms` | `{ word, context }` | `{ synonyms[] }` |
| POST | `/api/ai/review` | `{ text }` | `{ feedback, score, suggestions[] }` |
| POST | `/api/ai/tone` | `{ text, tone }` | `{ rewritten }` |
| POST | `/api/ai/fix-sentence` | `{ sentence }` | `{ rewritten }` |

### Feedback Endpoint (`/api/feedback/*`)

| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/feedback` | `{ type, message, email?, rating? }` | `{ id }` |
| GET  | `/api/feedback` | — | `{ items[] }` (admin only) |

---

## AI Features — Detailed Spec

### 1. Sentence Rewrite (inline)
- Triggered from the Tooltip when clicking a red/yellow sentence highlight
- Button: "✨ Rewrite with AI"
- Sends the sentence + surrounding context to Claude
- Returns 1–3 alternatives shown as clickable chips
- Click to swap inline
- **Quota tracked**: counts against monthly AI sentence limit (stored in localStorage for now, backend in v3)

### 2. Grammar Fix
- Available as a toolbar button: "Fix Grammar"
- Sends full document text to Claude
- Returns corrected text with a diff shown
- User can Accept All / Review changes one by one
- **Unlimited** (no quota)

### 3. Document Review
- Toolbar button: "Review Doc"
- Full document sent to Claude with prompt for:
  - Overall clarity score (1–10)
  - Top 3 strengths
  - Top 3 improvement areas
  - Specific paragraph-level suggestions
- Results shown in a slide-in panel on the right
- **Unlimited**

### 4. Tone Adjuster
- Available from AI Panel or right-click on selected text
- Tone options: Confident, Formal, Friendly, Casual, Persuasive, Concise, Detailed, Academic
- Rewrites selected text (or full doc) in chosen tone
- **Counts as AI sentence rewrites**

### 5. Synonym Suggestions
- Double-click any word → shows AI-powered synonyms in tooltip
- Context-aware (sends surrounding sentence for context)
- Click synonym → replaces word inline
- **Unlimited**

### 6. Fix Wordy/Unclear Writing
- Toolbar button: "Clean Up"
- Identifies and fixes wordy phrases, redundancies, unclear constructions
- Shows before/after diff
- **Counts as AI sentence rewrites**

---

## AI Quota System

For v2 (no auth, no accounts), quota is tracked per browser:
- `localStorage` key: `gmw-ai-quota`
- Structure: `{ month: "2026-03", used: 47, limit: 5000 }`
- Resets automatically on new month
- UI shows quota meter: "47 / 5,000 AI rewrites used"
- When quota exhausted: show upgrade prompt (future monetization hook)

**Note:** In production, quota would be enforced server-side with accounts. This is the client-side approximation for v2.

---

## Feedback Tab

### UI
- Floating "Feedback" tab on the right edge of the screen (like a sidebar trigger)
- Click to open a slide-in panel
- Form fields:
  - Type: Bug / Feature Request / General
  - Rating: 1–5 stars
  - Message (required, textarea)
  - Email (optional)
  - Submit button

### Backend Storage
- SQLite via `better-sqlite3`
- Table: `feedback (id, type, rating, message, email, created_at, user_agent)`
- Admin endpoint: `GET /api/feedback?secret=YOUR_SECRET` to export all feedback as JSON

### No-backend fallback
- If backend is not running, feedback is stored in `localStorage` as `gmw-feedback[]`
- Show confirmation: "Feedback saved locally. Thank you!"

---

## Frontend Enhancements

### Pricing / Upgrade Hooks (Future)
- Quota meter visible in sidebar
- When quota hit: modal with plan comparison
- Plans: Individual 5K / Individual 10K / Team 10K (same as competitor)
- Stripe integration placeholder (v3)

### Import Files
- `.txt` drag-and-drop or file picker → load into editor
- `.md` files → strip markdown syntax, load plain text

### Keyboard Shortcuts
- `Ctrl+E` — toggle Edit/Write mode
- `Ctrl+Shift+G` — Fix Grammar
- `Ctrl+Shift+R` — Rewrite selected sentence
- `Ctrl+Shift+D` — Document Review

---

## Tech Stack (Updated)

| Layer | Choice |
|---|---|
| Frontend Framework | React 18 + Vite |
| Styling | Tailwind CSS v3 |
| Backend | Node.js + Express |
| AI | Claude API (claude-haiku-4-5 for speed/cost, claude-sonnet-4-6 for doc review) |
| Database | SQLite via better-sqlite3 (feedback storage) |
| Auth (v3) | Clerk or Auth0 (for quota enforcement) |
| Payments (v3) | Stripe |

---

## Build Order

```
Step 1  Restructure frontend into proper component files (Vite setup)
Step 2  Backend server with AI endpoints (Claude API)
Step 3  AI Panel component (inline rewrite, grammar fix, doc review)
Step 4  Synonym tooltip (double-click word)
Step 5  Feedback tab (frontend form + backend storage)
Step 6  Quota meter in sidebar
Step 7  File import (.txt, .md)
Step 8  Keyboard shortcuts
```

---

## Competitive Advantages Over Hemingway Plus

| Feature | Hemingway Plus | GradeMyWrite |
|---|---|---|
| Cliché detector | ❌ | ✅ |
| Word repetition heatmap | ❌ | ✅ |
| Sentence rhythm chart | ❌ | ✅ |
| Consecutive sentence-start warning | ❌ | ✅ |
| Speaking time | ❌ | ✅ |
| Open source / self-hostable | ❌ | ✅ (planned) |
| AI sentence rewrites | ✅ | ✅ |
| Grammar fixes | ✅ | ✅ |
| Document review | ✅ | ✅ |
| Synonym suggestions | ✅ | ✅ |
| Tone adjustment | ✅ (6 tones) | ✅ (8 tones) |

---

## Implementation Notes

- Claude API key stored in `.env` on backend (never exposed to frontend)
- All AI calls proxied through `/api/ai/*` — frontend never calls Anthropic directly
- Rate limiting on AI endpoints: 10 req/min per IP (express-rate-limit)
- CORS: frontend origin whitelisted
- All AI prompts designed to be minimal-token, fast responses
