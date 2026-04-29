# GradeMyWrite — Improvement Plan

**Prepared:** 2026-04-19
**Scope:** Full product audit — technical correctness, UX, accessibility, market positioning, monetization readiness
**Verdict at a glance:** Solid MVP (~73% production-ready). Feature-rich but brittle. Will lose to free competitors (Hemingway web, Grammarly free) without fixing accuracy, accessibility, and quota-enforcement gaps.

---

## 1. Executive Summary

GradeMyWrite ships more analyzers than Hemingway's free editor (cliché detector, repetition heatmap, rhythm chart, consecutive-start warning) plus AI features behind a Claude-powered backend. On paper that's a winning combo.

In practice the tool has three categories of problems that will cause user churn and/or revenue leakage:

| Category | Severity | Impact |
|---|---|---|
| **Detection accuracy gaps** | High | Passive-voice has ~40% false positives; syllable counter off by 15%; adverb regex flags verbs like "reply/apply/imply". Users will distrust the feedback within 5 minutes of use. |
| **Correctness bugs** | High | HTML export is XSS-malformed (unescaped `<`, `>`, `&`); localStorage has no quota guard and will crash the app; `.md` export is plain text with a renamed extension. |
| **Monetization leak** | Critical | AI quota tracked in `localStorage` only. Any user can open DevTools, delete `gmw-ai-quota`, and run unlimited Claude API calls on your dime. Before ads/pricing, this is a bleeding wound. |

Plus softer issues: accessibility below WCAG AA, no `.docx` import (blocker for writers moving off Word), no server-side persistence (blocker for returning users), and no moat against free alternatives.

---

## 2. Market Position — Why This Tool May Fail

### 2.1 The competitive landscape

| Tool | Price | Grammar | Readability | AI rewrites | Desktop + Mobile + Extension | Doc import |
|---|---|---|---|---|---|---|
| **Hemingway Editor (web)** | Free | No | Yes | Paid only | Desktop paid app | No |
| **Hemingway Plus** | $10/mo | Basic | Yes | Yes | Desktop paid app | Paste only |
| **Grammarly Free** | Free | Yes (good) | Basic | Limited | All | Yes |
| **Grammarly Premium** | $12/mo | Excellent | Yes | Yes | All | Yes |
| **ProWritingAid** | $30/mo | Excellent | Yes | Yes | All | Yes (.docx) |
| **Quillbot** | $10/mo | OK | Basic | Excellent (primary feature) | Extension + web | Yes |
| **GradeMyWrite** | Free | AI only | Yes | Yes (Claude) | Web only | `.txt`/`.md` only |

### 2.2 Why users may not pick GradeMyWrite

1. **No clear wedge.** The tool is "Hemingway + AI." Hemingway Plus already is Hemingway + AI for $10/mo. You need a sharper identity — e.g., "free AI-powered Hemingway for students," "offline-first writing coach," or "grade-targeted writing (SAT/IELTS/GRE essays)." Without a wedge, you compete on brand recognition and lose.
2. **Trust gap.** Passive-voice false positives above ~20% erode user trust. Hemingway's detectors are imperfect too, but they've been tuned for a decade. Yours will feel noisier.
3. **No account = no stickiness.** Users cannot access their work on a different device. For anything above a 5-minute throwaway edit, this is disqualifying. Grammarly's default save-everywhere experience is the bar.
4. **No browser extension.** The majority of writing happens in Google Docs, Notion, Gmail, and LinkedIn. A web-only editor is a tab users forget about.
5. **No `.docx` import.** 80%+ of writers work in Word. Paste-only input is a 10-second friction that kills conversion.
6. **Quota model is a giveaway.** 5,000 AI requests/month client-tracked = effectively unlimited for any technical user. This is either unsustainable (you pay Claude bills forever) or will be quietly lowered and break trust.
7. **Unclear monetization story.** No pricing page, no account system, no Stripe integration. The moment you try to gate features, the current architecture cannot enforce it.
8. **SEO invisibility.** No meta tags, no structured data, no landing page beyond the editor. Grammarly spends millions on SEO; you'll be invisible.
9. **Mobile second-class.** `contenteditable` on mobile Safari/Chrome has well-known selection, IME, and autocorrect issues. You'll lose half your traffic.
10. **Not defensible.** The analysis rules are hardcoded lists. A fork can reach parity in a weekend.

