import { computeFK } from '../analysis/index.js';

export function computeStats(text) {
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0);
  const wc = words.length;
  return {
    words: wc,
    letters: (text.match(/[a-zA-Z]/g) || []).length,
    characters: text.length,
    sentences: sentences.length,
    paragraphs: paragraphs.length,
    readingTime: Math.ceil(wc / 238) || 0,
    speakingTime: Math.ceil(wc / 130) || 0,
    fkGrade: computeFK(text),
  };
}

export function gradeLabel(grade) {
  if (grade <= 9)  return { label: 'Good',       color: 'text-green-600 dark:text-green-400' };
  if (grade <= 12) return { label: 'OK',          color: 'text-yellow-600 dark:text-yellow-400' };
  return             { label: 'Needs Work',  color: 'text-red-600 dark:text-red-400' };
}
