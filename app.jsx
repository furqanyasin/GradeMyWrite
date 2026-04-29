// GradeMyWrite — Full single-file React app
// All analysis runs client-side. No backend. No build step.

const { useState, useEffect, useRef, useCallback } = React;

// ─── Safe storage (handles QuotaExceededError) ───────────────────────────────
let __quotaWarned = false;
function safeSetItem(key, value) {
  try { safeSetItem(key, value); return true; }
  catch (e) {
    if (!__quotaWarned && e && (e.name === 'QuotaExceededError' || e.code === 22)) {
      __quotaWarned = true;
      try {
        const b = document.createElement('div');
        b.textContent = 'Auto-save unavailable — storage full. Export to keep your work.';
        b.style.cssText = 'position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);z-index:9999;background:#dc2626;color:#fff;padding:.6rem 1rem;border-radius:6px;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,.2);';
        document.body.appendChild(b);
        setTimeout(() => b.remove(), 8000);
      } catch {}
    }
    return false;
  }
}

// ─── Constants ───────────────────────────────────────────────────────────────

const READABILITY_TARGETS = {
  accessible: { label: 'Accessible', grade: 6 },
  default:    { label: 'Default',    grade: 9 },
  technical:  { label: 'Technical',  grade: 12 },
};

const ADVERB_EXCLUSIONS = new Set([
  'only','early','likely','lovely','friendly','lonely','ugly','deadly','lively','silly','holy',
  'daily','weekly','monthly','yearly','costly','worldly','orderly','elderly','timely','manly',
  'womanly','motherly','fatherly','brotherly','sisterly','cowardly','heavenly','ghastly','ghostly',
  'godly','homely','kindly','leisurely','neighborly','portly','saintly','scholarly','stately',
  'unruly','wobbly','bubbly','crumbly',
  'family','belly','ally','bully','rally','tally','valley','jelly','folly','holly','lily',
  'sally','dolly','jolly','polly','molly','kelly','kitty','willy','billy',
  'reply','apply','supply','comply','imply','multiply','simplify','amplify','rely',
  'certify','classify','clarify','dignify','horrify','identify','intensify','justify',
  'modify','notify','occupy','pacify','purify','qualify','quantify','rectify','satisfy',
  'signify','specify','terrify','testify','unify','verify','glorify','magnify','nullify',
  'really','very','already','finally','nearly','clearly','simply','hardly','barely','mostly',
  'lately','fly','dry','sky','july','ply','shy','spy','try','why',
]);

const QUALIFIERS = [
  'maybe','perhaps','possibly','probably','i think','i believe','i feel',
  'sort of','kind of','a bit','somewhat','rather','quite','fairly','almost',
  'usually','mostly','in my opinion','it seems','it appears','apparently',
  'i suppose','i guess','more or less','to some extent','in a way',
  'for the most part','in some ways','relatively','essentially','generally',
  'basically','largely','roughly','approximately','around','nearly',
];

const COMPLEX_WORDS = {
  'utilize':'use','utilise':'use','commence':'start','terminate':'end',
  'approximately':'about','additional':'more','assistance':'help',
  'attempt':'try','demonstrate':'show','facilitate':'help',
  'implement':'carry out','numerous':'many','obtain':'get','prior to':'before',
  'regarding':'about','sufficient':'enough','purchase':'buy','inquire':'ask',
  'require':'need','request':'ask','indicate':'show','provide':'give',
  'ensure':'make sure','inform':'tell','consider':'think about',
  'encounter':'meet','possess':'have','maintain':'keep','represent':'show',
  'constitute':'make up','subsequently':'then','previously':'before',
  'frequently':'often','occasionally':'sometimes','immediately':'now',
  'residence':'home','location':'place','employment':'work','individual':'person',
  'component':'part','initiate':'start','accomplish':'complete','determine':'find',
  'formulate':'create','generate':'produce','identify':'find','modify':'change',
  'monitor':'watch','notify':'tell','optimize':'improve','prioritize':'rank',
  'validate':'check','verify':'check','accumulate':'gather','administer':'manage',
  'allocate':'assign','anticipate':'expect','collaborate':'work together',
  'comprehend':'understand','contribute':'add','coordinate':'manage',
  'deprecate':'phase out','eliminate':'remove','enhance':'improve',
  'establish':'set up','evaluate':'assess','exceed':'go beyond',
  'expedite':'speed up','finalize':'finish','incorporate':'include',
  'leverage':'use','mitigate':'reduce','necessitate':'need','optimal':'best',
  'parameter':'setting','parameters':'settings','proceed':'go','prohibit':'ban',
  'rationale':'reason','reimburse':'pay back','reside':'live','resolve':'fix',
  'retain':'keep','subsequent':'next','transmit':'send',
  'endeavor':'try','endeavour':'try','methodology':'method',
  'methodologies':'methods','procedure':'process','procedures':'processes',
  'in order to':'to','due to the fact that':'because',
  'with regard to':'about','in regard to':'about',
  'for the purpose of':'to','at this point in time':'now',
  'a large number of':'many','a majority of':'most',
  'in the event that':'if','in spite of the fact that':'although',
};

