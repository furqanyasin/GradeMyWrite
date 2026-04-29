import { useState, useRef } from 'react';
import { importFile } from '../utils/export.js';

export default function Toolbar({
  mode, onModeToggle,
  onExport, onImport, onCopy, onClear,
  darkMode, onDarkToggle,
  saveStatus,
  aiLoading, onGrammar, onReview, onCleanup, onTone,
  backendAvailable,
  hasText = true,
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const fileRef = useRef(null);

  async function handleFileImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await importFile(file);
      onImport(text);
    } catch {
      alert('Could not read file.');
    }
    e.target.value = '';
  }

  const btnBase = 'px-3 py-1.5 rounded-md text-xs font-medium transition-colors';
  const btnGray = `${btnBase} bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-100 dark:disabled:hover:bg-gray-700`;
  const btnAI   = `${btnBase} bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:from-violet-600 hover:to-indigo-600 disabled:opacity-60`;

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex-wrap select-none z-20">

      {/* Brand */}
      <span className="font-bold text-gray-900 dark:text-gray-100 text-sm mr-1 tracking-tight">GradeMyWrite</span>

      {/* Mode toggle */}
      <button onClick={onModeToggle}
        className={`${btnBase} ${mode === 'write' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'}`}>
        {mode === 'write' ? '✏️ Write' : '🔍 Edit'}
      </button>

      {/* AI menu */}
      <div className="relative">
        <button
          onClick={() => setAiOpen(v => !v)}
          disabled={!backendAvailable}
          title={!backendAvailable ? 'Start the backend to enable AI features' : ''}
          className={`${btnAI} flex items-center gap-1`}
        >
          {aiLoading ? <span className="animate-spin inline-block">⏳</span> : '✨'} AI ▾
        </button>
        {aiOpen && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 min-w-max text-xs overflow-hidden">
            {[
              { label: '🔧 Fix Grammar',         action: () => { onGrammar();  setAiOpen(false); } },
              { label: '📋 Review Document',      action: () => { onReview();   setAiOpen(false); } },
              { label: '✂️ Clean Up Writing',     action: () => { onCleanup();  setAiOpen(false); } },
              { label: '🎨 Adjust Tone',          action: () => { onTone();     setAiOpen(false); } },
            ].map(item => (
              <button key={item.label} onClick={item.action}
                className="block w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium">
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Export */}
      <div className="relative">
        <button
          onClick={() => setExportOpen(v => !v)}
          disabled={!hasText}
          title={!hasText ? 'Nothing to export' : ''}
          className={btnGray}
        >Export ▾</button>
        {exportOpen && hasText && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 text-xs overflow-hidden">
            {['.txt','.md','.html'].map(ext => (
              <button key={ext} onClick={() => { onExport(ext); setExportOpen(false); }}
                className="block w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium">
                {ext}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Import */}
      <button onClick={() => fileRef.current?.click()} className={btnGray} title="Import .txt, .md, or .docx file">
        Import
      </button>
      <input ref={fileRef} type="file" accept=".txt,.md,.docx" className="hidden" onChange={handleFileImport} />

      <button onClick={onCopy} disabled={!hasText} title={!hasText ? 'Nothing to copy' : ''} className={btnGray}>Copy</button>
      <button onClick={onClear} disabled={!hasText} title={!hasText ? 'Nothing to clear' : ''} className={btnGray}>Clear</button>
      <button onClick={onDarkToggle} className={btnGray} title="Toggle dark mode">{darkMode ? '☀️' : '🌙'}</button>

      {/* Save status */}
      <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 italic">{saveStatus}</span>

      {/* Backend offline indicator */}
      {!backendAvailable && (
        <span className="text-xs text-amber-500 dark:text-amber-400 font-medium" title="AI features require the backend server">⚠️ AI offline</span>
      )}
    </div>
  );
}
