/**
 * Relevance Scoring and Ranking Engine
 * Inspired by Google's original 1998 PageRank and information retrieval principles.
 */

const { tokenize, extractPhrases } = require('./tokenizer');
const { safeHighlight } = require('../utils/validator');

// Field weights representing document zones
const WEIGHTS = {
  TITLE: 15.0,          // Matches in page title are extremely indicative
  URL: 12.0,            // Matches in domain or path
  KEYWORD: 8.0,         // Explicit meta keywords
  DESCRIPTION: 3.0,     // Body description term frequency
  EXACT_PHRASE_TITLE: 30.0,
  EXACT_PHRASE_BODY: 15.0,
  ALL_TERMS_BONUS: 10.0 // Bonus if all query terms are present in document
};

/**
 * Scores a single document against a parsed query.
 * @param {object} doc - Document from dataset
 * @param {string[]} queryTokens - Array of search words
 * @param {string[]} phrases - Exact phrases to match
 * @param {string} rawCleanQuery - Cleaned complete query string
 * @returns {{ score: number, matchedTokens: string[], breakdown: object }}
 */
function scoreDocument(doc, queryTokens, phrases = [], rawCleanQuery = '') {
  if (!doc || !queryTokens || queryTokens.length === 0) {
    return { score: 0, matchedTokens: [], breakdown: {} };
  }

  const titleLower = (doc.title || '').toLowerCase();
  const urlLower = (doc.url || '').toLowerCase();
  const descLower = (doc.description || '').toLowerCase();
  const keywordsLower = Array.isArray(doc.keywords)
    ? doc.keywords.map(k => String(k).toLowerCase())
    : [];

  let contentScore = 0;
  const matchedTokensSet = new Set();
  const breakdown = {
    titleScore: 0,
    urlScore: 0,
    keywordScore: 0,
    descriptionScore: 0,
    phraseBonus: 0,
    allTermsBonus: 0,
    pageRankMultiplier: 1.0
  };

  // 1. Token-level matching across fields
  for (const token of queryTokens) {
    let tokenMatched = false;

    // Title match
    if (titleLower.includes(token)) {
      breakdown.titleScore += WEIGHTS.TITLE;
      // Extra boost if title starts with the token
      if (titleLower.startsWith(token)) {
        breakdown.titleScore += 5.0;
      }
      tokenMatched = true;
    }

    // URL match
    if (urlLower.includes(token)) {
      breakdown.urlScore += WEIGHTS.URL;
      tokenMatched = true;
    }

    // Keywords match
    const keywordMatch = keywordsLower.some(k => k.includes(token));
    if (keywordMatch) {
      breakdown.keywordScore += WEIGHTS.KEYWORD;
      tokenMatched = true;
    }

    // Description match (with term frequency cap to prevent keyword stuffing)
    if (descLower.includes(token)) {
      const occurrences = (descLower.match(new RegExp(token, 'g')) || []).length;
      const tfCapped = Math.min(occurrences, 4);
      breakdown.descriptionScore += WEIGHTS.DESCRIPTION * tfCapped;
      tokenMatched = true;
    }

    if (tokenMatched) {
      matchedTokensSet.add(token);
    }
  }

  // 2. Exact phrase bonus (both explicit quoted phrases and the full raw query)
  const phrasesToCheck = [...phrases];
  if (queryTokens.length > 1 && rawCleanQuery && !phrasesToCheck.includes(rawCleanQuery)) {
    phrasesToCheck.push(rawCleanQuery);
  }

  for (const phrase of phrasesToCheck) {
    const p = phrase.toLowerCase().trim();
    if (!p) continue;

    if (titleLower.includes(p)) {
      breakdown.phraseBonus += WEIGHTS.EXACT_PHRASE_TITLE;
    }
    if (descLower.includes(p)) {
      breakdown.phraseBonus += WEIGHTS.EXACT_PHRASE_BODY;
    }
  }

  // 3. Completeness bonus: Did the document contain all query tokens?
  if (queryTokens.length > 1 && matchedTokensSet.size === queryTokens.length) {
    breakdown.allTermsBonus += WEIGHTS.ALL_TERMS_BONUS;
  }

  // Calculate base score from content
  contentScore = breakdown.titleScore +
    breakdown.urlScore +
    breakdown.keywordScore +
    breakdown.descriptionScore +
    breakdown.phraseBonus +
    breakdown.allTermsBonus;

  // If no tokens matched at all, the document is not relevant
  if (matchedTokensSet.size === 0 || contentScore === 0) {
    return { score: 0, matchedTokens: [], breakdown };
  }

  // 4. PageRank Authority factor (1998 classic feature)
  // Base PageRank defaults to 5.0 if not provided
  const pageRank = typeof doc.pageRankScore === 'number' ? doc.pageRankScore : 5.0;
  // Multiplier scales from 1.05 to ~1.8
  const prMultiplier = 1.0 + (pageRank * 0.08);
  breakdown.pageRankMultiplier = Number(prMultiplier.toFixed(3));

  const finalScore = Number((contentScore * prMultiplier).toFixed(2));

  return {
    score: finalScore,
    matchedTokens: Array.from(matchedTokensSet),
    breakdown
  };
}

/**
 * Extracts a contextual snippet from description highlighting matching terms.
 * @param {string} description - The website description
 * @param {string[]} matchedTokens - Tokens found in the document
 * @param {number} [maxLength=180] - Maximum snippet length
 * @returns {string} Safe HTML string with <b> highlighted terms
 */
function generateSnippet(description, matchedTokens, maxLength = 180) {
  if (!description) return '';
  if (!matchedTokens || matchedTokens.length === 0) {
    const rawExcerpt = description.length > maxLength
      ? description.slice(0, maxLength) + '...'
      : description;
    return safeHighlight(rawExcerpt, []);
  }

  const descLower = description.toLowerCase();
  let firstIndex = -1;

  // Find the earliest occurrence of any matched token
  for (const token of matchedTokens) {
    const idx = descLower.indexOf(token.toLowerCase());
    if (idx !== -1 && (firstIndex === -1 || idx < firstIndex)) {
      firstIndex = idx;
    }
  }

  if (firstIndex === -1) {
    const rawExcerpt = description.length > maxLength
      ? description.slice(0, maxLength) + '...'
      : description;
    return safeHighlight(rawExcerpt, matchedTokens);
  }

  // Create a surrounding window around the first match
  const start = Math.max(0, firstIndex - 40);
  const end = Math.min(description.length, start + maxLength);

  let snippet = description.slice(start, end);
  if (start > 0) {
    snippet = '...' + snippet;
  }
  if (end < description.length) {
    snippet = snippet + '...';
  }

  return safeHighlight(snippet, matchedTokens);
}

module.exports = {
  WEIGHTS,
  scoreDocument,
  generateSnippet
};