const CLICHES = [
  'at the end of the day','think outside the box','move the needle',
  'low-hanging fruit','circle back','touch base','deep dive','bandwidth',
  'in the pipeline','game changer','paradigm shift','hit the ground running',
  'back to basics','at this point in time','the fact of the matter',
  'when all is said and done','easier said than done','par for the course',
  'bite the bullet','break new ground','burn the midnight oil','cut to the chase',
  'get the ball rolling','in the ballpark','missed the boat','on the same page',
  'reinvent the wheel','step up to the plate','the bottom line','throw under the bus',
  'up in the air','add insult to injury','at a loss for words','back against the wall',
  'beat around the bush','bend over backwards','between a rock and a hard place',
  'blessing in disguise','bring to the table','cost an arm and a leg',
  'cross that bridge when we come to it','elephant in the room','few and far between',
  'go back to the drawing board','hit the nail on the head','in the same boat',
  'jump on the bandwagon','keep your eye on the ball','last but not least',
  'leave no stone unturned','level playing field','make ends meet',
  'needle in a haystack','no pain no gain','once in a blue moon',
  'perfect storm','pulling your leg','raising the bar','right off the bat',
  'Rome wasn\'t built in a day','silver bullet','slippery slope','state of the art',
  'the ball is in your court','the best of both worlds','think on your feet',
  'throwing caution to the wind','too little too late','under the weather',
  'up for grabs','win-win situation','worth its weight in gold',
  'at the drop of a hat','barking up the wrong tree','burn bridges',
  'can\'t see the forest for the trees','caught red-handed','change of heart',
  'crystal clear','easier said than done','every cloud has a silver lining',
  'face the music','for all intents and purposes','get out of hand',
  'give the benefit of the doubt','go the extra mile','in a nutshell',
  'in the nick of time','it is what it is','let the cat out of the bag',
  'light at the end of the tunnel','moving forward','on the fence',
  'pushing the envelope','the writing is on the wall','time will tell',
  'under the radar','up to speed','when pigs fly','without further ado',
  'synergy','going forward','needless to say','without a doubt',
  'at this juncture','a matter of time','take it to the next level',
  'push the envelope','boil the ocean','open the kimono','drink the kool-aid',
  'value add','piece of cake','easy as pie','avoid like the plague',
];

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','in','on','at','to','of','and',
  'but','or','for','nor','so','yet','both','either','not','only','own',
  'same','than','too','very','can','will','just','as','with','from',
  'by','about','into','through','during','before','after','above','below',
  'between','each','few','more','most','other','some','such','this','that',
  'these','those','then','there','here','when','where','who','which','how',
  'all','any','both','each','every','no','none','one','two','three',
  'i','me','my','we','our','you','your','he','his','she','her','they','their',
  'it','its','be','been','being','have','has','had','do','does','did',
  'would','could','should','may','might','must','shall','what','if','up',
  'out','over','under','again','further','also','back','get','go','make',
  'like','know','think','see','come','want','use','find','give','tell',
  'work','call','try','ask','need','feel','keep','let','put','seem',
  'leave','show','hear','play','run','move','live','believe','hold',
  'bring','happen','write','provide','sit','stand','lose','pay','meet',
  'include','continue','set','learn','change','lead','understand','watch',
  'follow','stop','create','speak','read','spend','grow','open','walk',
  'win','offer','remember','love','consider','appear','buy','wait','serve',
  'die','send','build','stay','fall','cut','reach','kill','remain','raise',
]);

// ─── Analysis Engine ──────────────────────────────────────────────────────────

