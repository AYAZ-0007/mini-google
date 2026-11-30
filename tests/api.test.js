/**
 * Integration Tests for REST API Endpoints
 * Tests Express application routes in-memory with zero network socket dependency.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { Socket } = require('node:net');
const app = require('../src/server');

/**
 * Dispatches an in-memory HTTP request directly through the Express app.
 * @param {string} url - Request URL with query parameters
 * @param {object} [options]
 * @param {string} [options.method='GET']
 * @param {object} [options.headers={}]
 * @returns {Promise<{ statusCode: number, headers: object, text: string, json: any }>}
 */
function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    try {
      const socket = new Socket();
      const req = new http.IncomingMessage(socket);
      req.method = options.method || 'GET';
      req.url = url;
      req.headers = Object.assign({ host: 'localhost' }, options.headers || {});

      const res = new http.ServerResponse(req);
      let rawOutput = '';

      res.write = (chunk) => {
        rawOutput += chunk;
        return true;
      };

      res.end = (chunk) => {
        if (chunk) rawOutput += chunk;
        let jsonData = null;
        try {
          jsonData = JSON.parse(rawOutput);
        } catch {
          // not JSON, ignore
        }

        resolve({
          statusCode: res.statusCode,
          headers: res.getHeaders(),
          text: rawOutput,
          json: jsonData
        });
      };

      app.handle(req, res);
    } catch (err) {
      reject(err);
    }
  });
}

describe('REST API Endpoints', () => {
  describe('GET /api/health', () => {
    it('should return 200 OK and health status', async () => {
      const res = await request('/api/health');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.status, 'ok');
      assert.ok(typeof res.json.uptime === 'number');
      assert.ok(res.json.service.includes('Mini Google 1998'));
    });
  });

  describe('GET /api/stats', () => {
    it('should return search engine dataset statistics', async () => {
      const res = await request('/api/stats');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.status, 'ok');
      assert.ok(res.json.stats.totalWebsites >= 25);
      assert.ok(res.json.stats.totalIndexedTokens > 50);
      assert.ok(Array.isArray(res.json.stats.categories));
    });
  });

  describe('GET /api/search', () => {
    it('should return 200 and search results for valid query', async () => {
      const res = await request('/api/search?q=stanford');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, true);
      assert.strictEqual(res.json.query, 'stanford');
      assert.ok(res.json.totalResults > 0);
      assert.ok(Array.isArray(res.json.results));
      assert.ok(res.json.results[0].title.toLowerCase().includes('stanford'));
      assert.ok(res.json.results[0].snippet.toLowerCase().includes('<b>stanford</b>'));
    });

    it('should return 400 Bad Request when query parameter is missing', async () => {
      const res = await request('/api/search');
      assert.strictEqual(res.statusCode, 400);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, false);
      assert.ok(res.json.error.includes('required'));
    });

    it('should return 400 Bad Request when query is empty string', async () => {
      const res = await request('/api/search?q=');
      assert.strictEqual(res.statusCode, 400);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, false);
      assert.ok(res.json.error.includes('empty'));
    });

    it('should support pagination parameters (page & limit)', async () => {
      const res = await request('/api/search?q=web&page=1&limit=5');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.page, 1);
      assert.strictEqual(res.json.limit, 5);
      assert.ok(res.json.results.length <= 5);
    });
  });

  describe('GET /api/lucky', () => {
    it('should return top result info in JSON by default', async () => {
      const res = await request('/api/lucky?q=nasa');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.targetUrl);
      assert.ok(res.json.targetUrl.includes('nasa.gov'));
    });

    it('should redirect with 302 when redirect=true is specified', async () => {
      const res = await request('/api/lucky?q=apple&redirect=true');
      assert.strictEqual(res.statusCode, 302);
      assert.ok(res.headers.location);
      assert.ok(res.headers.location.includes('apple.com'));
    });

    it('should return 404 when query matches no websites', async () => {
      const res = await request('/api/lucky?q=qwertyuiopasdfghjklzxcvbnm12345');
      assert.strictEqual(res.statusCode, 404);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, false);
    });
  });

  describe('GET /api/websites', () => {
    it('should return list of all indexed websites', async () => {
      const res = await request('/api/websites');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.strictEqual(res.json.status, 'ok');
      assert.ok(res.json.total >= 25);
      assert.ok(Array.isArray(res.json.websites));
    });
  });

  describe('GET /api/suggest', () => {
    it('should provide suggestions for matching prefixes', async () => {
      const res = await request('/api/suggest?q=sta');
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.json);
      assert.ok(Array.isArray(res.json.suggestions));
    });
  });

  describe('Undefined Routes (404 Handling)', () => {
    it('should return JSON 404 for undefined /api routes', async () => {
      const res = await request('/api/unknown-endpoint');
      assert.strictEqual(res.statusCode, 404);
      assert.ok(res.json);
      assert.strictEqual(res.json.success, false);
      assert.ok(res.json.error.includes('not found'));
    });

    it('should return HTML 404 for undefined page routes', async () => {
      const res = await request('/not-a-real-page');
      assert.strictEqual(res.statusCode, 404);
      assert.ok(res.text.includes('404.'));
      assert.ok(res.text.includes("That's an error."));
    });
  });
});
