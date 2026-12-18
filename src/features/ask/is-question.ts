const QUESTION_START = /^(how|what|when|where|is|are|will|should|can|which|why)$/i;

/**
 * True when a search-box entry reads as a question: it ends with '?', or it starts with a question
 * word, has at least 3 words and its second word is not capitalised ("Will Rogers State Beach" is a
 * place; "will it be big tomorrow" is a question). All-caps text skips the capital check.
 */
export const looksLikeQuestion = (text: string): boolean => {
  const t = text.trim();
  if (!t) return false;
  if (t.endsWith('?')) return true;
  const words = t.split(/\s+/);
  if (words.length < 3 || !QUESTION_START.test(words[0])) return false;
  const properNoun = /^[A-Z]/.test(words[1]) && words[1] !== 'I' && t !== t.toUpperCase();
  return !properNoun;
};
