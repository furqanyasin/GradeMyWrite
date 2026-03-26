export function getCaretPosition(el) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return 0;
  const range = sel.getRangeAt(0);
  const pre = range.cloneRange();
  pre.selectNodeContents(el);
  pre.setEnd(range.startContainer, range.startOffset);
  return pre.toString().length;
}

export function setCaretPosition(el, pos) {
  const sel = window.getSelection();
  if (!sel) return;
  const stack = [el];
  let charCount = 0, found = false;
  while (stack.length && !found) {
    const node = stack.pop();
    if (node.nodeType === 3) {
      const next = charCount + node.length;
      if (pos <= next) {
        const r = document.createRange();
        r.setStart(node, pos - charCount);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        found = true;
      }
      charCount = next;
    } else {
      [...node.childNodes].reverse().forEach(c => stack.push(c));
    }
  }
}

export function getTextFromEditor(el) {
  let text = '';
  const walk = node => {
    if (node.nodeType === 3) text += node.nodeValue;
    else if (node.nodeName === 'BR') text += '\n';
    else {
      node.childNodes.forEach(walk);
      if (['P','DIV'].includes(node.nodeName) && node !== el) text += '\n';
    }
  };
  walk(el);
  return text;
}