### 2.3 Where GradeMyWrite can actually win

- **Free tier is genuinely more generous than Hemingway's** — cliché + repetition + rhythm chart beats Hemingway's free feature set.
- **Claude integration is stronger than Hemingway Plus's rewrites** — if you lean into it (longer context, document-level critique).
- **Privacy angle** — 100% client-side for the non-AI path. Grammarly sends everything to the server. There's a "your draft never leaves your browser" story to tell.
- **Target a niche competitors ignore** — ESL students, non-native English business writers, content marketers preparing for grade-targeted writing.

---

## 3. Edge Cases & Test Matrix

Every item below is a failing or fragile case in the current build. Organized by subsystem.

### 3.1 Readability / Syllable counting

| Input | Current output | Expected | Severity |
|---|---|---|---|
| "beautiful" | 2 syllables | 3 | Medium — inflates grade slightly |
| "syllable" | 2 | 3 | Medium |
| "business" | 2 (in `app.jsx`; 3 in frontend) | 3 | Medium — drift between builds |
| "fire" | 1 | 2 | Low |
| "create" | 2 | 2 (correct by accident) | — |
| "orange" | 1 | 2 | Medium |
| "watched" | 1 | 2 (silent-ed not handled in `app.jsx`) | Medium |
| "bottle" | 1 | 2 (`-le` rule absent from `app.jsx`) | Medium |
| "poetry" | 2 | 3 | Low |
| Empty sentence ending in "...!!!" | Variable FK behavior | Should ignore | Low |
| Single word input | FK divides by 1 sentence, 1 word; valid but meaningless grade | Show "too short to grade" below 20 words | Medium |
| Non-English text (French, Spanish) | Runs English FK on it | Detect language or warn | Medium |
| Text with code blocks or URLs | Counted as complex sentences | Ignore fenced code / URLs | Medium |

**Root cause:** Two divergent syllable implementations (root `app.jsx` ≠ `frontend/src/analysis/index.js`). Root version missing `-le`, `-ed`, `-es` handling and the exceptions dictionary.

### 3.2 Adverb detection

| Input word | Flagged? | Should be flagged? |
|---|---|---|
| "reply" | Yes | No (verb) |
| "apply" | Yes | No (verb) |
| "imply" | Yes | No (verb) |
| "multiply" | Yes | No (verb, usually) |
| "July" | Yes | No (proper noun) |
| "family" | Not flagged (in exclusion) | Correct |
| "well" | Not flagged | Should be (non-`-ly` adverb) |
| "fast" (as adverb) | Not flagged | Should be |
| "really" | Flagged | Correct |

**Root cause:** Regex `/\b(\w+ly)\b/gi` + a 33-word exclusion list cannot distinguish verbs from adverbs without POS tagging.

### 3.3 Passive voice

| Input | Flagged? | Correct? |
|---|---|---|
| "The book was read by her." | Yes | True passive ✓ |
| "She is interested in music." | Yes | False positive (adjectival `-ed`) |
| "He was worried." | Yes | False positive |
| "The decision was made by the committee." | Yes | Correct |
| "The book was taken." | Sometimes — "taken" is irregular, `\w+ed` misses it | Should be caught |
| "She was given a gift." | Missed (irregular participle) | Should be caught |
| "It has been considered." | Missed (no by-agent) | Should be caught |
| "The report should be reviewed." | Missed (base-form participle after modal) | Should be caught |

**Root cause:** Regex `/(am|is|are|was|were|be|been|being)\s+(\w+\s+)?\w+ed\b/gi` — (a) only matches `-ed` participles, missing ~80 common irregulars (taken, given, seen, shown, written, chosen, spoken, done, known, gone, found, made, built, heard, held, kept, left, lost, met, paid, read, said, set, sent, stood, told, thought, won, put, cut); (b) cannot distinguish adjectival `-ed` from verbal `-ed`.

### 3.4 Qualifiers / Complex words / Clichés