const SYLLABLE_EXCEPTIONS = {
  'the':1,'a':1,'an':1,'i':1,'are':1,'were':1,'hour':1,'our':1,'fire':2,'hire':2,'wire':2,'tire':2,
  'every':3,'everyone':3,'everybody':4,'business':3,'beautiful':4,'probably':3,'different':3,
  'comfortable':4,'vegetable':4,'chocolate':3,'interesting':4,'family':3,'history':3,'memory':3,
  'poetry':3,'delivery':4,'category':4,'general':3,'several':3,'usually':4,'diamond':3,
  'create':2,'creation':3,'area':3,'ideal':3,'idea':3,'serious':3,'various':3,'curious':3,
  'previous':3,'obvious':3,'science':2,'situation':4,'nation':2,'motion':2,'dimension':3,
  'especially':4,'particularly':5,'community':4,'society':4,'university':5,'ability':4,
  'authority':4,'reality':4,'opportunity':5,'responsibility':6,'information':4,'education':4,
  'conversation':4,'communication':5,'organization':5,'environment':4,'development':4,
  'management':3,'government':3,'experience':4,'experiences':4,'experienced':4,'experiencing':5,
};

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 2) return 1;
  if (SYLLABLE_EXCEPTIONS[word] !== undefined) return SYLLABLE_EXCEPTIONS[word];

  let count = 0, prevVowel = false;
  for (let i = 0; i < word.length; i++) {
    const isVowel = /[aeiouy]/.test(word[i]);
    if (isVowel && !prevVowel) count++;
    prevVowel = isVowel;
  }
  if (word.endsWith('e') && !/[aeiouy]e$/.test(word) && !word.endsWith('le')) count = Math.max(1, count - 1);
  if (word.endsWith('ed') && word.length > 3 && !/[td]ed$/.test(word)) count = Math.max(1, count - 1);
  if (word.endsWith('es') && word.length > 3 && !/[sxz]es$|[cgh]es$/.test(word)) count = Math.max(1, count - 1);
  return Math.max(1, count);
}

function computeFK(text) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  if (!sentences.length || !words.length) return 0;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59;
}

function splitSentences(text) {
  // Returns array of {text, start, end} objects
  const results = [];
  const regex = /[^.!?]*[.!?]+|[^.!?]+$/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const s = match[0];
    if (s.trim().length > 2) {
      results.push({ text: s, start: match.index, end: match.index + s.length });
    }
  }
  return results;
}

