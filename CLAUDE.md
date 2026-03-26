# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**GradeMyWrite** is a free, browser-based writing clarity tool inspired by Hemingway Editor. The full specification lives in `hemingway-clone-plan.md`.

- No build step, no backend, no accounts, no external API calls
- Single React `.jsx` file + Tailwind CSS
- 100% client-side analysis via pure JavaScript

## Tech Stack

- **Framework:** React (single `.jsx` file, usable directly in Claude artifacts or as a standalone page)
- **Styling:** Tailwind CSS
- **Editor:** HTML `contenteditable` div (required for inline `<mark>` highlights)
- **Persistence:** `localStorage` (auto-save)
- **Export:** Blob API (`.txt`, `.md`, `.html`)

## Architecture

The application is designed as a **single-file React component** with no build toolchain:

1. **Editor** — `contenteditable` div with debounced analysis (300ms). Highlights are applied as `<mark>` tags injected into `innerHTML`. Cursor position must be preserved after each re-render.
2. **Analysis Engine** — Pure JS functions that run entirely client-side. Each highlight type has its own detection function.
3. **Stats Sidebar** — Reads from analysis output; updates in real time alongside highlights.
4. **Persistence** — Reads/writes `localStorage` with a 1s debounce on saves.

## Highlight Types & Detection

| Highlight | Color | Detection |
|-----------|-------|-----------|
| Very hard sentence | Red | Per-sentence Flesch-Kincaid grade > target + 5 |
| Hard sentence | Yellow | Per-sentence FK grade > target |
| Adverb | Blue | `/\b\w+ly\b/gi` + exclusion list (~20 words: only, early, family, likely, lovely…) |
| Passive voice | Blue | `/(am\|is\|are\|was\|were\|be\|been\|being)\s+(\w+\s+)?\w+ed\b/gi` |
| Qualifier | Blue | Hardcoded list of ~30 hedging phrases |
| Complex word | Purple | Hardcoded map of ~100 complex→simple word pairs |
| Cliché | Orange | Regex against ~80-phrase list |
| Word repetition | Teal | Words appearing >3× per 100 words (excluding stop words) |
| Consecutive sentence starts | Pink | Repeated sentence-opening words |

## Key Algorithms

**Flesch-Kincaid Grade Level:**
```
Grade = 0.39 × (words/sentences) + 11.8 × (syllables/words) − 15.59
```
Syllables are counted by contiguous vowel groups.

**Readability targets** (controls red/yellow thresholds):
- Accessible → Grade 6
- Default → Grade 9
- Technical → Grade 12

## Unique Features (vs. free competitors)

- Sentence length rhythm chart (bar chart below editor)
- Cliché detector
- Word repetition heatmap
- Consecutive sentence-start warning

## What's Out of Scope

- Grammar/spelling checking (requires NLP)
- AI rewrite suggestions (requires API)
- File import (.docx, .md)
- User accounts / cloud sync
- Plagiarism detection