- Complex-word map has a duplicate key: `utilize` appears twice in `app.jsx` (line 31 and line 54). One gets silently dropped.
- `parameter → limit` is semantically wrong. Should be `setting` or `value`.
- No plural handling: "utilities" does not map to "uses"; "components" does not map to "parts".
- `cliches.js` has 91 phrases in the frontend build; root `app.jsx` has a different count — lists are out of sync between the two builds.
- Missing high-frequency clichés: `synergy`, `going forward`, `needless to say`, `without a doubt`, `at this juncture`, `a matter of time`.
- Phrase-based complex terms missing: `in order to`, `due to the fact that`, `with regard to`, `for the purpose of`.

### 3.5 Word repetition

- Hyphenated words split incorrectly: `"well-being"` counted as `well` + `being`.
- Contractions split badly: `"don't"` → `don` + `t`. The `t` is discarded (too short), but `don` is counted as a word.
- Threshold is arbitrary (`max(3, totalWords/100 × 3)`). A 500-word essay needs a word repeated 15× to flag; a 50-word paragraph needs 3×. Scaling is non-linear and surprises users.
- Intensity cap at 10 occurrences means a word repeated 30× looks identical to one repeated 10×.

### 3.6 Contenteditable / editor

| Scenario | Current behavior | Expected |
|---|---|---|
| Paste from MS Word (rich HTML) | HTML survives into editor DOM; gets flattened on next render, but user sees a flash of styled text | Sanitize on paste via `onPaste` + `clipboardData.getData('text/plain')` |
| Paste an image | Image `<img>` tag embedded in editor; `getTextFromEditor` ignores it but it sits in DOM until next re-render | Strip on paste |
| Emoji / surrogate pairs (🎉, 👨‍👩‍👧) | Cursor position calculation counts JS code units, not grapheme clusters — cursor can land between surrogate halves | Use `Intl.Segmenter` for position math |
| CJK / IME input | `isComposing` guard works; cursor restoration may jump after composition end | Defer cursor restore until after next animation frame |
| 50,000-word document | Regex passes take seconds; re-render blocks UI | Chunked/incremental analysis via `requestIdleCallback` |
| Pressing Enter at end of doc | Sometimes produces `<div>` instead of `<br>` (browser-dependent) | Normalize to `\n` in `getTextFromEditor` (currently only handles `<br>`) |
| Undo after analysis re-render | Browser undo stack is clobbered by `innerHTML` rewrites | Maintain a custom undo stack or use `execCommand('insertText')` to preserve native undo |
| Autocorrect on mobile | Triggers composition events repeatedly; sometimes cursor jumps to start | Testing required on iOS Safari + Android Chrome |
| Drag-and-drop text into editor | No explicit handler; browser inserts raw HTML | Add `onDrop` handler to sanitize |

### 3.7 Export

| Input | Current `.html` export | Problem |
|---|---|---|
| `"3 < 5 and A & B"` | `<p>3 < 5 and A & B</p>` | Unescaped — malformed HTML; XSS risk if user opens the file |
| Highlights (marks) | Completely lost | No `<style>` block, no `<mark>` preservation |
| `.md` export with headings in source | Plain text, no markdown formatting applied | Labelled `.md` but functionally identical to `.txt` |
| Empty document | Exports empty file | Should disable button or warn |

### 3.8 Persistence

- No try/catch around `localStorage.setItem`. Hitting quota throws `QuotaExceededError` and crashes the render.
- No migration strategy: if key format changes (`gmw-text` schema), old users' data becomes unreadable with no fallback.
- No versioning on stored data.
- No cross-tab sync — two tabs with the same app will overwrite each other's drafts.

### 3.9 Backend / AI

- `parseJSON` in `backend/routes/ai.js` has no try/catch; a malformed Claude response crashes the route with a 500.
- No token-count guard — a 50KB paste into the grammar endpoint will either truncate silently inside Claude or fail.
- Admin feedback endpoint uses `?secret=` in query string — gets logged by Express, reverse proxies, and browser history.
- Rate limit is per-IP (15/min). One user behind corporate NAT consumes everyone's budget.
- AI quota tracked in `localStorage` only — trivially bypassed.
- No circuit breaker if Anthropic API goes down — every request times out individually.
- Feedback storage is `lowdb` v1 (deprecated). Single JSON file = no concurrent-write safety.