function analyzeText(text, targetGrade) {
  const issues = {
    veryHard: [],   // {start, end}
    hard: [],
    adverb: [],
    passive: [],
    qualifier: [],
    complex: [],
    cliche: [],
    repetition: [],
    consec: [],
  };

  if (!text.trim()) return issues;

  const sentences = splitSentences(text);

  // Hard / Very Hard sentences
  sentences.forEach(({ text: s, start }) => {
    const grade = computeFK(s);
    if (grade > targetGrade + 5) {
      issues.veryHard.push({ start, end: start + s.length });
    } else if (grade > targetGrade) {
      issues.hard.push({ start, end: start + s.length });
    }
  });

  // Adverbs
  const adverbRe = /\b(\w+ly)\b/gi;
  let m;
  while ((m = adverbRe.exec(text)) !== null) {
    const word = m[1].toLowerCase();
    if (!ADVERB_EXCLUSIONS.has(word)) {
      issues.adverb.push({ start: m.index, end: m.index + m[0].length, word: m[1] });
    }
  }

  // Passive voice — irregular participles + adjectival-ed filter
  const IRREGULAR_PARTICIPLES = 'taken|given|seen|shown|written|chosen|spoken|stolen|broken|frozen|driven|beaten|eaten|fallen|forgotten|gotten|hidden|ridden|risen|woken|worn|torn|thrown|known|grown|flown|drawn|borne|born|sworn|blown|drunk|sung|sunk|swum|begun|rung|run|done|gone|come|become|built|bought|brought|caught|fought|thought|taught|sought|held|heard|kept|left|lost|made|met|paid|read|said|sent|set|sold|told|found|stood|stuck|won|put|cut|hit|hurt|let|shut|split|spread|cost|burst|bent|felt|crept|dealt|dreamt|meant|slept|swept|wept|leapt|knelt|forgiven|proven|shaken|awoken|overcome';
  const ADJECTIVAL_ED = new Set(['interested','excited','bored','tired','worried','surprised','concerned','pleased','satisfied','confused','amazed','frustrated','scared','frightened','annoyed','relaxed','delighted','disappointed','embarrassed','exhausted','stressed','involved','related','known','supposed','used','based']);
  const passiveRe = new RegExp(`\\b(am|is|are|was|were|be|been|being)\\s+((?:\\w+ly\\s+){0,2})(\\w+ed|${IRREGULAR_PARTICIPLES})\\b`, 'gi');
  while ((m = passiveRe.exec(text)) !== null) {
    const participle = m[3].toLowerCase();
    if (ADJECTIVAL_ED.has(participle)) continue;
    issues.passive.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
  }

  // Qualifiers (sorted longest first to avoid partial matches)
  const sortedQ = [...QUALIFIERS].sort((a, b) => b.length - a.length);
  sortedQ.forEach(q => {
    const re = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null) {
      issues.qualifier.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
    }
  });

  // Complex words
  const sortedCW = Object.entries(COMPLEX_WORDS).sort((a, b) => b[0].length - a[0].length);
  sortedCW.forEach(([complex, simple]) => {
    const re = new RegExp(`\\b${complex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null) {
      issues.complex.push({ start: m.index, end: m.index + m[0].length, word: m[0], suggestion: simple });
    }
  });

  // Clichés
  const sortedClichés = [...CLICHES].sort((a, b) => b.length - a.length);
  sortedClichés.forEach(phrase => {
    const re = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    while ((m = re.exec(text)) !== null) {
      issues.cliche.push({ start: m.index, end: m.index + m[0].length, phrase: m[0] });
    }
  });

  // Word repetition — token = letters with optional internal apostrophe/hyphen
  // so "well-being" and "don't" stay intact rather than splitting into pieces.
  const TOKEN_RE_SRC = "[a-zA-Z][a-zA-Z'\u2019\\-]*[a-zA-Z]|[a-zA-Z]";
  const normalize = w => w.toLowerCase().replace(/\u2019/g, "'");
  const rawTokens = text.match(new RegExp(TOKEN_RE_SRC, 'g')) || [];
  const words = rawTokens.map(normalize).filter(w => w.length >= 3);
  const totalWords = words.length;
  if (totalWords >= 20) {
    const freq = {};
    words.forEach(w => {
      if (!STOP_WORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    const threshold = Math.max(3, (totalWords / 100) * 3);
    const repeated = new Set(Object.keys(freq).filter(w => freq[w] >= threshold));
    if (repeated.size > 0) {
      const wordRe = new RegExp(TOKEN_RE_SRC, 'g');
      while ((m = wordRe.exec(text)) !== null) {
        const w = normalize(m[0]);
        if (w.length >= 3 && repeated.has(w)) {
          const intensity = Math.min(freq[w] / 10, 1);
          issues.repetition.push({ start: m.index, end: m.index + m[0].length, word: w, count: freq[w], intensity });
        }
      }
    }
  }

  // Consecutive sentence starts
  if (sentences.length >= 2) {
    const firstWords = sentences.map(s => {
      const fw = s.text.trim().split(/\s+/)[0] || '';
      return fw.toLowerCase().replace(/[^a-z]/g, '');
    });
    for (let i = 1; i < sentences.length; i++) {
      if (firstWords[i] && firstWords[i] === firstWords[i - 1]) {
        const prev = sentences[i - 1];
        const curr = sentences[i];
        // Only flag if not already flagged
        if (!issues.consec.find(c => c.start === prev.start)) {
          issues.consec.push({ start: prev.start, end: prev.start + prev.text.length, word: firstWords[i] });
        }
        issues.consec.push({ start: curr.start, end: curr.start + curr.text.length, word: firstWords[i] });
      }
    }
  }

  return issues;
}

// ─── Highlight Builder ────────────────────────────────────────────────────────

function buildHighlightedHTML(text, issues, visibility) {
  if (!text) return '';

  // Collect all ranges with their types
  const ranges = [];

  const add = (type, arr) => {
    if (!visibility[type]) return;
    arr.forEach(issue => ranges.push({ ...issue, type }));
  };

  // Order matters: sentences go first (background), inline items on top
  add('veryHard', issues.veryHard);
  add('hard', issues.hard);
  add('cliche', issues.cliche);
  add('repetition', issues.repetition);
  add('consec', issues.consec);
  add('adverb', issues.adverb);
  add('passive', issues.passive);
  add('qualifier', issues.qualifier);
  add('complex', issues.complex);

  // Sort by start position
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  // Build non-overlapping list (simple greedy: skip overlapping)
  const selected = [];
  let lastEnd = -1;
  for (const r of ranges) {
    if (r.start >= lastEnd) {
      selected.push(r);
      lastEnd = r.end;
    }
  }

  // Escape HTML helper
  const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  const CLASS_MAP = {
    veryHard: 'hl-very-hard',
    hard: 'hl-hard',
    adverb: 'hl-adverb',
    passive: 'hl-passive',
    qualifier: 'hl-qualifier',
    complex: 'hl-complex',
    cliche: 'hl-cliche',
    repetition: 'hl-repetition',
    consec: 'hl-consec',
  };

  // Build HTML string
  let html = '';
  let cursor = 0;

  for (const r of selected) {
    if (r.start > cursor) {
      html += esc(text.slice(cursor, r.start));
    }
    const cls = CLASS_MAP[r.type];
    const dataAttrs = buildDataAttrs(r);
    html += `<mark class="${cls}" data-type="${r.type}"${dataAttrs}>${esc(text.slice(r.start, r.end))}</mark>`;
    cursor = r.end;
  }
  if (cursor < text.length) {
    html += esc(text.slice(cursor));
  }

  // Preserve line breaks
  html = html.replace(/\n/g, '<br>');

  return html;
}

function buildDataAttrs(r) {
  let attrs = '';
  if (r.suggestion) attrs += ` data-suggestion="${r.suggestion}"`;
  if (r.phrase) attrs += ` data-phrase="${r.phrase.replace(/"/g,'&quot;')}"`;
  if (r.word) attrs += ` data-word="${r.word}"`;
  if (r.count) attrs += ` data-count="${r.count}"`;
  return attrs;
}

