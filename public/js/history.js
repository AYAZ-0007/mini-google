/**
 * Mini Google 1998 - Search History Manager
 * Persists recent search queries in browser localStorage.
 */

const HISTORY_STORAGE_KEY = 'mini_google_recent_searches';
const MAX_HISTORY_ITEMS = 12;

const HistoryManager = {
  /**
   * Safely retrieves search history from localStorage.
   * @returns {Array<{ query: string, timestamp: number, count?: number }>}
   */
  getHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('[HistoryManager] Failed to read from localStorage:', err);
      return [];
    }
  },

  /**
   * Adds or updates a search query in history.
   * @param {string} query
   * @param {number} [count]
   */
  addQuery(query, count = 0) {
    if (!query || typeof query !== 'string') return;
    const clean = query.trim();
    if (!clean) return;

    try {
      const history = this.getHistory();
      // Filter out duplicate entries (case-insensitive)
      const filtered = history.filter(item => item.query.toLowerCase() !== clean.toLowerCase());

      filtered.unshift({
        query: clean,
        timestamp: Date.now(),
        count: typeof count === 'number' ? count : 0
      });

      const truncated = filtered.slice(0, MAX_HISTORY_ITEMS);
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(truncated));
    } catch (err) {
      console.warn('[HistoryManager] Failed to save to localStorage:', err);
    }
  },

  /**
   * Clears all search history.
   */
  clear() {
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch (err) {
      console.warn('[HistoryManager] Failed to clear localStorage:', err);
    }
  },

  /**
   * Escapes HTML text to prevent XSS in history rendering.
   * @param {string} str
   * @returns {string}
   */
  escape(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Renders the recent search history into a specified container.
   * @param {HTMLElement} container
   * @param {Function} [onSelect] Callback when user clicks a query
   */
  render(container, onSelect) {
    if (!container) return;

    const history = this.getHistory();

    if (history.length === 0) {
      container.innerHTML = `
        <div class="history-header">
          <h3>Recent Searches</h3>
        </div>
        <div style="color: #666; font-style: italic;">No recent searches yet. Try searching for "Stanford", "Linux", or "Yahoo".</div>
      `;
      return;
    }

    let itemsHtml = '';
    for (const item of history) {
      const safeQuery = this.escape(item.query);
      const countLabel = typeof item.count === 'number' && item.count > 0
        ? `<span class="history-meta">(${item.count})</span>`
        : '';

      itemsHtml += `
        <li class="history-item">
          <a href="/results?q=${encodeURIComponent(item.query)}" data-query="${safeQuery}" class="history-query-link">${safeQuery}</a>
          ${countLabel}
        </li>
      `;
    }

    container.innerHTML = `
      <div class="history-header">
        <h3>Recent Searches (Saved locally)</h3>
        <button type="button" class="clear-btn" id="clearHistoryBtn" title="Clear local search history">Clear History</button>
      </div>
      <ul class="history-list">
        ${itemsHtml}
      </ul>
    `;

    // Attach clear handler
    const clearBtn = container.querySelector('#clearHistoryBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.clear();
        this.render(container, onSelect);
      });
    }

    // Attach click handlers if a custom callback is provided
    if (typeof onSelect === 'function') {
      const links = container.querySelectorAll('.history-query-link');
      links.forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const q = link.getAttribute('data-query');
          onSelect(q);
        });
      });
    }
  }
};

if (typeof window !== 'undefined') {
  window.HistoryManager = HistoryManager;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HistoryManager;
}

