import { useEffect, useRef } from 'react';

const MSGS = {
  veryHard:   'Very hard to read. Consider splitting into shorter sentences.',
  hard:       'Hard to read. Try simplifying or splitting.',
  adverb:     word => `Adverb: "${word}". Use a stronger verb instead.`,
  passive:    phrase => `Passive voice: "${phrase}". Rewrite in active voice.`,
  qualifier:  phrase => `Qualifier: "${phrase}". Remove hedging language for stronger writing.`,
  complex:    (word, suggestion) => `"${word}" → try "${suggestion}"`,
  cliche:     phrase => `Cliché: "${phrase}". Express this more directly.`,
  repetition: (word, count) => `"${word}" used ${count} times. Vary your word choice.`,
  consec:     word => `Two sentences start with "${word}". Vary your openings.`,
};

export default function Tooltip({ data, pos, onClose, onAction, onAIRewrite, aiLoading }) {
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  if (!data) return null;

  const { type, word, phrase, suggestion, count, sentenceText } = data;

  const msg = typeof MSGS[type] === 'function'
    ? MSGS[type](word || phrase, suggestion || count)
    : MSGS[type] || '';

  // Keep tooltip on screen
  const vpW = window.innerWidth;
  let left = pos.x;
  if (left < 140) left = 140;
  if (left > vpW - 140) left = vpW - 140;

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-3 text-sm"
      style={{ top: pos.y + 10, left, transform: 'translateX(-50%)', maxWidth: 300, minWidth: 220 }}
    >
      <button onClick={onClose} className="absolute top-2 right-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xs font-bold">✕</button>
      <p className="text-gray-800 dark:text-gray-200 pr-5 mb-2 leading-snug">{msg}</p>

      <div className="flex flex-wrap gap-1.5">
        {type === 'qualifier' && (
          <button onClick={() => onAction('removeQualifier', data)}
            className="px-2.5 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs font-medium">
            Remove
          </button>
        )}
        {type === 'complex' && (
          <button onClick={() => onAction('swapComplex', data)}
            className="px-2.5 py-1 bg-purple-500 hover:bg-purple-600 text-white rounded text-xs font-medium">
            Use "{suggestion}"
          </button>
        )}
        {(type === 'veryHard' || type === 'hard') && onAIRewrite && (
          <button
            onClick={() => onAIRewrite(sentenceText)}
            disabled={aiLoading}
            className="px-2.5 py-1 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white rounded text-xs font-medium flex items-center gap-1 disabled:opacity-60"
          >
            {aiLoading ? '⏳' : '✨'} Rewrite with AI
          </button>
        )}
      </div>
    </div>
  );
}
