import { useState, useEffect, useRef, useCallback } from 'react';
import Editor from './components/Editor.jsx';
import Sidebar from './components/Sidebar.jsx';
import Toolbar from './components/Toolbar.jsx';
import Tooltip from './components/Tooltip.jsx';
import RhythmChart from './components/RhythmChart.jsx';
import AIPanel from './components/AIPanel.jsx';
import FeedbackTab from './components/FeedbackTab.jsx';
import SentenceSimplifyModal from './components/SentenceSimplifyModal.jsx';

import { analyzeText } from './analysis/index.js';
import { computeStats } from './utils/stats.js';
import { exportFile } from './utils/export.js';
import { READABILITY_TARGETS } from './constants/wordlists.js';
import { useAI } from './hooks/useAI.js';
import { useLocalStorage, useDebouncedLocalStorage, safeSetItem } from './hooks/useLocalStorage.js';

// ── Synonym Tooltip ───────────────────────────────────────────────────────────
function SynonymTooltip({ data, pos, onSelect, onClose, loading }) {
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);

  if (!data) return null;
  const vpW = window.innerWidth;
  let left = pos.x;
  if (left < 130) left = 130;
  if (left > vpW - 130) left = vpW - 130;

  return (
    <div ref={ref} className="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-3 text-sm"
      style={{ top: pos.y + 10, left, transform: 'translateX(-50%)', minWidth: 200 }}>
      <button onClick={onClose} className="absolute top-2 right-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xs">✕</button>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Synonyms for "{data.word}"</p>
      {loading ? (
        <div className="space-y-1.5">{[...Array(4)].map((_, i) => <div key={i} className="ai-loading h-5 rounded" />)}</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {(data.synonyms || []).map(s => (
            <button key={s} onClick={() => onSelect(data.word, s)}
              className="px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [text, setText] = useState(() => localStorage.getItem('gmw-text') || '');
  const [mode, setMode] = useLocalStorage('gmw-mode', 'edit');
  const [target, setTarget] = useLocalStorage('gmw-target', 'default');
  const [darkMode, setDarkMode] = useLocalStorage('gmw-dark', false);
  const [visibility, setVisibility] = useLocalStorage('gmw-visibility', {
    veryHard:true, hard:true, adverb:true, passive:true, qualifier:true,
    complex:true, cliche:true, repetition:true, consec:true,
  });

  const [issues, setIssues] = useState({ veryHard:[],hard:[],adverb:[],passive:[],qualifier:[],complex:[],cliche:[],repetition:[],consec:[] });
  const [tooltip, setTooltip] = useState(null);
  const [synonymTooltip, setSynonymTooltip] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [backendAvailable, setBackendAvailable] = useState(false);

  // AI panel modals
  const [aiModal, setAiModal] = useState(null);
  const [aiRewrites, setAiRewrites] = useState(null);
  const [grammarData, setGrammarData] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [cleanupData, setCleanupData] = useState(null);

  // Sentence simplify modal
  const [simplifyModal, setSimplifyModal] = useState(null);
  // { originalSentence, context: {before, after}, suggestion: string|null, loading: bool }

  const { call: aiCall, loading: aiLoading, error: aiError, quota } = useAI();
  const analysisTimer = useRef(null);
  const saveTimer = useRef(null);
  const pendingRewriteRef = useRef(null);

  // Dark mode effect
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Check backend health
  useEffect(() => {
    fetch('/api/health')
      .then(r => r.ok ? setBackendAvailable(true) : setBackendAvailable(false))
      .catch(() => setBackendAvailable(false));
  }, []);

  // Initial analysis
  useEffect(() => {
    if (text) doAnalyze(text, target);
  }, []);

  // Re-analyze on target change
  useEffect(() => { doAnalyze(text, target); }, [target]);

  function doAnalyze(t, tgt) {
    const grade = READABILITY_TARGETS[tgt]?.grade ?? 9;
    setIssues(analyzeText(t, grade));
  }

  // Debounced save + analysis on text changes
  useDebouncedLocalStorage('gmw-text', text, 1000);

  function handleTextChange(newText) {
    setText(newText);
    setSaveStatus('Unsaved changes');
    clearTimeout(analysisTimer.current);
    analysisTimer.current = setTimeout(() => { doAnalyze(newText, target); }, 300);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setSaveStatus('Saved');
      setTimeout(() => setSaveStatus(''), 2000);
    }, 1000);
  }

  function applyText(newText) {
    setText(newText);
    safeSetItem('gmw-text', newText);
    setSaveStatus('Saved');
    doAnalyze(newText, target);
    setTimeout(() => setSaveStatus(''), 2000);
  }

  // ── Sentence context extractor ───────────────────────────────────────────────
  function getSentenceContext(sentenceText) {
    const idx = text.indexOf(sentenceText);
    if (idx === -1) return { before: '', after: '' };
    const before = text.slice(Math.max(0, idx - 120), idx).split(/[.!?]/).pop().trim();
    const afterStart = idx + sentenceText.length;
    const after = text.slice(afterStart, afterStart + 120).split(/[.!?]/)[0].trim();
    return { before, after };
  }

  // ── Mark click: sentences open simplify modal, others open tooltip ───────────
  function handleMarkClick(data) {
    if ((data.type === 'veryHard' || data.type === 'hard') && backendAvailable) {
      openSimplifyModal(data.sentenceText);
    } else {
      setTooltip({ data, pos: data.pos });
    }
  }

  // ── Open simplify modal and immediately fire AI call ─────────────────────────
  async function openSimplifyModal(sentenceText) {
    pendingRewriteRef.current = sentenceText;
    const context = getSentenceContext(sentenceText);
    setSimplifyModal({ originalSentence: sentenceText, context, suggestion: null, loading: true });
    await fetchSuggestion(sentenceText, context);
  }

  async function fetchSuggestion(sentenceText, context) {
    try {
      const data = await aiCall('rewrite', {
        sentence: sentenceText,
        context: `${context.before} [SENTENCE] ${context.after}`,
        tone: 'clear and concise',
        count: 1,
      }, true);
      // Pick the single best suggestion
      const suggestion = Array.isArray(data.rewrites) ? data.rewrites[0] : data.rewrites;
      setSimplifyModal(prev => prev ? { ...prev, suggestion, loading: false } : null);
    } catch (e) {
      setSimplifyModal(prev => prev ? { ...prev, suggestion: null, loading: false, error: e.message } : null);
    }
  }

  function handleTooltipAction(action, data) {
    if (action === 'removeQualifier') {
      applyText(text.replace(new RegExp(`\\b${data.phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i'),'').replace(/\s{2,}/g,' ').trim());
    } else if (action === 'swapComplex') {
      applyText(text.replace(new RegExp(`\\b${data.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i'), data.suggestion));
    }
    setTooltip(null);
  }

  // ── AI: Use suggestion ────────────────────────────────────────────────────────
  function handleUseSuggestion(suggestion) {
    const original = pendingRewriteRef.current;
    if (original) {
      const escaped = original.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      applyText(text.replace(new RegExp(escaped), suggestion));
    }
    setSimplifyModal(null);
  }

  // ── AI: Get another suggestion ────────────────────────────────────────────────
  async function handleGetAnother() {
    const original = pendingRewriteRef.current;
    const context = simplifyModal?.context || getSentenceContext(original);
    setSimplifyModal(prev => prev ? { ...prev, suggestion: null, loading: true } : null);
    await fetchSuggestion(original, context);
  }

  // ── AI: Sentence rewrite (from tooltip — kept for non-sentence marks) ─────────
  async function handleAIRewrite(sentenceText) {
    setTooltip(null);
    openSimplifyModal(sentenceText);
  }

  function handleAcceptRewrite(chosen) {
    handleUseSuggestion(chosen);
    setAiModal(null);
  }

  // ── AI: Grammar fix ─────────────────────────────────────────────────────────
  async function handleGrammar() {
    if (!text.trim()) return;
    try {
      const data = await aiCall('grammar', { text });
      setGrammarData(data);
      setAiModal('grammar');
    } catch (e) { alert(e.message); }
  }

  // ── AI: Document review ─────────────────────────────────────────────────────
  async function handleReview() {
    if (!text.trim()) return;
    try {
      const data = await aiCall('review', { text });
      setReviewData(data);
      setAiModal('review');
    } catch (e) { alert(e.message); }
  }

  // ── AI: Cleanup ─────────────────────────────────────────────────────────────
  async function handleCleanup() {
    if (!text.trim()) return;
    try {
      const data = await aiCall('cleanup', { text }, true);
      setCleanupData(data);
      setAiModal('cleanup');
    } catch (e) { alert(e.message); }
  }

  // ── AI: Tone adjustment ─────────────────────────────────────────────────────
  function handleToneOpen() { setAiModal('tone'); }

  async function handleSelectTone(tone) {
    if (!text.trim()) { setAiModal(null); return; }
    setAiModal(null);
    try {
      const data = await aiCall('tone', { text, tone }, true);
      applyText(data.rewritten);
    } catch (e) { alert(e.message); }
  }

  // ── AI: Synonym on double-click ─────────────────────────────────────────────
  async function handleWordDoubleClick({ word, context, pos }) {
    setSynonymTooltip({ word, context, pos, synonyms: null });
    try {
      const data = await aiCall('synonyms', { word, context });
      setSynonymTooltip(prev => prev?.word === word ? { ...prev, synonyms: data.synonyms } : prev);
    } catch {
      setSynonymTooltip(null);
    }
  }

  function handleSynonymSelect(originalWord, synonym) {
    const re = new RegExp(`\\b${originalWord.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i');
    applyText(text.replace(re, synonym));
    setSynonymTooltip(null);
  }

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  useEffect(() => {
    const handler = e => {
      if (e.ctrlKey && e.key === 'e') { e.preventDefault(); setMode(m => m === 'write' ? 'edit' : 'write'); }
      if (e.ctrlKey && e.shiftKey && e.key === 'G') { e.preventDefault(); if (backendAvailable) handleGrammar(); }
      if (e.ctrlKey && e.shiftKey && e.key === 'D') { e.preventDefault(); if (backendAvailable) handleReview(); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [backendAvailable, text]);

  // ── Export / Import / Copy / Clear ─────────────────────────────────────────
  function handleExport(ext) { exportFile(text, ext); }
  function handleImport(importedText) { applyText(importedText); }
  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => { setSaveStatus('Copied!'); setTimeout(() => setSaveStatus(''), 2000); });
  }
  function handleClear() {
    if (text && window.confirm('Clear all text? This cannot be undone.')) applyText('');
  }

  const stats = computeStats(text);
  const isAILoading = Object.values(aiLoading).some(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900 font-sans">
      <Toolbar
        mode={mode} onModeToggle={() => setMode(m => m === 'write' ? 'edit' : 'write')}
        onExport={handleExport} onImport={handleImport} onCopy={handleCopy} onClear={handleClear}
        darkMode={darkMode} onDarkToggle={() => setDarkMode(d => !d)}
        saveStatus={saveStatus}
        aiLoading={isAILoading}
        onGrammar={handleGrammar} onReview={handleReview} onCleanup={handleCleanup} onTone={handleToneOpen}
        backendAvailable={backendAvailable}
        hasText={!!text.trim()}
      />

      {/* AI error banner */}
      {aiError && (
        <div className="bg-red-50 dark:bg-red-900/30 border-b border-red-200 dark:border-red-800 px-4 py-2 text-xs text-red-700 dark:text-red-300 flex justify-between">
          <span>⚠️ {aiError}</span>
          <button onClick={() => {}} className="text-red-500 hover:text-red-700">✕</button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Editor + rhythm chart */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          <div className="flex-1 p-6 max-w-3xl mx-auto w-full">
            <Editor
              text={text}
              issues={issues}
              mode={mode}
              visibility={visibility}
              onTextChange={handleTextChange}
              onMarkClick={handleMarkClick}
              onWordDoubleClick={backendAvailable ? handleWordDoubleClick : undefined}
            />
          </div>

          {text.trim() && mode === 'edit' && (
            <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-4 max-w-3xl mx-auto w-full">
              <RhythmChart text={text} />
            </div>
          )}
        </div>

        {/* Sidebar */}
        {mode === 'edit' && (
          <Sidebar
            stats={stats} issues={issues} visibility={visibility}
            onToggleVisibility={type => setVisibility(v => ({ ...v, [type]: !v[type] }))}
            target={target} onTargetChange={setTarget}
            quota={quota}
          />
        )}
      </div>

      {/* Mark tooltip */}
      {tooltip && (
        <Tooltip
          data={tooltip.data} pos={tooltip.pos}
          onClose={() => setTooltip(null)}
          onAction={handleTooltipAction}
          onAIRewrite={backendAvailable ? handleAIRewrite : null}
          aiLoading={aiLoading['rewrite']}
        />
      )}

      {/* Synonym tooltip */}
      {synonymTooltip && (
        <SynonymTooltip
          data={synonymTooltip} pos={synonymTooltip.pos}
          onSelect={handleSynonymSelect}
          onClose={() => setSynonymTooltip(null)}
          loading={aiLoading['synonyms']}
        />
      )}

      {/* AI modals / panels */}
      <AIPanel
        modal={aiModal} setModal={setAiModal}
        rewrites={aiRewrites} grammarData={grammarData} reviewData={reviewData} cleanupData={cleanupData}
        toneLoading={aiLoading['tone']}
        onAcceptRewrite={handleAcceptRewrite}
        onAcceptGrammar={newText => { applyText(newText); setAiModal(null); }}
        onAcceptTone={() => {}}
        onAcceptCleanup={newText => { applyText(newText); setAiModal(null); }}
        onSelectTone={handleSelectTone}
      />

      {/* Sentence simplify modal */}
      {simplifyModal && (
        <SentenceSimplifyModal
          originalSentence={simplifyModal.originalSentence}
          context={simplifyModal.context}
          suggestion={simplifyModal.suggestion}
          loading={simplifyModal.loading}
          onUseSuggestion={handleUseSuggestion}
          onGetAnother={handleGetAnother}
          onClose={() => setSimplifyModal(null)}
        />
      )}

      {/* Feedback tab */}
      <FeedbackTab />
    </div>
  );
}
