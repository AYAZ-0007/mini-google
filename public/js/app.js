/**
 * Mini Google 1998 - Main Frontend Application Logic
 */

(function () {
  'use strict';

  // Helper to escape HTML in UI messages
  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Backend Health Check & Stats ---
  async function checkBackendHealth() {
    const statusEl = document.getElementById('systemStatusPill');
    if (!statusEl) return;

    try {
      const [healthRes, statsRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/stats')
      ]);

      if (healthRes.ok && statsRes.ok) {
        const statsData = await statsRes.json();
        const totalSites = statsData.stats ? statsData.stats.totalWebsites : 0;
        statusEl.className = 'system-status-pill';
        statusEl.textContent = `Backend: Online • ${totalSites} sites indexed • 1998 PageRank Active`;
      } else {
        throw new Error('Health check responded with non-200');
      }
    } catch (err) {
      statusEl.className = 'system-status-pill offline';
      statusEl.textContent = 'Backend: Offline (Check server connection)';
    }
  }

  // --- "I'm Feeling Lucky" Handler ---
  async function handleLucky(query) {
    const clean = (query || '').trim();
    if (!clean) {
      alert('Please enter a search query before clicking "I\'m Feeling Lucky".');
      return;
    }

    try {
      const res = await fetch(`/api/lucky?q=${encodeURIComponent(clean)}`);
      const data = await res.json();

      if (res.ok && data.success && data.targetUrl) {
        if (window.HistoryManager) {
          window.HistoryManager.addQuery(clean, 1);
        }
        window.location.href = data.targetUrl;
      } else {
        alert(data.error || `No results found for "${clean}". Try another query!`);
      }
    } catch (err) {
      alert('Failed to connect to search service. Please verify the server is running.');
    }
  }

  // --- Results Page Renderer ---
  async function loadSearchResults() {
    const resultsContainer = document.getElementById('resultsContainer');
    const statsBar = document.getElementById('statsBar');
    const paginationContainer = document.getElementById('paginationContainer');
    const searchInput = document.getElementById('resultsSearchInput');
    const bottomSearchInput = document.getElementById('bottomSearchInput');
    const resultsLimitInput = document.getElementById('resultsLimitInput');
    const bottomLimitInput = document.getElementById('bottomLimitInput');

    if (!resultsContainer) return;

    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q') || '';
    const page = parseInt(urlParams.get('page') || '1', 10);
    const limit = parseInt(urlParams.get('limit') || '10', 10);

    if (searchInput) searchInput.value = query;
    if (bottomSearchInput) bottomSearchInput.value = query;
    if (resultsLimitInput) resultsLimitInput.value = limit;
    if (bottomLimitInput) bottomLimitInput.value = limit;

    if (!query.trim()) {
      statsBar.innerHTML = '<b>Please enter a query to search.</b>';
      resultsContainer.innerHTML = `
        <div class="no-results-box">
          <p>You did not specify a search term. <a href="/">Return to home</a>.</p>
        </div>
      `;
      if (paginationContainer) paginationContainer.innerHTML = '';
      return;
    }

    resultsContainer.innerHTML = '<div class="loading-indicator">Searching index for <b>' + escapeHtml(query) + '</b>...</div>';

    try {
      const endpoint = `/api/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`;
      const res = await fetch(endpoint);
      const data = await res.json();

      if (!res.ok || !data.success) {
        statsBar.innerHTML = '<b>Search error occurred.</b>';
        resultsContainer.innerHTML = `
          <div class="alert-message">
            <strong>Error:</strong> ${escapeHtml(data.error || 'Failed to perform search.')}
          </div>
        `;
        if (paginationContainer) paginationContainer.innerHTML = '';
        return;
      }

      // Record query in history
      if (window.HistoryManager) {
        window.HistoryManager.addQuery(data.query, data.totalResults);
      }

      // Render stats bar
      const startNum = data.totalResults === 0 ? 0 : (data.page - 1) * data.limit + 1;
      const endNum = Math.min(data.page * data.limit, data.totalResults);
      const timeSec = (data.executionTimeMs / 1000).toFixed(4);

      statsBar.innerHTML = `
        Showing results <b>${startNum} - ${endNum}</b> of about <b>${data.totalResults}</b> for <b>${escapeHtml(data.query)}</b> (${timeSec} seconds)
      `;

      // Render results list
      if (data.results.length === 0) {
        resultsContainer.innerHTML = `
          <div class="no-results-box">
            <h2>Your search - <b>${escapeHtml(data.query)}</b> - did not match any documents.</h2>
            <p>Suggestions:</p>
            <ul>
              <li>Make sure all words are spelled correctly.</li>
              <li>Try different keywords.</li>
              <li>Try more general keywords (e.g. <i>"computer"</i>, <i>"search"</i>, <i>"stanford"</i>).</li>
              <li>Try fewer keywords.</li>
            </ul>
          </div>
        `;
        if (paginationContainer) paginationContainer.innerHTML = '';
        return;
      }

      let resultsHtml = '<ul class="results-list">';
      for (const item of data.results) {
        const safeTitle = escapeHtml(item.title);
        const safeUrl = escapeHtml(item.url);
        const safeCategory = escapeHtml(item.category || 'General');

        resultsHtml += `
          <li class="result-item">
            <a href="${safeUrl}" class="result-title" target="_blank" rel="noopener noreferrer">${safeTitle}</a>
            <div class="result-snippet">${item.snippet || ''}</div>
            <div class="result-url">
              <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a>
              <span class="result-category-badge">${safeCategory}</span>
              <span class="result-score-badge">Relevance Score: ${item.score}</span>
              <span class="result-meta-links">
                - <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Cached</a>
                - <a href="/results?q=${encodeURIComponent(item.category || item.title)}">Similar pages</a>
              </span>
            </div>
          </li>
        `;
      }
      resultsHtml += '</ul>';
      resultsContainer.innerHTML = resultsHtml;

      // Render 1998 "Gooooooogle" Pagination
      renderPagination(paginationContainer, data.query, data.page, data.totalPages, data.limit);

    } catch (err) {
      console.error('Fetch error:', err);
      statsBar.innerHTML = '<b>Network Error</b>';
      resultsContainer.innerHTML = `
        <div class="alert-message">
          <strong>Communication Error:</strong> Could not connect to search server. Ensure <code>npm start</code> is running.
        </div>
      `;
    }
  }

  // --- 1998 "Gooooooogle" Pagination Generator ---
  function renderPagination(container, query, currentPage, totalPages, limit) {
    if (!container || totalPages <= 1) {
      if (container) container.innerHTML = '';
      return;
    }

    const maxDisplayPages = Math.min(totalPages, 10);
    let oLettersHtml = '';

    // Color sequence for the 'o's
    const oColors = ['#ea3523', '#fbb016']; // red and yellow alternated

    for (let p = 1; p <= maxDisplayPages; p++) {
      const isActive = p === currentPage;
      const color = oColors[(p - 1) % oColors.length];
      const pageUrl = `/results?q=${encodeURIComponent(query)}&page=${p}&limit=${limit}`;

      if (isActive) {
        oLettersHtml += `
          <span class="page-o-link active" aria-current="page">
            <span class="page-o-letter" style="color: ${color};">o</span>
            <span class="page-o-number">${p}</span>
          </span>
        `;
      } else {
        oLettersHtml += `
          <a href="${pageUrl}" class="page-o-link" aria-label="Page ${p}">
            <span class="page-o-letter" style="color: ${color};">o</span>
            <span class="page-o-number">${p}</span>
          </a>
        `;
      }
    }

    // Previous & Next navigation buttons
    const prevDisabled = currentPage <= 1;
    const nextDisabled = currentPage >= totalPages;

    const prevUrl = `/results?q=${encodeURIComponent(query)}&page=${currentPage - 1}&limit=${limit}`;
    const nextUrl = `/results?q=${encodeURIComponent(query)}&page=${currentPage + 1}&limit=${limit}`;

    const prevHtml = prevDisabled
      ? '<span class="page-nav-btn disabled">&lt; Previous</span>'
      : `<a href="${prevUrl}" class="page-nav-btn">&lt; Previous</a>`;

    const nextHtml = nextDisabled
      ? '<span class="page-nav-btn disabled">Next &gt;</span>'
      : `<a href="${nextUrl}" class="page-nav-btn">Next &gt;</a>`;

    container.innerHTML = `
      <div class="gooooogle-logo" aria-hidden="true">
        <span class="logo-g1">G</span>${oLettersHtml}<span class="logo-g2">g</span><span class="logo-l">l</span><span class="logo-e">e</span>
      </div>
      <div class="pagination-controls">
        ${prevHtml}
        ${nextHtml}
      </div>
    `;
  }

  // --- Page Initialization ---
  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial backend health check
    checkBackendHealth();

    // 2. Home page setup
    const homeForm = document.getElementById('homeSearchForm');
    const homeInput = document.getElementById('homeSearchInput');
    const homeLuckyBtn = document.getElementById('homeLuckyBtn');
    const historyContainer = document.getElementById('recentHistoryContainer');

    if (homeForm && homeInput) {
      homeInput.focus();

      // Keyboard shortcut: Escape to clear
      homeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') homeInput.value = '';
      });

      // Render recent history
      if (window.HistoryManager && historyContainer) {
        window.HistoryManager.render(historyContainer, (selectedQuery) => {
          homeInput.value = selectedQuery;
          homeForm.submit();
        });
      }

      // "I'm Feeling Lucky" button on Home
      if (homeLuckyBtn) {
        homeLuckyBtn.addEventListener('click', (e) => {
          e.preventDefault();
          handleLucky(homeInput.value);
        });
      }
    }

    // 3. Results page setup
    const resultsContainer = document.getElementById('resultsContainer');
    if (resultsContainer) {
      loadSearchResults();

      // Top search form on results page
      const resultsForm = document.getElementById('resultsSearchForm');
      const resultsLuckyBtn = document.getElementById('resultsLuckyBtn');
      const resultsInput = document.getElementById('resultsSearchInput');

      if (resultsLuckyBtn && resultsInput) {
        resultsLuckyBtn.addEventListener('click', (e) => {
          e.preventDefault();
          handleLucky(resultsInput.value);
        });
      }

      // Bottom search form on results page
      const bottomLuckyBtn = document.getElementById('bottomLuckyBtn');
      const bottomInput = document.getElementById('bottomSearchInput');
      if (bottomLuckyBtn && bottomInput) {
        bottomLuckyBtn.addEventListener('click', (e) => {
          e.preventDefault();
          handleLucky(bottomInput.value);
        });
      }
    }
  });

})();
