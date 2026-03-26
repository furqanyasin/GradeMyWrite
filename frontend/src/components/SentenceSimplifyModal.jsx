import { useEffect } from 'react';
import { computeFK } from '../analysis/index.js';

// ── Grade badge ───────────────────────────────────────────────────────────────
function GradeBadge({ grade }) {
  if (grade === null || grade === undefined) return null;
  const rounded = Math.round(grade);
  const color =
    grade <= 9  ? 'text-green-700 dark:text-green-400' :
    grade <= 12 ? 'text-yellow-700 dark:text-yellow-400' :
                  'text-red-700 dark:text-red-400';
  return <span className={`text-lg font-bold ${color}`}>Grade {rounded}</span>;
}

// ── Sentence panel (original or suggestion) ───────────────────────────────────
function SentencePanel({ label, sentence, grade, before, after, highlight, loading }) {
  const highlightClass =
    highlight === 'original'
      ? 'bg-red-200 dark:bg-red-800/60 text-red-950 dark:text-red-100'
      : 'bg-green-200 dark:bg-green-800/60 text-green-950 dark:text-green-100';

  return (
    <div className="flex-1 flex flex-col rounded-xl bg-gray-100 dark:bg-slate-800 p-4 min-h-0 relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</span>
        {grade !== null && !loading && <GradeBadge grade={grade} />}
        {loading && <span className="text-xs text-gray-400 dark:text-gray-500 animate-pulse">Generating…</span>}
      </div>

      {/* Content with context fading */}
      <div className="flex-1 overflow-y-auto text-sm leading-relaxed text-gray-800 dark:text-gray-200">
        {loading ? (
          <div className="space-y-2 pt-1">
            <div className="ai-loading h-4 rounded w-full" />
            <div className="ai-loading h-4 rounded w-4/5" />
            <div className="ai-loading h-4 rounded w-3/5" />
          </div>
        ) : (
          <p className="font-editor">
            {before && (
              <span className="text-gray-400 dark:text-slate-500 opacity-60">{before} </span>
            )}
            <span className={`rounded px-0.5 ${highlightClass}`}>{sentence}</span>
            {after && (
              <span className="text-gray-400 dark:text-slate-500 opacity-60"> {after}</span>
            )}
          </p>
        )}
      </div>

      {/* Bottom fade overlay */}
      <div className="absolute bottom-0 left-0 right-0 h-8 rounded-b-xl pointer-events-none
        bg-gradient-to-b from-transparent to-gray-100 dark:to-slate-800" />
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────
export default function SentenceSimplifyModal({
  originalSentence,
  context,          // { before, after }
  suggestion,       // string | null (null = loading)
  loading,
  onUseSuggestion,
  onGetAnother,
  onClose,
}) {
  // Close on Escape
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);

  const originalGrade = originalSentence ? computeFK(originalSentence) : null;
  const suggestionGrade = suggestion ? computeFK(suggestion) : null;

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white dark:bg-slate-700 dark:text-slate-300 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">

        {/* Title bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Simplifying sentence</h2>
          <span className="flex items-center gap-1 rounded bg-gray-200 dark:bg-slate-600 px-2 py-0.5 text-xs font-medium text-gray-700 dark:text-gray-300">
            {/* Sparkle icon */}
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 21l15 -15l-3 -3l-15 15l3 3"/><path d="M15 6l3 3"/>
              <path d="M9 3a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2"/>
              <path d="M19 13a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2"/>
            </svg>
            Simplify
          </span>
        </div>

        <p className="sr-only">Review the AI suggestion and decide whether to use it, generate another, or close.</p>

        {/* Side-by-side panels */}
        <div className="flex-1 flex flex-col sm:flex-row gap-4 px-5 pb-2 min-h-0 overflow-hidden mt-2">
          <SentencePanel
            label="Original"
            sentence={originalSentence}
            grade={originalGrade}
            before={context?.before}
            after={context?.after}
            highlight="original"
            loading={false}
          />
          <SentencePanel
            label="AI Suggestion"
            sentence={suggestion}
            grade={suggestionGrade}
            before={context?.before}
            after={context?.after}
            highlight="suggestion"
            loading={loading}
          />
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 flex-shrink-0 border-t border-gray-200 dark:border-slate-600">
          {/* Close */}
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-500 text-gray-700 dark:text-slate-300 bg-gradient-to-br from-slate-50 dark:from-slate-600 to-slate-100 dark:to-slate-700 hover:border-fuchsia-600 hover:text-fuchsia-700 dark:hover:text-fuchsia-300 dark:hover:border-fuchsia-400 text-sm transition-colors"
          >
            Close
          </button>

          {/* Get another */}
          <button
            onClick={onGetAnother}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-500 text-gray-700 dark:text-slate-300 bg-gradient-to-br from-slate-50 dark:from-slate-600 to-slate-100 dark:to-slate-700 hover:border-fuchsia-600 hover:text-fuchsia-700 dark:hover:text-fuchsia-300 dark:hover:border-fuchsia-400 text-sm transition-colors disabled:opacity-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              className={loading ? 'animate-spin' : ''}>
              <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/>
              <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>
            </svg>
            Get another suggestion
          </button>

          {/* Use suggestion */}
          <button
            onClick={() => suggestion && onUseSuggestion(suggestion)}
            disabled={loading || !suggestion}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-fuchsia-700 dark:border-fuchsia-600 text-fuchsia-50 dark:text-fuchsia-100 bg-gradient-to-br from-fuchsia-600 dark:from-fuchsia-700 to-fuchsia-700 dark:to-fuchsia-600 hover:from-fuchsia-500 hover:to-fuchsia-600 text-sm transition-colors disabled:opacity-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5l10 -10"/>
            </svg>
            Use suggestion
          </button>
        </div>
      </div>
    </div>
  );
}
