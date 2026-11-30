/**
 * Query and Input Validator Utility
 * Provides validation, sanitization, and XSS prevention for Mini Google 1998.
 */

/**
 * Escapes unsafe HTML characters to prevent XSS.
 * @param {string} str - Raw input string
 * @returns {string} Sanitized string with HTML entities
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Validates and cleans a user's raw search query.
 * @param {any} rawQuery - The query input from user or query string
 * @returns {{ isValid: boolean, error: string | null, query: string }}
 */
function validateQuery(rawQuery) {
  if (rawQuery === undefined || rawQuery === null) {
    return {
      isValid: false,
      error: 'Query parameter "q" is required.',
      query: ''
    };
  }

  const queryString = String(rawQuery).trim();

  if (queryString.length === 0) {
    return {
      isValid: false,
      error: 'Search query cannot be empty.',
      query: ''
    };
  }

  if (queryString.length > 256) {
    return {
      isValid: false,
      error: 'Search query exceeds maximum limit of 256 characters.',
      query: queryString.slice(0, 256)
    };
  }

  // Remove non-printable control characters (ASCII 0-31 except tab/newline)
  const sanitized = queryString.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  return {
    isValid: true,
    error: null,
    query: sanitized
  };
}

/**
 * Validates and normalizes pagination parameters.
 * @param {any} pageParam - Page number from request
 * @param {any} limitParam - Results per page from request
 * @param {number} totalResults - Total count of matched results
 * @returns {{ page: number, limit: number, totalPages: number, startIndex: number, endIndex: number }}
 */
function validatePagination(pageParam, limitParam, totalResults) {
  const parsedPage = parseInt(pageParam, 10);
  const parsedLimit = parseInt(limitParam, 10);

  const limit = (!isNaN(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 50) ? parsedLimit : 10;
  const totalPages = Math.max(1, Math.ceil(totalResults / limit));

  let page = 1;
  if (!isNaN(parsedPage) && parsedPage >= 1) {
    page = parsedPage;
  }

  const startIndex = (page - 1) * limit;
  const endIndex = Math.min(startIndex + limit, totalResults);

  return {
    page,
    limit,
    totalPages,
    startIndex,
    endIndex
  };
}

/**
 * Escapes regex special characters.
 * @param {string} str
 * @returns {string}
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlights matching tokens in a text snippet.
 * HTML-escapes original text first to guarantee zero injection,
 * then surrounds matches with <b>...</b> tags.
 * @param {string} text - Raw text to display
 * @param {string[]} tokens - Normalized words/phrases to highlight
 * @returns {string} Safe HTML with bolded matching terms
 */
function safeHighlight(text, tokens) {
  if (!text) return '';
  const safeText = escapeHtml(text);
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return safeText;
  }

  // Filter out very short or empty tokens
  const validTokens = tokens
    .map(t => String(t).trim().toLowerCase())
    .filter(t => t.length >= 2);

  if (validTokens.length === 0) {
    return safeText;
  }

  // Sort tokens by descending length so longer phrases are matched first
  validTokens.sort((a, b) => b.length - a.length);

  const pattern = validTokens.map(escapeRegex).join('|');
  if (!pattern) return safeText;

  // Match case-insensitively on words
  const regex = new RegExp(`(${pattern})`, 'gi');
  return safeText.replace(regex, '<b>$1</b>');
}

module.exports = {
  escapeHtml,
  validateQuery,
  validatePagination,
  escapeRegex,
  safeHighlight
};

