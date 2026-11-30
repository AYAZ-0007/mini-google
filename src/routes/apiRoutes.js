/**
 * REST API Routes for Mini Google 1998
 */

const express = require('express');
const router = express.Router();
const { defaultEngine } = require('../services/searchEngine');

/**
 * GET /api/search
 * Main search endpoint supporting ranking and pagination.
 */
router.get('/search', (req, res) => {
  const query = req.query.q;
  const page = req.query.page;
  const limit = req.query.limit;

  const result = defaultEngine.search(query, { page, limit });

  if (!result.success) {
    return res.status(400).json(result);
  }

  return res.json(result);
});

/**
 * GET /api/lucky
 * "I'm Feeling Lucky" - returns or redirects to top-ranked result.
 */
router.get('/lucky', (req, res) => {
  const query = req.query.q;
  const shouldRedirect = req.query.redirect === 'true' || req.query.redirect === '1';

  const luckyResult = defaultEngine.getLucky(query);

  if (!luckyResult.success) {
    const statusCode = luckyResult.error && luckyResult.error.includes('required') ? 400 : 404;
    return res.status(statusCode).json(luckyResult);
  }

  if (shouldRedirect && luckyResult.targetUrl) {
    return res.redirect(302, luckyResult.targetUrl);
  }

  return res.json(luckyResult);
});

/**
 * GET /api/stats
 * Search engine and dataset statistics.
 */
router.get('/stats', (req, res) => {
  const stats = defaultEngine.getStats();
  return res.json({
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    stats
  });
});

/**
 * GET /api/health
 * Backend health check endpoint.
 */
router.get('/health', (req, res) => {
  return res.json({
    status: 'ok',
    service: 'Mini Google 1998 Search Engine',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    memoryUsageMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100
  });
});

/**
 * GET /api/websites
 * Returns all indexed websites in the database.
 */
router.get('/websites', (req, res) => {
  const sites = defaultEngine.getAllWebsites();
  return res.json({
    status: 'ok',
    total: sites.length,
    websites: sites
  });
});

/**
 * GET /api/suggest
 * Provides search suggestions based on indexed tokens.
 */
router.get('/suggest', (req, res) => {
  const prefix = (req.query.q || '').toLowerCase().trim();
  if (!prefix || prefix.length < 2) {
    return res.json({ suggestions: [] });
  }

  const suggestions = [];
  for (const token of defaultEngine.invertedIndex.keys()) {
    if (token.startsWith(prefix) && token !== prefix) {
      suggestions.push(token);
      if (suggestions.length >= 8) break;
    }
  }

  return res.json({ query: prefix, suggestions });
});

module.exports = router;