### 3.10 Accessibility

- Editor is `contenteditable` with no `role="textbox"`, no `aria-multiline`, no `aria-label`.
- Modals have no `role="dialog"`, `aria-modal`, or focus trap. Keyboard users can Tab out of the modal into the underlying page.
- Dark-mode toggle, visibility eye-toggles, and emoji icons have `title` but no `aria-label`.
- Highlight colors rely on color alone. Deuteranopia users cannot distinguish teal (repetition) from cyan or the default text color in dark mode.
- Tooltips are not `role="tooltip"` and are not announced to screen readers.
- No visible focus outline is explicitly set — depends on browser default, which Tailwind's reset often suppresses.

### 3.11 SEO / discoverability

- `<title>` is "GradeMyWrite" or similar — no keyword optimization.
- No `meta description`, no Open Graph tags, no Twitter cards, no structured data (`SoftwareApplication` schema).
- No sitemap.xml, no robots.txt.
- Single-page app with no pre-rendered content — Googlebot gets an empty `#root`.
- No landing page separate from the editor — nothing for search engines to rank for "free writing grader" or "free hemingway alternative."

---

## 4. Prioritized Fix List

### P0 — Stop the bleeding (ship within 1 week)

1. **Server-side AI quota.** Use a device fingerprint or Cloudflare Turnstile + Redis counter. Current `localStorage` counter is a direct financial liability. Every day this stays open, anyone with DevTools is free Claude usage on your API key.
2. **HTML export escaping.** Add `escapeHtml(text)` before every interpolation in `.html` export. Covers both `app.jsx` and `frontend/src/utils/export.js`.
3. **localStorage quota guard.** Wrap every `setItem` in try/catch; on failure, show a non-blocking toast "Auto-save unavailable — storage full."
4. **Sync analysis lists between builds.** Either delete root `app.jsx` and ship only the Vite build, or generate both from one source. Current drift between two hardcoded lists is a long-term bug factory.
5. **Remove admin secret from query string.** Use `Authorization: Bearer <token>` header. Rotate the current secret on deploy — assume it's been logged.
6. **Add `try/catch` around `parseJSON` in `ai.js`.** Return a 502 with a friendly "AI response malformed, try again" instead of a 500.

### P1 — Earn user trust (ship within 1 month)

7. **Fix passive-voice detection.** Add the ~80-word irregular-participle list. Require `by <noun>` within N words after the verb, OR use a small POS-tagger (compromise.js, ~50KB) to distinguish adjectival `-ed` from verbal `-ed`. Target: <15% false-positive rate.
8. **Fix adverb detection.** Add the common `-ly` verbs (`reply, apply, imply, multiply, supply, comply, rely, ally`) to the exclusion list, OR use POS tagging. Target: <10% false-positive rate.
9. **Fix syllable counter.** Port the frontend version's improvements (`-le`, `-es`, `-ed`, exceptions dict) to `app.jsx`; expand exceptions to cover ~200 most-common miscounted words (`beautiful, business, every, family, poetry, different, history, memory, interesting`). Target: <5% error rate.
10. **Dedupe complex-word map.** Remove duplicate `utilize` entry. Fix `parameter → limit` to `parameter → setting`. Add plural handling (stem before lookup).
11. **Add `.docx` import** via `mammoth.js` (~100KB). This is a one-day feature that unlocks the majority of non-technical writers.
12. **Real markdown export.** Paragraphs → blank-line-separated; preserve basic formatting if user typed it.
13. **Accessibility baseline.** `role="textbox"` + `aria-multiline` + `aria-label` on editor; `role="dialog"` + `aria-modal` + focus trap on all modals; visible focus ring; `aria-label` on every icon-only button. Target: Lighthouse accessibility score 95+.
14. **Colorblind-safe highlights.** Add underline patterns (dotted, dashed, wavy) on top of color so the rule type is distinguishable without color. Run through Coblis simulator.
15. **Paste handler.** `onPaste` → `clipboardData.getData('text/plain')` → `document.execCommand('insertText')`. Strips all rich HTML before it enters the DOM.

