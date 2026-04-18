import { useEffect, useRef } from 'react';
import { buildHighlightedHTML } from '../utils/highlight.js';
import { getCaretPosition, setCaretPosition, getTextFromEditor } from '../utils/cursor.js';

export default function Editor({ text, issues, mode, visibility, onTextChange, onMarkClick, onWordDoubleClick }) {
  const ref = useRef(null);
  const isComposing = useRef(false);

  // Sync innerHTML on state changes (but not while user is typing)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const caretPos = document.activeElement === el ? getCaretPosition(el) : null;
    const newHTML = mode === 'write'
      ? text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>')
      : buildHighlightedHTML(text, issues, visibility);

    if (el.innerHTML !== newHTML) {
      el.innerHTML = newHTML;
      if (caretPos !== null) {
        try { setCaretPosition(el, caretPos); } catch {}
      }
    }
  }, [text, issues, mode, visibility]);

  function handleInput() {
    if (isComposing.current) return;
    const el = ref.current;
    if (!el) return;
    onTextChange(getTextFromEditor(el));
  }

  function handleClick(e) {
    const mark = e.target.closest('mark[data-type]');
    if (!mark) return;
    const rect = mark.getBoundingClientRect();
    onMarkClick({
      type: mark.dataset.type,
      word: mark.dataset.word,
      phrase: mark.dataset.phrase,
      suggestion: mark.dataset.suggestion,
      count: mark.dataset.count ? +mark.dataset.count : undefined,
      sentenceText: mark.textContent,
      pos: { x: rect.left + rect.width / 2, y: rect.bottom },
    });
  }

  function handlePaste(e) {
    // Sanitize rich-text paste to plain text so no styles/images enter the DOM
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

  function handleDoubleClick(e) {
    if (!onWordDoubleClick) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const word = sel.toString().trim();
    if (!word || word.includes(' ')) return;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    // Get sentence context
    const el = ref.current;
    const fullText = el ? getTextFromEditor(el) : '';
    const sentenceMatch = fullText.match(/[^.!?]*[.!?]+|[^.!?]+$/g) || [];
    const context = sentenceMatch.find(s => s.toLowerCase().includes(word.toLowerCase())) || '';
    onWordDoubleClick({ word, context, pos: { x: rect.left + rect.width / 2, y: rect.bottom } });
  }

  return (
    <div
      ref={ref}
      id="editor-area"
      contentEditable
      suppressContentEditableWarning
      data-placeholder="Start writing here…"
      onInput={handleInput}
      onCompositionStart={() => { isComposing.current = true; }}
      onCompositionEnd={() => { isComposing.current = false; handleInput(); }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onPaste={handlePaste}
      className="text-gray-900 dark:text-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-inset rounded"
      spellCheck
      role="textbox"
      aria-multiline="true"
      aria-label="Writing editor"
    />
  );
}
