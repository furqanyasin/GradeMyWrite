# Hemingway Editor Clone — Full Build Plan

> A free, personal writing clarity tool with no paywalls.  
> Built with React + Tailwind CSS. All analysis runs client-side. No backend.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Phase 1 — Core Editor & Analysis Engine](#phase-1--core-editor--analysis-engine)
4. [Phase 2 — Stats Panel & Sidebar](#phase-2--stats-panel--sidebar)
5. [Phase 3 — Interactivity & UX Polish](#phase-3--interactivity--ux-polish)
6. [Phase 4 — Unique Features (Competitor Gap)](#phase-4--unique-features-competitor-gap)
7. [Phase 5 — Export, Persistence & Dark Mode](#phase-5--export-persistence--dark-mode)
8. [Complete Feature Reference](#complete-feature-reference)
9. [Algorithm Reference](#algorithm-reference)
10. [What's Excluded](#whats-excluded)

---

## Project Overview

A self-hosted, fully free writing analysis tool inspired by Hemingway Editor. It highlights clarity issues in your writing — hard sentences, passive voice, adverbs, qualifiers, clichés, repetition — and gives you a readability grade in real time.

No accounts. No paywalls. No AI API costs. Everything runs in the browser.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | React (single `.jsx`) | No build step needed in Claude artifact |
| Styling | Tailwind CSS | Fast, utility-first |
| Editor | `contenteditable` div | Required for inline `<mark>` highlights |
| Analysis | Pure client-side JS | No API, no cost, instant feedback |
| Persistence | `localStorage` | Auto-save without accounts |
| Export | Blob API | Download `.txt`, `.md`, `.html` |

---

## Phase 1 — Core Editor & Analysis Engine

**Goal:** Text input + all 6 highlight types working in real time.

### 1.1 Editor Component

- `contenteditable` div as the writing area
- Debounced analysis at **300ms** after user stops typing
- Highlights applied via `<mark>` tags with color-coded CSS classes
- Preserve cursor position after re-render (use `innerHTML` diffing carefully)
- Placeholder text shown when editor is empty

### 1.2 Highlight Types

| Color | Issue | Detection Method |
|---|---|---|
| 🔴 Red | Very hard sentence | Per-sentence FK grade significantly above target |
| 🟡 Yellow | Hard sentence | Per-sentence FK grade moderately above target |
| 🔵 Blue | Adverb | Regex `/\b\w+ly\b/gi` + exclusion list |
| 🔵 Blue | Passive voice | Regex for `be/was/were + past participle` |
| 🔵 Blue | Qualifier | Hardcoded list of ~30 hedging phrases |
| 🟣 Purple | Complex word | Hardcoded map of ~100 complex → simple pairs |

### 1.3 Write / Edit Mode Toggle

- **Write mode:** Clean editor, no highlights, no sidebar distractions
- **Edit mode:** All highlights visible, sidebar active
- Toggle button in top toolbar

### 1.4 Readability Target Selector

Three modes that control the FK grade threshold for red/yellow sentence highlighting:

| Mode | Target Grade | Audience |
|---|---|---|
| Accessible | Grade 6 | Young readers, broad public |
| Default | Grade 9 | Average US adult (most popular) |
| Technical | Grade 12 | Academic / professional writing |

---

## Phase 2 — Stats Panel & Sidebar

**Goal:** Full stats sidebar matching Hemingway's layout.

### 2.1 Readability Grade

- Large grade number displayed prominently (e.g., "Grade 7")
- Label below: **Good** (≤9) / **OK** (10–12) / **Needs Work** (>12)
- Color-coded label: green / yellow / red

### 2.2 Document Stats (Collapsible)

Default: show only **Word Count**.  
Click "Show more stats" to expand:

| Stat | Formula |
|---|---|
| Letters | Count only `[a-zA-Z]` characters |
| Characters | Full string `.length` |
| Words | Split on whitespace |
| Sentences | Split on `.`, `!`, `?` |
| Paragraphs | Split on double newlines |
| Reading Time | `words ÷ 238` minutes (avg adult WPM) |
| Speaking Time | `words ÷ 130` minutes (avg speaking WPM) |

### 2.3 Issue Counts with Eye Toggles

Each category shows a count and an eye icon to show/hide that highlight type:

```
👁 Hard sentences        3
👁 Very hard sentences   1
👁 Adverbs               5
👁 Passive voice         2
👁 Qualifiers            1
👁 Complex words         4
```

Clicking the eye icon toggles the visibility of that highlight across the entire editor.

### 2.4 Weakeners Section

- Shows total "weakener" count (adverbs + passive + qualifiers combined)
- Collapsed by default with a **"View details"** link
- Expands to show individual counts for each weakener type

---

## Phase 3 — Interactivity & UX Polish

**Goal:** Clickable highlights, tooltips, inline fixes.

### 3.1 Click-on-Highlight Tooltips

Clicking any highlight opens a small tooltip/popup:

| Highlight | Tooltip Content |
|---|---|
| Red sentence | "Very hard to read. Consider splitting into shorter sentences." |
| Yellow sentence | "Hard to read. Try simplifying or splitting." |
| Adverb | "Adverb detected. Use a stronger verb instead." |
| Passive voice | Shows the passive phrase + "Rewrite in active voice." |
| Qualifier | Shows the qualifier + **"Remove"** button |
| Complex word | Shows simpler alternatives as clickable chips → click to swap |

### 3.2 Inline Word Swap (Purple)

- Click purple word → tooltip shows 1–3 simpler alternatives
- Click an alternative → it replaces the word inline immediately

### 3.3 Qualifier Removal

- Click blue qualifier → tooltip shows **"Remove"** button
- Click Remove → qualifier deleted from text inline

### 3.4 Toolbar Actions

| Button | Action |
|---|---|
| Write / Edit | Toggle analysis mode |
| Target | Dropdown: Accessible / Default / Technical |
| Export | Dropdown: .txt / .md / .html |
| Copy | Copy plain text to clipboard |
| Clear | Confirm dialog → wipe editor |

---

## Phase 4 — Unique Features (Competitor Gap)

**Goal:** Features that free competitors (Hemingway, SlickWrite, ProWritingAid free) don't offer cleanly in one place.

### 4.1 Cliché Detector 🆕

Highlights overused phrases in **orange**. None of the free tools do this elegantly.

Sample cliché list (~80 phrases):
```
at the end of the day, think outside the box, move the needle,
low-hanging fruit, circle back, touch base, deep dive, bandwidth,
in the pipeline, game changer, paradigm shift, hit the ground running,
back to basics, at this point in time, the fact of the matter,
when all is said and done, easier said than done...
```

- Click orange highlight → tooltip: "This is a cliché. Try expressing this more directly."

### 4.2 Word Repetition Heatmap 🆕

Detects words used too frequently relative to document length.

- Threshold: more than **3 occurrences per 100 words** (excluding stop words)
- Highlights repeated words with a **teal/cyan** background
- Intensity scales with frequency (more repeated = darker highlight)
- Shows total count in sidebar: "X overused words"
- Common stop words excluded: the, a, an, is, are, was, were, in, on, at, to, of, and, but, or...

### 4.3 Sentence Length Rhythm Chart 🆕

A mini visual bar chart rendered **below the editor** showing sentence lengths as bars.

- Each bar = one sentence
- Height = word count of that sentence
- Color: green (short/medium) → yellow → red (very long)
- Hover on a bar to highlight that sentence in the editor
- Goal: rolling waves = good rhythm; flat = boring; all spikes = choppy

This gives writers a visual feel for pacing that no other free tool provides inline.

### 4.4 Consecutive Sentence Start Warning 🆕

Flags when **2 or more consecutive sentences** start with the same word.

- Highlighted with a subtle **pink/rose** underline (not a fill, to avoid clashing with other highlights)
- Tooltip: "Two sentences start with '[Word]'. Vary your sentence openings."
- Simple regex comparison on first word of each sentence

### 4.5 Speaking Time 🆕

Alongside reading time, also shows **speaking time** (`words ÷ 130`).

- Useful for anyone preparing speeches, presentations, or podcasts
- Shown as: "3 min read · 4 min speak"

---

## Phase 5 — Export, Persistence & Dark Mode

**Goal:** Make the tool feel polished and durable for personal daily use.

### 5.1 Local Auto-Save

- Text saved to `localStorage` on every keystroke (debounced 1s)
- On load: restore last session automatically
- Small indicator: "Saved" / "Unsaved changes" in corner

### 5.2 Export

| Format | Implementation |
|---|---|
| `.txt` | Plain text via Blob API |
| `.md` | Plain text with minimal markdown |
| `.html` | Wrap in basic HTML boilerplate |

All exports trigger a browser download. No server needed.

### 5.3 Dark Mode

- Toggle button in toolbar (sun/moon icon)
- Preference saved to `localStorage`
- CSS variables for all colors — single toggle switches entire palette
- Highlight colors adjusted for dark background (slightly desaturated to avoid eye strain)

### 5.4 Responsive Layout

- **Desktop:** Editor left, sidebar right (standard split layout)
- **Mobile/tablet:** Sidebar collapses below the editor
- Toolbar wraps gracefully on small screens

---

## Complete Feature Reference

### Free Features (All Included)

| # | Feature | Phase |
|---|---|---|
| 1 | Real-time readability grade (Flesch-Kincaid) | 1 |
| 2 | Hard sentence highlighting (yellow) | 1 |
| 3 | Very hard sentence highlighting (red) | 1 |
| 4 | Adverb detection (blue) | 1 |
| 5 | Passive voice detection (blue) | 1 |
| 6 | Qualifier detection + removal (blue) | 1 |
| 7 | Complex word detection + inline swap (purple) | 1 |
| 8 | Write / Edit mode toggle | 1 |
| 9 | Readability target (Accessible / Default / Technical) | 1 |
| 10 | Word count | 2 |
| 11 | Full stats panel (letters, chars, sentences, paragraphs) | 2 |
| 12 | Reading time + Speaking time | 2 |
| 13 | Per-category issue counts | 2 |
| 14 | Eye toggles per highlight type | 2 |
| 15 | Weakeners "View details" expand/collapse | 2 |
| 16 | Click-on-highlight tooltips | 3 |
| 17 | Inline qualifier removal | 3 |
| 18 | Inline word swap for complex words | 3 |
| 19 | Copy to clipboard | 3 |
| 20 | Clear with confirmation | 3 |
| 21 | Cliché detector (orange) 🆕 | 4 |
| 22 | Word repetition heatmap (teal) 🆕 | 4 |
| 23 | Sentence length rhythm chart 🆕 | 4 |
| 24 | Consecutive sentence start warning 🆕 | 4 |
| 25 | Export (.txt / .md / .html) | 5 |
| 26 | Local auto-save (localStorage) | 5 |
| 27 | Dark mode | 5 |
| 28 | Responsive layout | 5 |

---

## Algorithm Reference

### Flesch-Kincaid Grade Level
```
Grade = 0.39 × (words / sentences) + 11.8 × (syllables / words) − 15.59
```

Syllable counting: count contiguous vowel groups (`[aeiouy]+`) per word, minimum 1.

### Per-Sentence Difficulty

Run FK on each sentence individually. Compare to target:

```
Very Hard: sentence_grade > target + 5
Hard:      sentence_grade > target
```

### Passive Voice Regex
```regex
/(am|is|are|was|were|be|been|being)\s+(\w+\s+)?\w+ed\b/gi
```

### Adverb Regex
```regex
/\b\w+ly\b/gi
```

Exclusion list: `only, early, family, likely, lovely, friendly, lonely, ugly, deadly, lively, silly, holy, belly, ally, bully, daily, rally, tally, valley`

### Qualifier List (sample)
```
maybe, perhaps, possibly, probably, I think, I believe, I feel,
sort of, kind of, a bit, somewhat, rather, quite, fairly, almost,
usually, mostly, in my opinion, it seems, it appears, apparently,
i suppose, i guess, more or less, to some extent, in a way
```

### Simpler Alternatives Map (sample)
```
utilize → use
commence → start
terminate → end
approximately → about
additional → more
assistance → help
attempt → try
demonstrate → show
facilitate → help
implement → use / do
numerous → many
obtain → get
prior to → before
regarding → about
sufficient → enough
```

### Word Repetition
```
1. Tokenize text into words (lowercase, strip punctuation)
2. Remove stop words
3. Count frequency per word
4. Flag words where: (count / total_words) × 100 > 3
5. Scale highlight opacity: opacity = min(count / 10, 1)
```

### Consecutive Sentence Starts
```
1. Split text into sentences
2. Extract first word of each sentence (lowercase)
3. Compare sentence[n].firstWord === sentence[n-1].firstWord
4. If match: flag both sentences
```

### Cliché Detection
```
1. Lowercase the full text
2. For each phrase in cliché list:
   - Use regex with word boundaries to find match positions
   - Map positions back to original text for highlighting
```

---

## What's Excluded

These features are **intentionally out of scope** — they require AI APIs, NLP libraries, or server infrastructure:

| Feature | Reason Excluded |
|---|---|
| Grammar / spelling checker | Needs NLP engine (not client-side feasible) |
| AI rewrite suggestions | Requires API + cost per request |
| File import (.docx / .md) | Needs parsing library (can add later with mammoth.js) |
| User accounts / cloud sync | Requires backend + auth |
| Plagiarism detection | Requires external API |

---

## Build Order Summary

```
Phase 1 → Analysis engine + highlights (core value)
Phase 2 → Stats sidebar (readability dashboard)
Phase 3 → Interactivity (tooltips, inline fixes)
Phase 4 → Unique features (clichés, repetition, rhythm chart)
Phase 5 → Polish (export, dark mode, auto-save)
```

Each phase is independently shippable. Phase 1 alone is a usable tool.
