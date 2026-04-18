import { ADVERB_EXCLUSIONS, QUALIFIERS, COMPLEX_WORDS, STOP_WORDS } from '../constants/wordlists.js';
import { CLICHES } from '../constants/cliches.js';

// ── Syllable counter (improved — matches Hemingway more closely) ──────────────

const SYLLABLE_EXCEPTIONS = {
  // Short words
  'the':1,'a':1,'an':1,'i':1,'are':1,'were':1,'hour':1,'our':1,'fire':2,'hire':2,'wire':2,'tire':2,
  // Common miscounts
  'every':3,'everyone':3,'everybody':4,'business':3,'beautiful':4,'probably':3,'different':3,
  'comfortable':4,'vegetable':4,'chocolate':3,'interesting':4,'family':3,'history':3,'memory':3,
  'poetry':3,'delivery':4,'category':4,'general':3,'several':3,'several':3,'usually':4,'diamond':3,
  'biological':5,'meteor':3,'meteorological':7,'create':2,'creation':3,'create':2,'area':3,'ideal':3,
  'idea':3,'idealism':5,'theory':3,'serious':3,'various':3,'curious':3,'previous':3,'obvious':3,
  'science':2,'conscience':2,'situation':4,'situation':4,'nation':2,'motion':2,'dimension':3,
  'especially':4,'particularly':5,'community':4,'society':4,'university':5,'ability':4,'authority':4,
  'reality':4,'opportunity':5,'responsibility':6,'information':4,'education':4,'conversation':4,
  'communication':5,'organization':5,'environment':4,'development':4,'management':3,'government':3,
  'experience':4,'experiences':4,'experienced':4,'experiencing':5,
};

export function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 2) return 1;
  if (SYLLABLE_EXCEPTIONS[word] !== undefined) return SYLLABLE_EXCEPTIONS[word];

  let count = 0;
  let prevVowel = false;
  for (let i = 0; i < word.length; i++) {
    const isVowel = /[aeiouy]/.test(word[i]);
    if (isVowel && !prevVowel) count++;
    prevVowel = isVowel;
  }

  // Silent 'e' at end — "make" → 1, "she" → 1; keep ee (vowel-e); keep -le (consonant+le pronounces e)
  if (word.endsWith('e') && !/[aeiouy]e$/.test(word) && !word.endsWith('le')) {
    count = Math.max(1, count - 1);
  }
  // Note: consonant + 'le' already counted correctly — the 'e' in 'le' forms a vowel group
  // Silent -ed after non-t/d consonant ("walked" = 1, not 2; but "wanted" = 2)
  if (word.endsWith('ed') && word.length > 3 && !/[td]ed$/.test(word)) {
    count = Math.max(1, count - 1);
  }
  // Silent -es after most consonants ("stopes" keeps; "boxes" keeps; default reduce)
  if (word.endsWith('es') && word.length > 3 && !/[sxz]es$|[cgh]es$/.test(word)) {
    count = Math.max(1, count - 1);
  }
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

  // Passive voice — match be-verb + optional adverb(s) + past participle.
  // Catches -ed participles and a large set of irregular participles.
  // Filters out common adjectival-ed words that follow "feel/look" etc. by
  // requiring the participle to be preceded directly by a be-verb.
  const IRREGULAR_PARTICIPLES = 'taken|given|seen|shown|written|chosen|spoken|stolen|broken|frozen|driven|beaten|eaten|fallen|forgotten|gotten|hidden|ridden|risen|woken|worn|torn|thrown|known|grown|flown|drawn|borne|born|sworn|blown|drunk|sung|sunk|swum|begun|rung|run|done|gone|come|become|built|bought|brought|caught|fought|thought|taught|sought|held|heard|kept|left|lost|made|met|paid|read|said|sent|set|sold|told|found|stood|stuck|won|put|cut|hit|hurt|let|shut|split|spread|cost|burst|bent|felt|crept|dealt|dreamt|meant|slept|swept|wept|leapt|knelt|forgiven|proven|shaken|awoken|overcome';
  const ADJECTIVAL_ED = new Set([
    // -ed words that function as adjectives, not passive constructions
    'interested','excited','bored','tired','worried','surprised','concerned',
    'pleased','satisfied','confused','amazed','frustrated','scared','frightened',
    'annoyed','relaxed','delighted','disappointed','embarrassed','exhausted',
    'stressed','involved','related','known','supposed','used','based',
  ]);
  const passiveRe = new RegExp(
    `\\b(am|is|are|was|were|be|been|being)\\s+((?:\\w+ly\\s+){0,2})(\\w+ed|${IRREGULAR_PARTICIPLES})\\b`,
    'gi'
  );
  while ((m = passiveRe.exec(text)) !== null) {
    const participle = m[3].toLowerCase();
    if (ADJECTIVAL_ED.has(participle)) continue;
    issues.passive.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
  }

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

  // Word repetition — token = letters with optional internal apostrophe/hyphen
  // so "well-being" and "don't" stay intact rather than splitting into pieces.
  const TOKEN_RE = /[a-zA-Z][a-zA-Z'\u2019\-]*[a-zA-Z]|[a-zA-Z]/g;
  const normalize = w => w.toLowerCase().replace(/\u2019/g, "'");
  const rawTokens = text.match(TOKEN_RE) || [];
  const words = rawTokens.map(normalize).filter(w => w.length >= 3);
  if (words.length >= 20) {
    const freq = {};
    words.forEach(w => { if (!STOP_WORDS.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const threshold = Math.max(3, (words.length / 100) * 3);
    const repeated = new Set(Object.keys(freq).filter(w => freq[w] >= threshold));
    if (repeated.size) {
      const re = new RegExp(TOKEN_RE.source, 'g');
      while ((m = re.exec(text)) !== null) {
        const w = normalize(m[0]);
        if (w.length >= 3 && repeated.has(w))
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
