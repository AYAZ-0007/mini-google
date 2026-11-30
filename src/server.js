/**
 * Mini Google 1998 Server
 * Main application entry point serving static retro frontend and REST search API.
 */

const express = require('express');
const path = require('path');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets from public/
const publicDir = path.join(__dirname, '../public');
app.use(express.static(publicDir));

// Mount REST API endpoints
app.use('/api', apiRoutes);

// Explicit routes for search pages
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/results', (req, res) => {
  res.sendFile(path.join(publicDir, 'results.html'));
});

// Custom 404 handler for undefined API routes or pages
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      success: false,
      error: `Endpoint not found: ${req.method} ${req.originalUrl}`
    });
  }

  res.status(404).send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>404 Not Found - Mini Google 1998</title>
      <link rel="stylesheet" href="/css/style.css">
    </head>
    <body style="text-align: center; margin-top: 50px;">
      <h1><b>404.</b> <font color="#cc0000">That's an error.</font></h1>
      <p>The requested URL <code>${req.originalUrl}</code> was not found on this server.</p>
      <p><a href="/">Return to Google! Beta Home</a></p>
      <hr width="500">
      <small>Copyright &copy;1998 Google Inc.</small>
    </body>
    </html>
  `);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[ServerError]', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: err.message
  });
});

// Start server if executed directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`  Mini Google 1998 Beta Server Running!  `);
    console.log(`  URL: http://localhost:${PORT}          `);
    console.log(`  API: http://localhost:${PORT}/api/search`);
    console.log(`=========================================`);
  });
}

module.exports = app;

