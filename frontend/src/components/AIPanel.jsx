import { useState } from 'react';
import { AI_TONES } from '../constants/wordlists.js';

// ── Rewrite Options Modal ─────────────────────────────────────────────────────
function RewriteModal({ rewrites, onAccept, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-5 max-w-lg w-full mx-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">✨ AI Rewrites</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Choose a rewrite to apply, or close to keep original.</p>
        <div className="space-y-2">
          {rewrites.map((r, i) => (
            <button
              key={i}
              onClick={() => onAccept(r)}
              className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-sm text-gray-800 dark:text-gray-200 transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Grammar Changes ───────────────────────────────────────────────────────────
function GrammarModal({ data, onAccept, onClose }) {
  const [showDiff, setShowDiff] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-5 max-w-2xl w-full mx-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">Grammar Fix</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
        </div>

        <button onClick={() => setShowDiff(v => !v)} className="text-xs text-indigo-500 hover:text-indigo-700 mb-3">
          {showDiff ? '▲ Hide changes' : '▼ Show changes'}
        </button>

        {showDiff && data.changes?.length > 0 && (
          <div className="mb-3 max-h-40 overflow-y-auto space-y-1.5 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
            {data.changes.map((c, i) => (
              <div key={i} className="text-xs">
                <span className="diff-removed mr-1">{c.original}</span>
                <span className="text-gray-400 mr-1">→</span>
                <span className="diff-added mr-2">{c.fixed}</span>
                <span className="text-gray-500 dark:text-gray-400">{c.reason}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={() => onAccept(data.corrected)}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
            Accept All Changes
          </button>
          <button onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
            Keep Original
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Document Review Panel ─────────────────────────────────────────────────────
function ReviewPanel({ data, onClose }) {
  const GRADE_COLOR = { A: 'text-green-500', B: 'text-blue-500', C: 'text-yellow-500', D: 'text-orange-500', F: 'text-red-500' };
  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 shadow-2xl z-40 overflow-y-auto animate-slide-in">
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex justify-between items-center">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">📋 Document Review</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
      </div>

      <div className="p-4 space-y-4">
        {/* Score */}
        <div className="flex items-center gap-3">
          <div className="text-4xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{data.score}/10</div>
          <div>
            <span className={`text-2xl font-bold ${GRADE_COLOR[data.grade] || 'text-gray-500'}`}>{data.grade}</span>
            <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{data.tone} · Grade {data.reading_level}</p>
          </div>
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-300 italic">{data.summary}</p>

        {/* Strengths */}
        <div>
          <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide mb-1.5">✅ Strengths</p>
          <ul className="space-y-1">
            {data.strengths?.map((s, i) => <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex gap-2"><span>•</span>{s}</li>)}
          </ul>
        </div>

        {/* Improvements */}
        <div>
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide mb-1.5">⚠️ Improvements</p>
          <ul className="space-y-1">
            {data.improvements?.map((s, i) => <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex gap-2"><span>•</span>{s}</li>)}
          </ul>
        </div>

        {/* Paragraph suggestions */}
        {data.suggestions?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-1.5">💡 Suggestions</p>
            <div className="space-y-2">
              {data.suggestions.map((s, i) => (
                <div key={i} className="rounded-lg border border-gray-200 dark:border-gray-700 p-2.5 text-xs">
                  <p className="font-medium text-gray-700 dark:text-gray-300 mb-1">{s.issue}</p>
                  <p className="text-gray-500 dark:text-gray-400">{s.suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Cleanup Results ───────────────────────────────────────────────────────────
function CleanupModal({ data, onAccept, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-5 max-w-lg w-full mx-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">✂️ Writing Cleanup</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Removed ~{data.removed_count} words of wordiness.</p>
        {data.examples?.length > 0 && (
          <div className="mb-3 space-y-1.5 max-h-36 overflow-y-auto">
            {data.examples.map((ex, i) => (
              <div key={i} className="text-xs p-2 rounded bg-gray-50 dark:bg-gray-700">
                <span className="diff-removed mr-2">{ex.original}</span>
                <span className="text-gray-400 mr-2">→</span>
                <span className="diff-added">{ex.fixed}</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => onAccept(data.cleaned)} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">Apply</button>
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Tone Panel ────────────────────────────────────────────────────────────────
function ToneModal({ onSelectTone, loading, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-5 max-w-md w-full mx-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">🎨 Adjust Tone</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {AI_TONES.map(t => (
            <button key={t.value} onClick={() => onSelectTone(t.value)} disabled={loading}
              className="flex items-center gap-2 p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-sm text-gray-800 dark:text-gray-200 transition-colors disabled:opacity-60">
              <span className="text-lg">{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main AIPanel export (state machine) ──────────────────────────────────────
export default function AIPanel({
  modal, setModal,
  rewrites, grammarData, reviewData, cleanupData,
  toneLoading,
  onAcceptRewrite, onAcceptGrammar, onAcceptTone, onAcceptCleanup,
  onSelectTone,
}) {
  return (
    <>
      {modal === 'rewrite' && rewrites && (
        <RewriteModal rewrites={rewrites} onAccept={onAcceptRewrite} onClose={() => setModal(null)} />
      )}
      {modal === 'grammar' && grammarData && (
        <GrammarModal data={grammarData} onAccept={onAcceptGrammar} onClose={() => setModal(null)} />
      )}
      {modal === 'review' && reviewData && (
        <ReviewPanel data={reviewData} onClose={() => setModal(null)} />
      )}
      {modal === 'cleanup' && cleanupData && (
        <CleanupModal data={cleanupData} onAccept={onAcceptCleanup} onClose={() => setModal(null)} />
      )}
      {modal === 'tone' && (
        <ToneModal onSelectTone={onSelectTone} loading={toneLoading} onClose={() => setModal(null)} />
      )}
    </>
  );
}