// ─── Stats ────────────────────────────────────────────────────────────────────

function computeStats(text) {
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0);
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  const wc = words.length;
  const readMin = Math.ceil(wc / 238) || 0;
  const speakMin = Math.ceil(wc / 130) || 0;
  return {
    words: wc,
    letters,
    characters: text.length,
    sentences: sentences.length,
    paragraphs: paragraphs.length,
    readingTime: readMin,
    speakingTime: speakMin,
    fkGrade: computeFK(text),
  };
}

function gradeLabel(grade) {
  if (grade <= 9) return { label: 'Good', color: 'text-green-600 dark:text-green-400' };
  if (grade <= 12) return { label: 'OK', color: 'text-yellow-600 dark:text-yellow-400' };
  return { label: 'Needs Work', color: 'text-red-600 dark:text-red-400' };
}

// ─── Cursor position utils ────────────────────────────────────────────────────

function getCaretPosition(el) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return 0;
  const range = sel.getRangeAt(0);
  const preRange = range.cloneRange();
  preRange.selectNodeContents(el);
  preRange.setEnd(range.startContainer, range.startOffset);
  return preRange.toString().length;
}

function setCaretPosition(el, pos) {
  const sel = window.getSelection();
  if (!sel) return;
  const nodeStack = [el];
  let node, found = false, charCount = 0;
  while (nodeStack.length > 0 && !found) {
    node = nodeStack.pop();
    if (node.nodeType === 3) {
      const nextCount = charCount + node.length;
      if (pos <= nextCount) {
        const range = document.createRange();
        range.setStart(node, pos - charCount);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        found = true;
      }
      charCount = nextCount;
    } else {
      const children = [...node.childNodes].reverse();
      children.forEach(c => nodeStack.push(c));
    }
  }
}

function getTextFromEditor(el) {
  // Extract plain text preserving newlines from <br>
  let text = '';
  const walk = (node) => {
    if (node.nodeType === 3) {
      text += node.nodeValue;
    } else if (node.nodeName === 'BR') {
      text += '\n';
    } else {
      node.childNodes.forEach(walk);
      if (['P','DIV'].includes(node.nodeName) && node !== el) text += '\n';
    }
  };
  walk(el);
  return text;
}

// ─── Rhythm Chart ─────────────────────────────────────────────────────────────

function RhythmChart({ text, onHoverSentence }) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return null;

  const maxWords = Math.max(...sentences.map(s => s.text.trim().split(/\s+/).length));

  return (
    <div className="mt-4 px-2">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Sentence Length Rhythm</p>
      <div className="flex items-end gap-0.5 h-16 overflow-x-auto pb-1">
        {sentences.map((s, i) => {
          const wc = s.text.trim().split(/\s+/).length;
          const pct = maxWords > 0 ? wc / maxWords : 0;
          const height = Math.max(4, Math.round(pct * 56));
          const color = wc <= 10 ? '#4ade80' : wc <= 20 ? '#facc15' : '#f87171';
          return (
            <div
              key={i}
              className="rhythm-bar flex-shrink-0 rounded-t"
              style={{ width: 8, height, background: color }}
              title={`${wc} words`}
              onMouseEnter={() => onHoverSentence && onHoverSentence(i)}
              onMouseLeave={() => onHoverSentence && onHoverSentence(-1)}
            />
          );
        })}
      </div>
    </div>
  );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

