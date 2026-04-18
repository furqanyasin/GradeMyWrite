import { useState } from 'react';
import { gradeLabel } from '../utils/stats.js';
import { READABILITY_TARGETS } from '../constants/wordlists.js';

function IssueRow({ type, label, colorDot, count, visible, onToggle }) {
  return (
    <div className="flex items-center justify-between py-1">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={() => onToggle(type)}
          className={`text-base flex-shrink-0 transition-opacity ${visible ? 'opacity-100' : 'opacity-25'} hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded`}
          title={visible ? 'Hide highlights' : 'Show highlights'}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
          aria-pressed={visible}
        ><span aria-hidden="true">👁</span></button>
        <span className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300 truncate">
          <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0 inline-block" style={{ background: colorDot }} />
          {label}
        </span>
      </div>
      <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 ml-2 flex-shrink-0">{count}</span>
    </div>
  );
}

export default function Sidebar({ stats, issues, visibility, onToggleVisibility, target, onTargetChange, quota }) {
  const [showMore, setShowMore] = useState(false);
  const [showWeak, setShowWeak] = useState(false);
  const { label, color } = gradeLabel(stats.fkGrade);

  const c = {
    veryHard:   issues.veryHard.length,
    hard:       issues.hard.length,
    adverb:     issues.adverb.length,
    passive:    issues.passive.length,
    qualifier:  issues.qualifier.length,
    complex:    issues.complex.length,
    cliche:     issues.cliche.length,
    repetition: [...new Set(issues.repetition.map(r => r.word))].length,
    consec:     Math.floor(issues.consec.length / 2),
  };
  const weakeners = c.adverb + c.passive + c.qualifier;

  const quotaPct = quota ? Math.min((quota.used / quota.limit) * 100, 100) : 0;
  const quotaColor = quotaPct >= 90 ? 'bg-red-500' : quotaPct >= 70 ? 'bg-yellow-500' : 'bg-indigo-500';

  return (
    <div className="w-60 flex-shrink-0 bg-gray-50 dark:bg-gray-800/80 border-l border-gray-200 dark:border-gray-700 overflow-y-auto flex flex-col">
      <div className="p-4 flex-1">

        {/* Grade */}
        <div className="text-center mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="text-5xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
            {stats.words >= 20 && stats.fkGrade > 0 ? Math.round(stats.fkGrade) : '—'}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">Readability Grade</div>
          <div className={`text-sm font-semibold mt-1 ${color}`}>
            {stats.words >= 20 && stats.fkGrade > 0
              ? label
              : stats.words > 0
                ? <span className="text-gray-400 dark:text-gray-500 font-normal italic">Too short to grade</span>
                : '—'}
          </div>
        </div>

        {/* Target */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1.5">Target Audience</label>
          <select
            value={target}
            onChange={e => onTargetChange(e.target.value)}
            className="w-full text-xs border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          >
            {Object.entries(READABILITY_TARGETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label} — Grade {v.grade}</option>
            ))}
          </select>
        </div>

        {/* Word count */}
        <div className="flex justify-between items-center py-2 border-t border-gray-200 dark:border-gray-700">
          <span className="text-sm text-gray-600 dark:text-gray-400">Words</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">{stats.words.toLocaleString()}</span>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 pb-2">
          {stats.readingTime} min read · {stats.speakingTime} min speak
        </div>

        <button onClick={() => setShowMore(v => !v)} className="text-xs text-indigo-500 hover:text-indigo-700 dark:text-indigo-400">
          {showMore ? '▲ Less stats' : '▼ More stats'}
        </button>

        {showMore && (
          <div className="mt-2 space-y-1 border-t border-gray-200 dark:border-gray-700 pt-2">
            {[['Letters',stats.letters],['Characters',stats.characters],['Sentences',stats.sentences],['Paragraphs',stats.paragraphs]].map(([k,v]) => (
              <div key={k} className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">{k}</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">{v.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}

        {/* Highlights */}
        <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-3">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Highlights</p>
          <IssueRow type="veryHard"   label="Very hard sentences" colorDot="#fca5a5" count={c.veryHard}   visible={visibility.veryHard}   onToggle={onToggleVisibility} />
          <IssueRow type="hard"       label="Hard sentences"      colorDot="#fde047" count={c.hard}       visible={visibility.hard}       onToggle={onToggleVisibility} />
          <IssueRow type="cliche"     label="Clichés"             colorDot="#fdba74" count={c.cliche}     visible={visibility.cliche}     onToggle={onToggleVisibility} />
          <IssueRow type="complex"    label="Complex words"       colorDot="#c4b5fd" count={c.complex}    visible={visibility.complex}    onToggle={onToggleVisibility} />
          <IssueRow type="repetition" label="Overused words"      colorDot="#5eead4" count={c.repetition} visible={visibility.repetition} onToggle={onToggleVisibility} />
          <IssueRow type="consec"     label="Repeated starts"     colorDot="#f9a8d4" count={c.consec}     visible={visibility.consec}     onToggle={onToggleVisibility} />
        </div>

        {/* Weakeners */}
        <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Weakeners</span>
            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{weakeners}</span>
          </div>
          <button onClick={() => setShowWeak(v => !v)} className="text-xs text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 mt-0.5">
            {showWeak ? '▲ Hide' : '▼ View details'}
          </button>
          {showWeak && (
            <div className="mt-1">
              <IssueRow type="adverb"    label="Adverbs"       colorDot="#93c5fd" count={c.adverb}    visible={visibility.adverb}    onToggle={onToggleVisibility} />
              <IssueRow type="passive"   label="Passive voice" colorDot="#7dd3fc" count={c.passive}   visible={visibility.passive}   onToggle={onToggleVisibility} />
              <IssueRow type="qualifier" label="Qualifiers"    colorDot="#60a5fa" count={c.qualifier} visible={visibility.qualifier} onToggle={onToggleVisibility} />
            </div>
          )}
        </div>
      </div>

      {/* AI Quota meter */}
      {quota && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-3">
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
            <span>✨ AI rewrites</span>
            <span className="font-medium">{quota.used.toLocaleString()} / {quota.limit.toLocaleString()}</span>
          </div>
          <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${quotaColor}`} style={{ width: `${quotaPct}%` }} />
          </div>
          {quotaPct >= 90 && (
            <p className="text-xs text-red-500 dark:text-red-400 mt-1">Quota almost full</p>
          )}
        </div>
      )}
    </div>
  );
}
