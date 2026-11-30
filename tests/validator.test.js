/**
 * Unit Tests for Validator & Sanitizer Utilities
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  escapeHtml,
  validateQuery,
  validatePagination,
  safeHighlight
} = require('../src/utils/validator');

describe('Validator Utilities', () => {
  describe('escapeHtml()', () => {
    it('should escape &, <, >, ", and \'', () => {
      const raw = '<script>alert("XSS & attack")</script>\'test\'';
      const escaped = escapeHtml(raw);
      assert.strictEqual(
        escaped,
        '&lt;script&gt;alert(&quot;XSS &amp; attack&quot;)&lt;/script&gt;&#039;test&#039;'
      );
    });

    it('should handle non-string inputs safely', () => {
      assert.strictEqual(escapeHtml(null), '');
      assert.strictEqual(escapeHtml(undefined), '');
      assert.strictEqual(escapeHtml(123), '');
    });
  });

  describe('validateQuery()', () => {
    it('should reject empty or missing query', () => {
      assert.strictEqual(validateQuery(null).isValid, false);
      assert.strictEqual(validateQuery(undefined).isValid, false);
      assert.strictEqual(validateQuery('').isValid, false);
      assert.strictEqual(validateQuery('   ').isValid, false);
    });

    it('should accept valid query strings', () => {
      const res = validateQuery('stanford university');
      assert.strictEqual(res.isValid, true);
      assert.strictEqual(res.query, 'stanford university');
      assert.strictEqual(res.error, null);
    });

    it('should enforce 256 character length constraint', () => {
      const longQuery = 'a'.repeat(300);
      const res = validateQuery(longQuery);
      assert.strictEqual(res.isValid, false);
      assert.ok(res.error.includes('256'));
    });
  });

  describe('validatePagination()', () => {
    it('should default to page 1 and limit 10', () => {
      const res = validatePagination(undefined, undefined, 25);
      assert.strictEqual(res.page, 1);
      assert.strictEqual(res.limit, 10);
      assert.strictEqual(res.totalPages, 3);
      assert.strictEqual(res.startIndex, 0);
      assert.strictEqual(res.endIndex, 10);
    });

    it('should correctly slice for page 2 with custom limit', () => {
      const res = validatePagination(2, 5, 25);
      assert.strictEqual(res.page, 2);
      assert.strictEqual(res.limit, 5);
      assert.strictEqual(res.totalPages, 5);
      assert.strictEqual(res.startIndex, 5);
      assert.strictEqual(res.endIndex, 10);
    });
  });

  describe('safeHighlight()', () => {
    it('should highlight matched query tokens in <b> tags', () => {
      const text = 'Welcome to Stanford University in Silicon Valley';
      const highlighted = safeHighlight(text, ['stanford', 'valley']);
      assert.ok(highlighted.includes('<b>Stanford</b>'));
      assert.ok(highlighted.includes('<b>Valley</b>'));
    });

    it('should escape dangerous tags in original text while highlighting', () => {
      const malicious = '<img src=x onerror=alert(1)> Stanford computer';
      const highlighted = safeHighlight(malicious, ['stanford']);
      assert.ok(!highlighted.includes('<img'));
      assert.ok(highlighted.includes('&lt;img'));
      assert.ok(highlighted.includes('<b>Stanford</b>'));
    });
  });
});

