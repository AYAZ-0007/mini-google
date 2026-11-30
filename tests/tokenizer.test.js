/**
 * Unit Tests for Tokenizer Service
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  normalize,
  extractPhrases,
  tokenize,
  getTermFrequencies,
  isStopWord,
  STOP_WORDS
} = require('../src/services/tokenizer');

describe('Tokenizer Service', () => {
  describe('normalize()', () => {
    it('should convert mixed case to lowercase', () => {
      assert.strictEqual(normalize('STANFORD UNIVERSITY'), 'stanford university');
      assert.strictEqual(normalize('  NetScape Navigator  '), 'netscape navigator');
    });

    it('should handle non-string inputs safely', () => {
      assert.strictEqual(normalize(null), '');
      assert.strictEqual(normalize(undefined), '');
      assert.strictEqual(normalize(123), '');
    });
  });

  describe('extractPhrases()', () => {
    it('should extract quoted phrases and leave remaining words', () => {
      const input = 'stanford "computer science" larry';
      const result = extractPhrases(input);
      assert.deepStrictEqual(result.phrases, ['computer science']);
      assert.strictEqual(result.remainder, 'stanford larry');
    });

    it('should extract multiple quoted phrases', () => {
      const input = '"world wide web" and "tim berners-lee" cern';
      const result = extractPhrases(input);
      assert.deepStrictEqual(result.phrases, ['world wide web', 'tim berners-lee']);
      assert.strictEqual(result.remainder, 'and cern');
    });

    it('should handle queries without quotes', () => {
      const input = 'alta vista web search';
      const result = extractPhrases(input);
      assert.deepStrictEqual(result.phrases, []);
      assert.strictEqual(result.remainder, 'alta vista web search');
    });
  });

  describe('tokenize()', () => {
    it('should split on punctuation and symbols', () => {
      const text = 'W3C: HTML, XML, & CSS (Web Standards)';
      const tokens = tokenize(text);
      assert.ok(tokens.includes('w3c'));
      assert.ok(tokens.includes('html'));
      assert.ok(tokens.includes('xml'));
      assert.ok(tokens.includes('css'));
      assert.ok(tokens.includes('web'));
      assert.ok(tokens.includes('standards'));
    });

    it('should filter stop words when requested', () => {
      const text = 'the history of the world wide web at cern';
      const tokens = tokenize(text, { filterStopWords: true });
      assert.ok(!tokens.includes('the'));
      assert.ok(!tokens.includes('of'));
      assert.ok(!tokens.includes('at'));
      assert.ok(tokens.includes('history'));
      assert.ok(tokens.includes('cern'));
    });

    it('should fall back gracefully if query contains only stop words', () => {
      const text = 'the who';
      const tokens = tokenize(text, { filterStopWords: true });
      assert.ok(tokens.length > 0);
      assert.ok(tokens.includes('who') || tokens.includes('the'));
    });
  });

  describe('getTermFrequencies()', () => {
    it('should count frequency of each token accurately', () => {
      const tokens = ['search', 'engine', 'search', 'crawler', 'search'];
      const tf = getTermFrequencies(tokens);
      assert.strictEqual(tf.search, 3);
      assert.strictEqual(tf.engine, 1);
      assert.strictEqual(tf.crawler, 1);
    });
  });

  describe('isStopWord()', () => {
    it('should recognize common stop words', () => {
      assert.strictEqual(isStopWord('the'), true);
      assert.strictEqual(isStopWord('with'), true);
      assert.strictEqual(isStopWord('stanford'), false);
    });
  });
});

