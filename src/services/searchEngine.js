/**
 * Core Search Engine Orchestrator
 * Coordinates indexing, query parsing, candidate filtering, ranking, and pagination.
 */

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { tokenize, extractPhrases } = require('./tokenizer');
const { scoreDocument, generateSnippet } = require('./ranker');
const { validateQuery, validatePagination } = require('../utils/validator');

class SearchEngine {
  /**
   * @param {string} [dataPath] - Absolute or relative path to websites.json
   */
  constructor(dataPath) {
    this.dataPath = dataPath || path.join(__dirname, '../data/websites.json');
    this.websites = [];
    this.invertedIndex = new Map();
    this.categories = new Set();
    this.init();
  }

  /**
   * Loads the dataset and builds an inverted index in memory.
   */
  init() {
    try {
      const rawData = fs.readFileSync(this.dataPath, 'utf-8');
      this.websites = JSON.parse(rawData);
      this.buildInvertedIndex();
    } catch (err) {
      console.error(`[SearchEngine] Failed to load data from ${this.dataPath}:`, err.message);
      this.websites = [];
    }
  }

  /**
   * Re-reads dataset from disk and re-indexes.
   */
  reload() {
    this.init();
  }

  /**
   * Builds an inverted index mapping tokens to document IDs for high-speed candidate filtering.
   */
  buildInvertedIndex() {
    this.invertedIndex.clear();
    this.categories.clear();

    for (const doc of this.websites) {
      if (doc.category) {
        this.categories.add(doc.category);
      }

      // Collect all text zones for this document
      const fullText = [
        doc.title || '',
        doc.url || '',
        doc.description || '',
        Array.isArray(doc.keywords) ? doc.keywords.join(' ') : ''
      ].join(' ');

      const tokens = tokenize(fullText, { filterStopWords: false });
      for (const token of tokens) {
        if (!this.invertedIndex.has(token)) {
          this.invertedIndex.set(token, new Set());
        }
        this.invertedIndex.get(token).add(doc.id);
      }
    }
  }

  /**
   * Executes a ranked search query with pagination and execution timing.
   * @param {string} rawQuery - The user query string
   * @param {object} [options]
   * @param {number} [options.page=1]
   * @param {number} [options.limit=10]
   * @returns {object} Search response payload
   */
  search(rawQuery, options = {}) {
    const startTime = performance.now();

    // 1. Query validation
    const validation = validateQuery(rawQuery);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
        query: rawQuery || '',
        totalResults: 0,
        page: 1,
        limit: options.limit || 10,
        totalPages: 0,
        executionTimeMs: 0,
        results: []
      };
    }

    const cleanQuery = validation.query;

    // 2. Extract quoted phrases and individual word tokens
    const { phrases, remainder } = extractPhrases(cleanQuery);
    const queryTokens = tokenize(remainder, { filterStopWords: true });

    // Include tokens from phrases as well
    for (const p of phrases) {
      const pTokens = tokenize(p, { filterStopWords: false });
      for (const pt of pTokens) {
        if (!queryTokens.includes(pt)) {
          queryTokens.push(pt);
        }
      }
    }

    // 3. Find candidate documents
    // If we have inverted index hits, search among candidates; otherwise evaluate all
    const candidateDocIds = new Set();
    for (const token of queryTokens) {
      const docIds = this.invertedIndex.get(token);
      if (docIds) {
        for (const id of docIds) {
          candidateDocIds.add(id);
        }
      }
    }

    const candidateDocs = candidateDocIds.size > 0
      ? this.websites.filter(doc => candidateDocIds.has(doc.id))
      : this.websites;

    // 4. Score candidates
    const scoredDocs = [];
    for (const doc of candidateDocs) {
      const { score, matchedTokens } = scoreDocument(doc, queryTokens, phrases, cleanQuery);
      if (score > 0) {
        scoredDocs.push({
          doc,
          score,
          matchedTokens
        });
      }
    }

    // 5. Rank: sort by score descending; tiebreak by title alphabetically
    scoredDocs.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return (a.doc.title || '').localeCompare(b.doc.title || '');
    });

    const totalResults = scoredDocs.length;

    // 6. Pagination
    const pagination = validatePagination(options.page, options.limit, totalResults);
    const pageSlice = scoredDocs.slice(pagination.startIndex, pagination.endIndex);

    // 7. Format output items with highlighted snippets
    const results = pageSlice.map(item => ({
      id: item.doc.id,
      title: item.doc.title,
      url: item.doc.url,
      description: item.doc.description,
      snippet: generateSnippet(item.doc.description, item.matchedTokens),
      category: item.doc.category,
      score: item.score
    }));

    const endTime = performance.now();
    const executionTimeMs = Number((endTime - startTime).toFixed(4));

    return {
      success: true,
      query: cleanQuery,
      totalResults,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: pagination.totalPages,
      executionTimeMs,
      results
    };
  }

  /**
   * "I'm Feeling Lucky" - returns the single highest-scoring website.
   * @param {string} rawQuery
   * @returns {{ success: boolean, targetUrl?: string, topResult?: object, error?: string }}
   */
  getLucky(rawQuery) {
    const searchResponse = this.search(rawQuery, { page: 1, limit: 1 });

    if (!searchResponse.success) {
      return {
        success: false,
        error: searchResponse.error
      };
    }

    if (searchResponse.results.length === 0) {
      return {
        success: false,
        error: `No results found for "${searchResponse.query}".`
      };
    }

    const topResult = searchResponse.results[0];
    return {
      success: true,
      query: searchResponse.query,
      targetUrl: topResult.url,
      topResult
    };
  }

  /**
   * Returns statistics about the search index and dataset.
   * @returns {object} Stats metadata
   */
  getStats() {
    return {
      totalWebsites: this.websites.length,
      totalIndexedTokens: this.invertedIndex.size,
      categories: Array.from(this.categories),
      averagePageRank: this.websites.length > 0
        ? Number((this.websites.reduce((acc, d) => acc + (d.pageRankScore || 5.0), 0) / this.websites.length).toFixed(2))
        : 0
    };
  }

  /**
   * Returns all websites in the database.
   * @returns {Array} List of websites
   */
  getAllWebsites() {
    return [...this.websites];
  }
}

// Export singleton instance or class
const defaultEngine = new SearchEngine();

module.exports = {
  SearchEngine,
  defaultEngine
};

