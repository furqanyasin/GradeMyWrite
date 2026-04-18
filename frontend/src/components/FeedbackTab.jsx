import { useState } from 'react';

const TYPES = [
  { value: 'bug',     label: '🐛 Bug Report' },
  { value: 'feature', label: '💡 Feature Request' },
  { value: 'general', label: '💬 General Feedback' },
];

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          className={`text-2xl transition-transform hover:scale-110 ${(hovered || value) >= n ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
        >★</button>
      ))}
    </div>
  );
}

export default function FeedbackTab() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('general');
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null); // 'sending' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setStatus('sending');
    setErrorMsg('');

    const payload = { type, rating: rating || undefined, message: message.trim(), email: email.trim() || undefined };

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setStatus('success');
        setMessage(''); setEmail(''); setRating(0);
      } else {
        const d = await res.json();
        throw new Error(d.error || 'Submission failed');
      }
    } catch (err) {
      // Fallback: save locally if backend unavailable
      try {
        const stored = JSON.parse(localStorage.getItem('gmw-feedback') || '[]');
        stored.push({ ...payload, created_at: new Date().toISOString() });
        try { localStorage.setItem('gmw-feedback', JSON.stringify(stored)); } catch {}
        setStatus('success');
        setMessage(''); setEmail(''); setRating(0);
      } catch {
        setStatus('error');
        setErrorMsg(err.message);
      }
    }
  }

  function reset() { setStatus(null); }

  return (
    <>
      {/* Floating tab trigger */}
      <button
        onClick={() => setOpen(v => !v)}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-30 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-2 py-3 rounded-l-lg shadow-lg writing-mode-vertical"
        style={{ writingMode: 'vertical-rl', letterSpacing: '0.1em' }}
        title="Share feedback"
      >
        Feedback
      </button>

      {/* Slide-in panel */}
      {open && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 shadow-2xl z-40 overflow-y-auto animate-slide-in">
          <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex justify-between items-center">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Share Feedback</h3>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕</button>
          </div>

          <div className="p-4">
            {status === 'success' ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-3">🎉</div>
                <p className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Thank you!</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Your feedback helps make GradeMyWrite better for everyone.</p>
                <button onClick={reset} className="text-indigo-500 hover:text-indigo-700 text-sm">Submit more feedback</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Type */}
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-2">Type</label>
                  <div className="space-y-1.5">
                    {TYPES.map(t => (
                      <label key={t.value} className="flex items-center gap-2.5 cursor-pointer">
                        <input type="radio" name="type" value={t.value} checked={type === t.value} onChange={() => setType(t.value)}
                          className="accent-indigo-500" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{t.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-2">Rating (optional)</label>
                  <StarRating value={rating} onChange={setRating} />
                </div>

                {/* Message */}
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1.5">Message *</label>
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    required
                    rows={4}
                    placeholder="Describe your feedback in detail…"
                    className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-400 resize-none"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1.5">Email (optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="For follow-up (not required)"
                    className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  />
                </div>

                {status === 'error' && (
                  <p className="text-xs text-red-500">{errorMsg}</p>
                )}

                <button type="submit" disabled={status === 'sending' || !message.trim()}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-sm font-semibold transition-colors">
                  {status === 'sending' ? 'Sending…' : 'Submit Feedback'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
