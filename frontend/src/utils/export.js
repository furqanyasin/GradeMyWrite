export function exportFile(text, ext) {
  let content = text;
  let mime = 'text/plain';
  if (ext === '.md') {
    mime = 'text/markdown';
  } else if (ext === '.html') {
    content = `<!DOCTYPE html>\n<html>\n<head><meta charset="UTF-8"><title>Export</title></head>\n<body>\n<p>${text.replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br>')}</p>\n</body>\n</html>`;
    mime = 'text/html';
  }
  const blob = new Blob([content], { type: mime });
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: 'document' + ext,
  });
  a.click();
  URL.revokeObjectURL(a.href);
}

export function importFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      let text = e.target.result;
      // Strip basic markdown syntax for .md files
      if (file.name.endsWith('.md')) {
        text = text
          .replace(/^#{1,6}\s+/gm, '')    // headings
          .replace(/\*\*(.+?)\*\*/g, '$1') // bold
          .replace(/\*(.+?)\*/g, '$1')     // italic
          .replace(/`(.+?)`/g, '$1')       // inline code
          .replace(/^\s*[-*+]\s+/gm, '')   // list items
          .replace(/^\s*\d+\.\s+/gm, '');  // ordered list
      }
      resolve(text.trim());
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}
