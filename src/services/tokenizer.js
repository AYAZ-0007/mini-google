/**
 * Query and Document Tokenizer
 * Breaks down search queries and website text into clean, searchable tokens.
 */

// Common English words with low informational value in general search
const STOP_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'as', 'at', 'be', 'by',
  'for', 'from', 'how', 'in', 'is', 'it', 'of', 'on', 'or',
  'that', 'the', 'this', 'to', 'was', 'what', 'when', 'where',
  'who', 'will', 'with', 'www', 'com', 'org', 'edu', 'net'
]);

/**
 * Converts text to lower case and removes leading/trailing spaces.
 * @param {string} text
 * @returns {string}
 */
function normalize(text) {
  if (typeof text !== 'string') return '';
  return text.toLowerCase().trim();
}

/**
 * Extracts exact phrases enclosed in double quotes.
 * Example: 'stanford "computer science" larry' -> phrases: ['computer science'], remainder: 'stanford larry'
 * @param {string} text
 * @returns {{ phrases: string[], remainder: string }}
 */
function extractPhrases(text) {
  if (typeof text !== 'string') return { phrases: [], remainder: '' };

  const phrases = [];
  const phraseRegex = /"([^"]+)"/g;
  let match;

  while ((match = phraseRegex.exec(text)) !== null) {
    const phrase = normalize(match[1]);
    if (phrase.length > 0) {
      phrases.push(phrase);
    }
  }

  // Remove the quoted phrases from the remaining text and collapse extra spaces
  const remainder = text.replace(phraseRegex, ' ').replace(/\s+/g, ' ').trim();
  return { phrases, remainder };
}

/**
 * Splits text into individual word tokens.
 * Strips punctuation and non-alphanumeric characters.
 * @param {string} text - Raw input text
 * @param {object} [options]
 * @param {boolean} [options.filterStopWords=false] - Whether to strip stop words
 * @param {number} [options.minWordLength=2] - Minimum word length
 * @returns {string[]} Array of normalized tokens
 */
function tokenize(text, options = {}) {
  const { filterStopWords = false, minWordLength = 1 } = options;
  const clean = normalize(text);

  if (!clean) return [];

  // Split on any non-alphanumeric characters
  const rawTokens = clean.split(/[^a-z0-9]+/);

  const tokens = [];
  for (const token of rawTokens) {
    if (!token || token.length < minWordLength) {
      continue;
    }
    if (filterStopWords && STOP_WORDS.has(token)) {
      continue;
    }
    tokens.push(token);
  }

  // If filtering stop words stripped everything, fall back to preserving non-empty tokens
  if (filterStopWords && tokens.length === 0 && rawTokens.length > 0) {
    return rawTokens.filter(t => t.length >= minWordLength);
  }

  return tokens;
}

/**
 * Computes term frequencies for an array of tokens.
 * @param {string[]} tokens
 * @returns {Record<string, number>} Object mapping token to its count
 */
function getTermFrequencies(tokens) {
  const tf = {};
  if (!Array.isArray(tokens)) return tf;

  for (const token of tokens) {
    tf[token] = (tf[token] || 0) + 1;
  }
  return tf;
}

/**
 * Checks if a word is in the stop words set.
 * @param {string} word
 * @returns {boolean}
 */
function isStopWord(word) {
  return STOP_WORDS.has(normalize(word));
}

module.exports = {
  STOP_WORDS,
  normalize,
  extractPhrases,
  tokenize,
  getTermFrequencies,
  isStopWord
};
