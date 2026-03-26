export const CLASS_MAP = {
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

const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

export function buildHighlightedHTML(text, issues, visibility) {
  if (!text) return '';

  const ranges = [];
  const add = (type, arr) => {
    if (visibility[type]) arr.forEach(i => ranges.push({ ...i, type }));
  };

  // Sentence highlights first (background), then inline
  add('veryHard', issues.veryHard);
  add('hard', issues.hard);
  add('cliche', issues.cliche);
  add('repetition', issues.repetition);
  add('consec', issues.consec);
  add('adverb', issues.adverb);
  add('passive', issues.passive);
  add('qualifier', issues.qualifier);
  add('complex', issues.complex);

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  // Greedy non-overlapping selection
  const selected = [];
  let lastEnd = -1;
  for (const r of ranges) {
    if (r.start >= lastEnd) { selected.push(r); lastEnd = r.end; }
  }

  let html = '';
  let cursor = 0;
  for (const r of selected) {
    if (r.start > cursor) html += esc(text.slice(cursor, r.start));
    let da = '';
    if (r.suggestion) da += ` data-suggestion="${esc(r.suggestion)}"`;
    if (r.phrase)     da += ` data-phrase="${esc(r.phrase)}"`;
    if (r.word)       da += ` data-word="${esc(r.word)}"`;
    if (r.count)      da += ` data-count="${r.count}"`;
    html += `<mark class="${CLASS_MAP[r.type]}" data-type="${r.type}"${da}>${esc(text.slice(r.start, r.end))}</mark>`;
    cursor = r.end;
  }
  if (cursor < text.length) html += esc(text.slice(cursor));
  return html.replace(/\n/g, '<br>');
}
