import { ADVERB_EXCLUSIONS, QUALIFIERS, COMPLEX_WORDS, STOP_WORDS } from '../constants/wordlists.js';
import { CLICHES } from '../constants/cliches.js';

// ── Syllable counter (improved — matches Hemingway more closely) ──────────────

export function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;

  // Common exceptions
  const exceptions = {
    'the': 1, 'a': 1, 'i': 1, 'are': 1, 'were': 1, 'every': 3,
    'business': 3, 'beautiful': 4, 'probably': 3, 'different': 3,
    'comfortable': 4, 'vegetable': 4, 'chocolate': 3, 'interesting': 4,
  };
  if (exceptions[word] !== undefined) return exceptions[word];

  let count = 0;
  let prevVowel = false;

  for (let i = 0; i < word.length; i++) {
    const isVowel = /[aeiouy]/.test(word[i]);
    if (isVowel && !prevVowel) count++;
    prevVowel = isVowel;
  }

  // Silent 'e' at end (not after vowel, not 'le')
  if (word.endsWith('e') && !/[aeiouy]e$/.test(word) && !word.endsWith('le')) {
    count = Math.max(1, count - 1);
  }
  // Words ending in 'le' count the 'le' as a syllable if preceded by a consonant
  if (word.endsWith('le') && word.length > 2 && !/[aeiouy]le$/.test(word)) {
    count = Math.max(1, count); // already counted correctly
  }
  // 'es' / 'ed' endings often silent
  if (word.endsWith('es') || word.endsWith('ed')) {
    if (!/[ts]ed$/.test(word) && !/[sz]es$/.test(word)) {
      count = Math.max(1, count - 1);
    }
  }
  // 'ion' counts as 2 syllables (e.g. "nation" = na-tion)
  // already handled by vowel counting

  return Math.max(1, count);
}

export function computeFK(text) {
  // Strip leading/trailing whitespace and normalise line breaks
  text = text.trim().replace(/\r\n/g, '\n');
  if (!text) return 0;

  // Split sentences on . ! ? — skip very short fragments (abbreviations etc.)
  const rawSentences = text.split(/(?<=[.!?])\s+(?=[A-Z"'])|(?<=[.!?])$/gm)
    .map(s => s.trim())
    .filter(s => s.length > 0 && /[a-zA-Z]/.test(s));

  // Fallback splitter for environments without lookbehind support
  const sentences = rawSentences.length > 0
    ? rawSentences
    : text.split(/[.!?]+/).filter(s => s.trim().length > 2 && /[a-zA-Z]/.test(s));

  // Tokenise words — strip punctuation, keep hyphenated words
  const words = text.match(/\b[a-zA-Z'-]+\b/g) || [];
  const wordCount = words.filter(w => w.replace(/['-]/g,'').length > 0).length;

  if (!sentences.length || !wordCount) return 0;

  const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);

  const grade = 0.39 * (wordCount / sentences.length)
              + 11.8 * (syllableCount / wordCount)
              - 15.59;

  return Math.max(0, grade);
}

// ── Sentence splitter ─────────────────────────────────────────────────────────

export function splitSentences(text) {
  const results = [];
  const regex = /[^.!?]*[.!?]+|[^.!?]+$/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match[0].trim().length > 2)
      results.push({ text: match[0], start: match.index, end: match.index + match[0].length });
  }
  return results;
}

// ── Main analyzer ─────────────────────────────────────────────────────────────

export function analyzeText(text, targetGrade) {
  const issues = {
    veryHard:[], hard:[], adverb:[], passive:[], qualifier:[],
    complex:[], cliche:[], repetition:[], consec:[],
  };
  if (!text.trim()) return issues;

  const sentences = splitSentences(text);

  // Sentence difficulty
  sentences.forEach(({ text: s, start }) => {
    const g = computeFK(s);
    if (g > targetGrade + 5) issues.veryHard.push({ start, end: start + s.length });
    else if (g > targetGrade) issues.hard.push({ start, end: start + s.length });
  });

  let m;

  // Adverbs
  const adverbRe = /\b(\w+ly)\b/gi;
  while ((m = adverbRe.exec(text)) !== null)
    if (!ADVERB_EXCLUSIONS.has(m[1].toLowerCase()))
      issues.adverb.push({ start: m.index, end: m.index + m[0].length, word: m[1] });

  // Passive voice
  const passiveRe = /\b(am|is|are|was|were|be|been|being)\s+(\w+\s+)?\w+ed\b/gi;
  while ((m = passiveRe.exec(text)) !== null)
    issues.passive.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });

  // Qualifiers
  [...QUALIFIERS].sort((a, b) => b.length - a.length).forEach(q => {
    const re = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null)
      issues.qualifier.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
  });

  // Complex words
  Object.entries(COMPLEX_WORDS).sort((a, b) => b[0].length - a[0].length).forEach(([c, s]) => {
    const re = new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null)
      issues.complex.push({ start: m.index, end: m.index + m[0].length, word: m[0], suggestion: s });
  });

  // Clichés
  [...CLICHES].sort((a, b) => b.length - a.length).forEach(phrase => {
    const re = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null)
      issues.cliche.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
  });

  // Word repetition
  const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  if (words.length >= 20) {
    const freq = {};
    words.forEach(w => { if (!STOP_WORDS.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const threshold = Math.max(3, (words.length / 100) * 3);
    const repeated = new Set(Object.keys(freq).filter(w => freq[w] >= threshold));
    if (repeated.size) {
      const re = /\b[a-z]{3,}\b/gi;
      while ((m = re.exec(text)) !== null) {
        const w = m[0].toLowerCase();
        if (repeated.has(w))
          issues.repetition.push({ start: m.index, end: m.index + m[0].length, word: w, count: freq[w] });
      }
    }
  }

  // Consecutive sentence starts
  if (sentences.length >= 2) {
    const fw = sentences.map(s => s.text.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g,''));
    for (let i = 1; i < sentences.length; i++) {
      if (fw[i] && fw[i] === fw[i - 1]) {
        if (!issues.consec.find(c => c.start === sentences[i-1].start))
          issues.consec.push({ start: sentences[i-1].start, end: sentences[i-1].start + sentences[i-1].text.length, word: fw[i] });
        issues.consec.push({ start: sentences[i].start, end: sentences[i].start + sentences[i].text.length, word: fw[i] });
      }
    }
  }

  return issues;
}
