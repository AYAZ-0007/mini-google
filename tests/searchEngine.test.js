/**
 * Unit & Integration Tests for Core SearchEngine
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const { SearchEngine } = require('../src/services/searchEngine');

describe('SearchEngine Orchestrator', () => {
  const engine = new SearchEngine();

  describe('Initialization & Dataset', () => {
    it('should have loaded at least 25 websites into index', () => {
      const stats = engine.getStats();
      assert.ok(stats.totalWebsites >= 25, `Expected >= 25 websites, found ${stats.totalWebsites}`);
      assert.ok(stats.totalIndexedTokens > 100, `Expected rich index, found ${stats.totalIndexedTokens} tokens`);
    });
  });

  describe('Query Validation', () => {
    it('should reject empty search query', () => {
      const res = engine.search('');
      assert.strictEqual(res.success, false);
      assert.ok(res.error.includes('empty'));
    });

    it('should reject whitespace-only search query', () => {
      const res = engine.search('    ');
      assert.strictEqual(res.success, false);
      assert.ok(res.error.includes('empty'));
    });

    it('should reject null or undefined query', () => {
      const res = engine.search(null);
      assert.strictEqual(res.success, false);
    });
  });

  describe('Search Execution & Relevance', () => {
    it('should return matching results for "Stanford"', () => {
      const res = engine.search('Stanford');
      assert.strictEqual(res.success, true);
      assert.ok(res.totalResults > 0);
      assert.strictEqual(res.page, 1);
      assert.ok(res.results.length > 0);

      // Stanford University should be the #1 result
      const topResult = res.results[0];
      assert.ok(topResult.title.toLowerCase().includes('stanford'));
    });

    it('should order results in descending relevance score', () => {
      const res = engine.search('search engine');
      assert.strictEqual(res.success, true);
      assert.ok(res.results.length >= 2);

      for (let i = 0; i < res.results.length - 1; i++) {
        assert.ok(
          res.results[i].score >= res.results[i + 1].score,
          `Result at index ${i} score (${res.results[i].score}) should be >= index ${i + 1} (${res.results[i + 1].score})`
        );
      }
    });

    it('should record execution time in milliseconds', () => {
      const res = engine.search('linux');
      assert.strictEqual(res.success, true);
      assert.ok(typeof res.executionTimeMs === 'number');
      assert.ok(res.executionTimeMs >= 0);
    });
  });

  describe('Pagination', () => {
    it('should paginate results with default limit of 10', () => {
      // Find a broad query with many matches
      const res = engine.search('web', { page: 1, limit: 10 });
      assert.strictEqual(res.success, true);
      if (res.totalResults > 10) {
        assert.strictEqual(res.results.length, 10);
        assert.strictEqual(res.page, 1);
        assert.strictEqual(res.limit, 10);

        // Fetch page 2
        const page2 = engine.search('web', { page: 2, limit: 10 });
        assert.strictEqual(page2.page, 2);
        assert.ok(page2.results.length > 0);

        // Verify page 1 and page 2 have no overlapping IDs
        const ids1 = new Set(res.results.map(r => r.id));
        for (const item of page2.results) {
          assert.ok(!ids1.has(item.id), `Page 2 result ID ${item.id} should not be in Page 1`);
        }
      }
    });
  });

  describe('I\'m Feeling Lucky', () => {
    it('should return top result and targetUrl for "Yahoo"', () => {
      const lucky = engine.getLucky('Yahoo');
      assert.strictEqual(lucky.success, true);
      assert.ok(lucky.targetUrl);
      assert.ok(lucky.targetUrl.includes('yahoo.com'));
      assert.ok(lucky.topResult);
    });

    it('should return error if query has no matches', () => {
      const lucky = engine.getLucky('zyxwvutsrqp12345nonexistent');
      assert.strictEqual(lucky.success, false);
      assert.ok(lucky.error.includes('No results found'));
    });
  });
});