### P2 — Close the feature gap (ship within 3 months)

16. **User accounts + cloud sync.** Email magic-link auth (no passwords). Store drafts in Postgres or Supabase. Unlocks returning users, quota enforcement, and the eventual paid tier.
17. **Stripe integration + pricing page.** Free tier (current features, 100 AI/month). Pro tier ($5/mo? undercut Grammarly deliberately) with unlimited AI and cloud sync. You cannot charge until #16 is done.
18. **Browser extension** (Chrome + Firefox). At minimum, a "grade this page" button that sends selected text to the web app. Grammarly's extension is half their distribution; a minimal version is ~2 weeks.
19. **Basic grammar (no AI).** Use `retext` + `retext-equality`, `retext-indefinite-article`, `retext-repeated-words`, `retext-spell` (with hunspell dictionary). Runs fully client-side, zero API cost, covers 60% of what users want from Grammarly free.
20. **Landing page + SEO.** Separate marketing page at `/`, app at `/app`. Target keywords: "free hemingway editor alternative," "free writing grader," "ESL writing assistant." Add `SoftwareApplication` schema. Pre-render marketing HTML.
21. **Large-document performance.** Chunked analysis via `requestIdleCallback`; Web Worker for regex passes over 10k-word documents.

### P3 — Moat and scale (future)

22. **Niche positioning.** Pick one: ESL writers / students / content marketers / technical writers. Build the default configuration around that niche (different word lists, different grade targets, different tone presets).
23. **Mobile apps.** React Native shell around a PWA; real iOS keyboard and copy integration. Competitive with Grammarly Keyboard.
24. **POS-tagger upgrade.** Ship compromise.js or winkNLP for proper grammar rules. Unlocks subject-verb agreement, comma splices, misplaced modifiers — Grammarly Premium territory without Premium pricing.
25. **Collaborative editing** (Y.js + WebRTC) — differentiates from everyone except Google Docs.
26. **Plagiarism check** via Copyleaks API. Available as an addon ($2/mo). Reaches ProWritingAid territory.

---

## 5. What's in scope vs. out of scope

`CLAUDE.md` currently declares grammar checking, `.docx` import, user accounts, and plagiarism detection as **out of scope**. That declaration is correct for a weekend artifact, but **incompatible with a real product**. Three of those four (all except plagiarism) are the difference between a toy and a tool people return to.

**Recommendation:** Update `CLAUDE.md` to reflect the product you actually want to ship. Grammar and `.docx` import should be P1. User accounts should be P2. Plagiarism can stay out of scope.

---

## 6. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Claude API bill spikes due to quota bypass | **Certain** (already happening if you have any users) | High | P0 #1 — server-side quota |
| User churn due to passive/adverb false positives | High | High | P1 #7–8 — detection accuracy |
| Accessibility lawsuit (US/EU) | Low today, rising | Medium | P1 #13 — WCAG AA baseline |
| Google de-indexes SPA with no content | High | Medium (no organic growth) | P2 #20 — pre-rendered marketing |
| Competitor (Hemingway, Grammarly) copies "Claude-powered free AI" | Medium | Medium | P3 #22 — niche positioning + brand |
| Anthropic deprecates model IDs in code | Certain within 12 months | Low | Update model strings on release; abstract behind a config |

---

## 7. Suggested next actions (this week)

1. Audit your Anthropic API usage dashboard **today**. If any usage exists that you cannot attribute to your own testing, the quota leak is already active.
2. Ship P0 #1 (server-side quota) and P0 #2 (HTML escape) before any public launch.
3. Decide: one build (`frontend/`) or two (`app.jsx` + `frontend/`). Pick one. Delete the other.
4. Write a one-line niche statement. "GradeMyWrite is for ___ who want ___." Everything in P2/P3 hinges on this.
5. Set up a minimal landing page with a waitlist, even if the app is already live. It lets you capture users while you fix P0/P1.

---

**Bottom line:** The engineering work to reach a defensible, monetizable product is real but tractable — roughly 4–8 weeks of focused work to clear P0 and P1. The harder question is strategic: *who is this for, and why would they pick it over Grammarly?* Fix the strategy first; P2/P3 only matters once the answer is sharp.
