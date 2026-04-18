const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => HTML_ENTITIES[c]);

function toMarkdown(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .join('\n\n') + '\n';
}

function toHtml(text) {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `    <p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GradeMyWrite Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
           max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.7; color: #111; }
    p { margin: 0 0 1rem; }
  </style>
</head>
<body>
${paragraphs}
</body>
</html>
`;
}

export function exportFile(text, ext) {
  let content = text;
  let mime = 'text/plain';
  if (ext === '.md') {
    content = toMarkdown(text);
    mime = 'text/markdown';
  } else if (ext === '.html') {
    content = toHtml(text);
    mime = 'text/html';
  }
  try {
    const blob = new Blob([content], { type: mime });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: 'document' + ext,
    });
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (e) {
    console.error('Export failed:', e);
    alert('Could not export the file.');
  }
}

async function importDocx(file) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  const arrayBuffer = await file.arrayBuffer();
  const { value } = await mammoth.extractRawText({ arrayBuffer });
  return value.trim();
}

export function importFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) return importDocx(file);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      let text = e.target.result;
      if (name.endsWith('.md')) {
        text = text
          .replace(/^#{1,6}\s+/gm, '')
          .replace(/\*\*(.+?)\*\*/g, '$1')
          .replace(/\*(.+?)\*/g, '$1')
          .replace(/`(.+?)`/g, '$1')
          .replace(/^\s*[-*+]\s+/gm, '')
          .replace(/^\s*\d+\.\s+/gm, '');
      }
      resolve(text.trim());
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}