function Tooltip({ data, pos, onClose, onAction }) {
  if (!data) return null;

  const style = {
    top: pos.y + 12,
    left: pos.x,
    transform: 'translateX(-50%)',
  };

  // Keep on screen
  const msgs = {
    veryHard: 'Very hard to read. Consider splitting into shorter sentences.',
    hard: 'Hard to read. Try simplifying or splitting.',
    adverb: `Adverb detected: "${data.word}". Use a stronger verb instead.`,
    passive: `Passive voice: "${data.phrase}". Rewrite in active voice.`,
    qualifier: `Qualifier: "${data.phrase}". Remove hedging language for stronger writing.`,
    complex: `"${data.word}" → simpler: "${data.suggestion}"`,
    cliche: `Cliché: "${data.phrase}". Express this more directly.`,
    repetition: `"${data.word}" appears ${data.count} times. Vary your word choice.`,
    consec: `Two sentences start with "${data.word}". Vary your sentence openings.`,
  };

  const msg = msgs[data.type] || '';

  return (
    <div className="tooltip-popup" style={style}>
      <p className="mb-2">{msg}</p>
      {data.type === 'qualifier' && (
        <button
          onClick={() => onAction('removeQualifier', data)}
          className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
        >
          Remove
        </button>
      )}
      {data.type === 'complex' && (
        <button
          onClick={() => onAction('swapComplex', data)}
          className="px-3 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600"
        >
          Use "{data.suggestion}"
        </button>
      )}
      <button onClick={onClose} className="absolute top-1 right-2 text-gray-400 hover:text-gray-600 text-xs">✕</button>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ stats, issues, visibility, onToggleVisibility, target, onTargetChange }) {
  const [showMoreStats, setShowMoreStats] = useState(false);
  const [showWeakenerDetail, setShowWeakenerDetail] = useState(false);
  const { label, color } = gradeLabel(stats.fkGrade);

  const counts = {
    veryHard: issues.veryHard.length,
    hard: issues.hard.length,
    adverb: issues.adverb.length,
    passive: issues.passive.length,
    qualifier: issues.qualifier.length,
    complex: issues.complex.length,
    cliche: issues.cliche.length,
    repetition: [...new Set(issues.repetition.map(r => r.word))].length,
    consec: Math.floor(issues.consec.length / 2),
  };

  const weakeners = counts.adverb + counts.passive + counts.qualifier;

  const IssueRow = ({ type, label: lbl, colorDot }) => (
    <div className="flex items-center justify-between py-1">
      <div className="flex items-center gap-2">
        <button
          onClick={() => onToggleVisibility(type)}
          className={`text-sm ${visibility[type] ? 'opacity-100' : 'opacity-30'} hover:opacity-70 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded`}
          title={visibility[type] ? 'Hide' : 'Show'}
          aria-label={`${visibility[type] ? 'Hide' : 'Show'} ${lbl}`}
          aria-pressed={visibility[type]}
        >
          <span aria-hidden="true">👁</span>
        </button>
        <span className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: colorDot }}></span>
          {lbl}
        </span>
      </div>
      <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{counts[type]}</span>
    </div>
  );

  return (
    <div className="w-64 flex-shrink-0 bg-gray-50 dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 p-4 overflow-y-auto text-sm">

      {/* Grade */}
      <div className="text-center mb-5">
        <div className="text-5xl font-bold text-gray-900 dark:text-gray-100">
          {stats.fkGrade > 0 ? Math.round(stats.fkGrade) : '—'}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">Readability Grade</div>
        <div className={`text-sm font-semibold mt-1 ${color}`}>{stats.fkGrade > 0 ? label : '—'}</div>
      </div>

      {/* Target */}
      <div className="mb-4">
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 block mb-1">Target Audience</label>
        <select
          value={target}
          onChange={e => onTargetChange(e.target.value)}
          className="w-full text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
        >
          {Object.entries(READABILITY_TARGETS).map(([k, v]) => (
            <option key={k} value={k}>{v.label} (Grade {v.grade})</option>
          ))}
        </select>
      </div>

      {/* Word count */}
      <div className="flex justify-between items-center py-2 border-t border-gray-200 dark:border-gray-700">
        <span className="text-gray-600 dark:text-gray-400">Words</span>
        <span className="font-semibold text-gray-800 dark:text-gray-200">{stats.words.toLocaleString()}</span>
      </div>

      <div className="flex justify-between items-center py-1 text-xs text-gray-500 dark:text-gray-400">
        <span>{stats.readingTime} min read · {stats.speakingTime} min speak</span>
      </div>

      {/* More stats toggle */}
      <button
        onClick={() => setShowMoreStats(v => !v)}
        className="text-xs text-blue-500 hover:text-blue-700 dark:text-blue-400 mt-1"
      >
        {showMoreStats ? '▲ Less stats' : '▼ More stats'}
      </button>

      {showMoreStats && (
        <div className="mt-2 space-y-1 border-t border-gray-200 dark:border-gray-700 pt-2">
          {[
            ['Letters', stats.letters],
            ['Characters', stats.characters],
            ['Sentences', stats.sentences],
            ['Paragraphs', stats.paragraphs],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs">
              <span className="text-gray-600 dark:text-gray-400">{k}</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">{v.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {/* Issue counts */}
      <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-3">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Highlights</p>
        <IssueRow type="veryHard" label="Very hard sentences" colorDot="#fca5a5" />
        <IssueRow type="hard" label="Hard sentences" colorDot="#fde047" />
        <IssueRow type="cliche" label="Clichés" colorDot="#fdba74" />
        <IssueRow type="complex" label="Complex words" colorDot="#c4b5fd" />
        <IssueRow type="repetition" label="Overused words" colorDot="#5eead4" />
        <IssueRow type="consec" label="Repeated starts" colorDot="#f9a8d4" />
      </div>

      {/* Weakeners */}
      <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Weakeners</span>
          <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{weakeners}</span>
        </div>
        <button
          onClick={() => setShowWeakenerDetail(v => !v)}
          className="text-xs text-blue-500 hover:text-blue-700 dark:text-blue-400 mt-1"
        >
          {showWeakenerDetail ? '▲ Hide details' : '▼ View details'}
        </button>
        {showWeakenerDetail && (
          <div className="mt-2 space-y-0.5">
            <IssueRow type="adverb" label="Adverbs" colorDot="#93c5fd" />
            <IssueRow type="passive" label="Passive voice" colorDot="#7dd3fc" />
            <IssueRow type="qualifier" label="Qualifiers" colorDot="#60a5fa" />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Toolbar ──────────────────────────────────────────────────────────────────

function Toolbar({ mode, onModeToggle, onExport, onCopy, onClear, darkMode, onDarkToggle, saveStatus }) {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex-wrap">
      <span className="font-bold text-gray-900 dark:text-gray-100 mr-2 text-sm">GradeMyWrite</span>

      <button
        onClick={onModeToggle}
        className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
          mode === 'write'
            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
        }`}
      >
        {mode === 'write' ? '✏️ Write' : '🔍 Edit'}
      </button>

      <div className="relative">
        <button
          onClick={() => setExportOpen(v => !v)}
          className="px-3 py-1.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
        >
          Export ▾
        </button>
        {exportOpen && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded shadow-lg z-50 text-xs">
            {['.txt', '.md', '.html'].map(ext => (
              <button
                key={ext}
                onClick={() => { onExport(ext); setExportOpen(false); }}
                className="block w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                {ext}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={onCopy}
        className="px-3 py-1.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
      >
        Copy
      </button>

      <button
        onClick={onClear}
        className="px-3 py-1.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
      >
        Clear
      </button>

      <button
        onClick={onDarkToggle}
        className="px-3 py-1.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        title="Toggle dark mode"
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={darkMode}
      >
        <span aria-hidden="true">{darkMode ? '☀️' : '🌙'}</span>
      </button>

      <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">{saveStatus}</span>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

function App() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState('edit'); // 'write' | 'edit'
  const [target, setTarget] = useState('default');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('gmw-dark') === '1');
  const [saveStatus, setSaveStatus] = useState('');
  const [issues, setIssues] = useState({ veryHard:[], hard:[], adverb:[], passive:[], qualifier:[], complex:[], cliche:[], repetition:[], consec:[] });
  const [visibility, setVisibility] = useState({
    veryHard: true, hard: true, adverb: true, passive: true,
    qualifier: true, complex: true, cliche: true, repetition: true, consec: true,
  });
  const [tooltip, setTooltip] = useState(null); // { data, pos }

  const editorRef = useRef(null);
  const analysisTimer = useRef(null);
  const saveTimer = useRef(null);
  const isComposing = useRef(false);

  // Load saved text
  useEffect(() => {
    const saved = localStorage.getItem('gmw-text');
    if (saved) {
      setText(saved);
      runAnalysis(saved, target);
    }
  }, []);

  // Dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    safeSetItem('gmw-dark', darkMode ? '1' : '0');
  }, [darkMode]);

  function runAnalysis(t, tgt) {
    const grade = READABILITY_TARGETS[tgt]?.grade ?? 9;
    setIssues(analyzeText(t, grade));
  }

  // Sync editor HTML when text/issues/mode/visibility changes
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;

    const caretPos = document.activeElement === el ? getCaretPosition(el) : null;

    let newHTML;
    if (mode === 'write') {
      newHTML = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
    } else {
      newHTML = buildHighlightedHTML(text, issues, visibility);
    }

    if (el.innerHTML !== newHTML) {
      el.innerHTML = newHTML;
      if (caretPos !== null) {
        try { setCaretPosition(el, caretPos); } catch(e) {}
      }
    }
  }, [text, issues, mode, visibility]);

  function handlePaste(e) {
    e.preventDefault();
    const plain = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (!plain) return;
    if (document.queryCommandSupported && document.queryCommandSupported('insertText')) {
      document.execCommand('insertText', false, plain);
    } else {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      sel.getRangeAt(0).deleteContents();
      sel.getRangeAt(0).insertNode(document.createTextNode(plain));
      sel.collapseToEnd();
    }
  }

  function handleInput() {
    if (isComposing.current) return;
    const el = editorRef.current;
    if (!el) return;
    const newText = getTextFromEditor(el);
    setText(newText);

    // Debounced analysis
    clearTimeout(analysisTimer.current);
    analysisTimer.current = setTimeout(() => {
      runAnalysis(newText, target);
    }, 300);

    // Debounced save
    setSaveStatus('Unsaved changes');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      safeSetItem('gmw-text', newText);
      setSaveStatus('Saved');
      setTimeout(() => setSaveStatus(''), 2000);
    }, 1000);
  }

  // Re-analyze when target changes
  useEffect(() => {
    runAnalysis(text, target);
  }, [target]);

  function handleToggleVisibility(type) {
    setVisibility(v => ({ ...v, [type]: !v[type] }));
  }

  // Tooltip on mark click
  function handleEditorClick(e) {
    const mark = e.target.closest('mark[data-type]');
    if (!mark) { setTooltip(null); return; }
    const type = mark.dataset.type;
    const data = {
      type,
      word: mark.dataset.word,
      phrase: mark.dataset.phrase,
      suggestion: mark.dataset.suggestion,
      count: mark.dataset.count ? parseInt(mark.dataset.count) : undefined,
      markEl: mark,
    };
    const rect = mark.getBoundingClientRect();
    setTooltip({ data, pos: { x: rect.left + rect.width / 2, y: rect.bottom } });
  }

  function handleTooltipAction(action, data) {
    if (action === 'removeQualifier') {
      const phrase = data.phrase;
      const newText = text.replace(new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'i'), '').replace(/\s{2,}/g, ' ').trim();
      applyTextChange(newText);
    } else if (action === 'swapComplex') {
      const word = data.word;
      const suggestion = data.suggestion;
      const newText = text.replace(new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'i'), suggestion);
      applyTextChange(newText);
    }
    setTooltip(null);
  }

  function applyTextChange(newText) {
    setText(newText);
    safeSetItem('gmw-text', newText);
    setSaveStatus('Saved');
    runAnalysis(newText, target);
  }

  // Export
  function handleExport(ext) {
    const escHtml = s => String(s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    let content = text;
    let mime = 'text/plain';
    let filename = 'essay' + ext;
    if (ext === '.md') {
      content = text.replace(/\r\n/g,'\n').split(/\n{2,}/).map(p => p.trim()).filter(Boolean).join('\n\n') + '\n';
      mime = 'text/markdown';
    } else if (ext === '.html') {
      const paragraphs = text.replace(/\r\n/g,'\n').split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
        .map(p => `    <p>${escHtml(p).replace(/\n/g,'<br>')}</p>`).join('\n');
      content = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GradeMyWrite Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
           max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.7; color: #111; }
    p { margin: 0 0 1rem; }
  </style>
</head>
<body>
${paragraphs}
</body>
</html>
`;
      mime = 'text/html';
    }
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed:', e);
      alert('Could not export the file.');
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setSaveStatus('Copied!');
      setTimeout(() => setSaveStatus(''), 2000);
    });
  }

  function handleClear() {
    if (text && window.confirm('Clear all text? This cannot be undone.')) {
      applyTextChange('');
    }
  }

  const stats = computeStats(text);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900 font-sans">
      <Toolbar
        mode={mode}
        onModeToggle={() => setMode(m => m === 'write' ? 'edit' : 'write')}
        onExport={handleExport}
        onCopy={handleCopy}
        onClear={handleClear}
        darkMode={darkMode}
        onDarkToggle={() => setDarkMode(d => !d)}
        saveStatus={saveStatus}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Editor area */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          <div className="flex-1 p-6 max-w-3xl mx-auto w-full">
            <div
              ref={editorRef}
              id="editor-area"
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Start writing here…"
              onInput={handleInput}
              onCompositionStart={() => { isComposing.current = true; }}
              onCompositionEnd={() => { isComposing.current = false; handleInput(); }}
              onClick={handleEditorClick}
              onPaste={handlePaste}
              className="text-gray-900 dark:text-gray-100 focus:outline-none"
              spellCheck
              role="textbox"
              aria-multiline="true"
              aria-label="Writing editor"
            />
          </div>

          {/* Rhythm chart */}
          {text.trim() && mode === 'edit' && (
            <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-3 max-w-3xl mx-auto w-full">
              <RhythmChart text={text} />
            </div>
          )}
        </div>

        {/* Sidebar — hidden in write mode on mobile, visible on desktop */}
        {mode === 'edit' && (
          <Sidebar
            stats={stats}
            issues={issues}
            visibility={visibility}
            onToggleVisibility={handleToggleVisibility}
            target={target}
            onTargetChange={setTarget}
          />
        )}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <Tooltip
          data={tooltip.data}
          pos={tooltip.pos}
          onClose={() => setTooltip(null)}
          onAction={handleTooltipAction}
        />
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
