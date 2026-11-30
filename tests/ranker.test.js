/**
 * Unit Tests for Ranking Algorithm & Snippet Generator
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const { scoreDocument, generateSnippet, WEIGHTS } = require('../src/services/ranker');

describe('Ranker Service', () => {
  const dummyDocA = {
    id: 101,
    title: 'Stanford Computer Science Department',
    url: 'https://cs.stanford.edu/',
    description: 'Home of computer science education and research at Stanford University in California.',
    keywords: ['stanford', 'computer science', 'academics'],
    pageRankScore: 9.0
  };

  const dummyDocB = {
    id: 102,
    title: 'General Cooking Recipes and Baking',
    url: 'https://www.recipes.com/',
    description: 'Learn how to bake bread, cook pasta, and prepare desserts.',
    keywords: ['cooking', 'baking', 'food'],
    pageRankScore: 5.0
  };

  describe('scoreDocument()', () => {
    it('should return score 0 when no query tokens match', () => {
      const result = scoreDocument(dummyDocB, ['quantum', 'cryptography']);
      assert.strictEqual(result.score, 0);
      assert.strictEqual(result.matchedTokens.length, 0);
    });

    it('should score title matches higher than description-only matches', () => {
      const titleMatchDoc = {
        id: 1,
        title: 'Python Programming Guide',
        url: 'https://example.com/guide',
        description: 'A comprehensive programming manual for beginners.',
        keywords: ['code'],
        pageRankScore: 5.0
      };

      const descMatchDoc = {
        id: 2,
        title: 'Technical Documentation Archive',
        url: 'https://example.com/docs',
        description: 'Includes a short guide to Python scripts.',
        keywords: ['code'],
        pageRankScore: 5.0
      };

      const scoreTitle = scoreDocument(titleMatchDoc, ['python']).score;
      const scoreDesc = scoreDocument(descMatchDoc, ['python']).score;

      assert.ok(scoreTitle > scoreDesc, `Title score (${scoreTitle}) should exceed description score (${scoreDesc})`);
    });

    it('should award exact phrase bonus when phrase appears contiguously', () => {
      const resultWithoutPhrase = scoreDocument(dummyDocA, ['computer', 'science'], [], 'computer science');
      const resultWithPhrase = scoreDocument(dummyDocA, ['computer', 'science'], ['computer science'], 'computer science');

      assert.ok(resultWithPhrase.breakdown.phraseBonus > 0, 'Phrase bonus should be awarded');
      assert.ok(resultWithPhrase.score >= resultWithoutPhrase.score);
    });

    it('should reward high PageRank authority documents with higher final score', () => {
      const lowAuthorityDoc = {
        ...dummyDocA,
        id: 103,
        pageRankScore: 2.0
      };

      const scoreHighPR = scoreDocument(dummyDocA, ['stanford']).score;
      const scoreLowPR = scoreDocument(lowAuthorityDoc, ['stanford']).score;

      assert.ok(scoreHighPR > scoreLowPR, 'High PageRank document should score higher than low PageRank document');
    });

    it('should award all-terms bonus when all query tokens match', () => {
      const result = scoreDocument(dummyDocA, ['stanford', 'computer'], [], 'stanford computer');
      assert.ok(result.breakdown.allTermsBonus > 0);
    });
  });

  describe('generateSnippet()', () => {
    it('should find the matching query word and wrap it in <b> tags', () => {
      const desc = 'Pioneering laboratory focusing on human computer interfaces and multimedia research.';
      const snippet = generateSnippet(desc, ['multimedia']);

      assert.ok(snippet.includes('<b>multimedia</b>'), 'Snippet should contain <b>multimedia</b>');
    });

    it('should escape dangerous HTML characters to prevent XSS', () => {
      const dangerousDesc = 'Warning: <script>alert("hack")</script> about computer systems.';
      const snippet = generateSnippet(dangerousDesc, ['computer']);

      assert.ok(!snippet.includes('<script>'), 'Snippet must not contain raw script tag');
      assert.ok(snippet.includes('&lt;script&gt;'), 'Snippet must escape HTML tags');
      assert.ok(snippet.includes('<b>computer</b>'), 'Snippet should highlight query term');
    });
  });
});

