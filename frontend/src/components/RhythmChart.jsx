import { splitSentences } from '../analysis/index.js';

export default function RhythmChart({ text }) {
  const sentences = splitSentences(text);
  if (!sentences.length) return null;

  const wordCounts = sentences.map(s => s.text.trim().split(/\s+/).filter(Boolean).length);
  const maxW = Math.max(...wordCounts, 1);

  return (
    <div className="px-1">
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
        Sentence Length Rhythm
      </p>
      <div className="flex items-end gap-px h-14 overflow-x-auto pb-0.5">
        {wordCounts.map((wc, i) => {
          const h = Math.max(4, Math.round((wc / maxW) * 52));
          const bg = wc <= 10 ? '#4ade80' : wc <= 20 ? '#facc15' : '#f87171';
          return (
            <div
              key={i}
              className="rhythm-bar flex-shrink-0 rounded-t"
              style={{ width: 7, height: h, background: bg }}
              title={`Sentence ${i + 1}: ${wc} words`}
            />
          );
        })}
      </div>
      <div className="flex gap-4 mt-1.5 text-xs text-gray-400 dark:text-gray-500">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-green-400 inline-block"></span>Short (≤10)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-yellow-400 inline-block"></span>Medium (≤20)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400 inline-block"></span>Long (21+)</span>
      </div>
    </div>
  );
}
