# Mini Google 1998

A faithful, full-stack recreation of Google's iconic 1998 beta search engine. Built with Vanilla JavaScript, HTML5, CSS3, Node.js, and Express, featuring a custom information-retrieval ranking engine inspired by Sergey Brin and Larry Page's original 1998 PageRank research.

![Google 1998 Beta Recreation](https://img.shields.io/badge/Google-1998%20Beta-4285F4?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-49%20Passed-brightgreen?style=flat-square)
![Node](https://img.shields.io/badge/Node.js-v20%2B-green?style=flat-square)
![Framework](https://img.shields.io/badge/Express-v5.3-lightgrey?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## Table of Contents

1. [Architectural Overview](#architectural-overview)
2. [Folder Structure](#folder-structure)
3. [Search Dataset (32 Historic Sites)](#search-dataset)
4. [Search Engine & Ranking Algorithm](#search-engine--ranking-algorithm)
5. [Key Features](#key-features)
6. [REST API Documentation](#rest-api-documentation)
7. [Installation & Execution](#installation--execution)
8. [Automated Testing](#automated-testing)
9. [Security & Accessibility](#security--accessibility)

---

## Architectural Overview

The application is structured according to clean architecture principles:

```
+--------------------------------------------------------------+
|                     Frontend (Vanilla JS)                    |
|  - index.html (Homepage)       - results.html (Results Page) |
|  - app.js (Controller & UI)   - history.js (localStorage)   |
|  - style.css (1998 Aesthetic & Responsive Layout)            |
+------------------------------+-------------------------------+
                               | HTTP / Fetch
+------------------------------v-------------------------------+
|                      Backend (Node.js/Express)               |
|  - server.js (Express server, static hosting, error handlers)|
|  - apiRoutes.js (REST API endpoints)                         |
+------------------------------+-------------------------------+
                               |
+------------------------------v-------------------------------+
|                       Search Core Services                   |
|  - searchEngine.js (Inverted Index, search orchestrator)     |
|  - tokenizer.js (Normalization, phrase parsing, stopwords)   |
|  - ranker.js (Field weights, phrase boost, PageRank factor)  |
|  - validator.js (Input validation, sanitization & XSS guard) |
+------------------------------+-------------------------------+
                               |
+------------------------------v-------------------------------+
|                    Local JSON Dataset                        |
|  - websites.json (32 authentic 1990s web pioneer sites)      |
+--------------------------------------------------------------+
```

- **Frontend**: Zero third-party frontend frameworks. Native DOM manipulation, async `fetch` API, and standard Web Storage API (`localStorage`).
- **Backend**: Express web server with dedicated routing, middleware, and custom 404/500 error handlers.
- **Search Services**: Modular, pure JavaScript search and ranking pipeline designed to be transparent and educational for computer science students.

---

## Folder Structure

```
mini-google/
├── public/
│   ├── css/
│   │   └── style.css          # Authentic 1998 vintage styling + responsive design
│   ├── js/
│   │   ├── app.js             # Core UI controller, search logic & API bindings
│   │   └── history.js         # localStorage recent search history manager
│   ├── index.html             # Google! 1998 Beta homepage
│   └── results.html           # 1998 search results page with "Gooooooogle" pagination
├── src/
│   ├── data/
│   │   └── websites.json      # 32 curated historical 1990s websites
│   ├── routes/
│   │   └── apiRoutes.js       # Express REST API endpoints (/api/search, /lucky, etc.)
│   ├── services/
│   │   ├── ranker.js          # Relevance scoring, PageRank weight & snippet generator
│   │   ├── searchEngine.js    # Inverted index, candidate filtering & query runner
│   │   └── tokenizer.js       # Case normalization, quoted phrases & tokenization
│   ├── utils/
│   │   └── validator.js       # Input validation, sanitization & safe HTML highlighter
│   └── server.js              # Application entry point & Express server configuration
├── tests/
│   ├── api.test.js            # In-memory integration tests for all REST endpoints
│   ├── ranker.test.js         # Relevance scoring, PageRank & snippet unit tests
│   ├── searchEngine.test.js   # Inverted index, search queries & pagination tests
│   ├── tokenizer.test.js      # Tokenizer, normalization & phrase extraction tests
│   └── validator.test.js      # Validation, XSS prevention & highlighter tests
├── package.json
└── README.md
```

---

## Search Dataset

The local database (`src/data/websites.json`) contains **32 real, authentic websites from the late-1990s web era**:

1. **Stanford University** (Birthplace of Google search engine)
2. **Yahoo!** (Curated web directory and portal)
3. **AltaVista** (DEC crawler and full-text search)
4. **Netscape Communications** (Navigator browser & JavaScript creator)
5. **World Wide Web Consortium (W3C)** (HTML, CSS, XML web standards)
6. **NASA** (Mars Pathfinder, Hubble Space Telescope, shuttle missions)
7. **Apple Computer, Inc.** (Think Different, iMac, PowerBook, Mac OS 8)
8. **Microsoft Corporation** (Windows 98, Internet Explorer 4.0, Office 97)
9. **Internet Movie Database (IMDb)** (Cinema trivia, actors, film reviews)
10. **Amazon.com** (Earth's Biggest Bookstore, 1-Click shopping)
11. **eBay** (Formerly AuctionWeb, personal trading community)
12. **Slashdot** (News for Nerds. Stuff that matters.)
13. **Linux Online** (Linus Torvalds, open source kernel, Red Hat, Debian)
14. **GeoCities** (Free home pages: SiliconValley, Hollywood, Tokyo)
15. **Wired News** (Digital culture, cyber-rights, venture capital)
16. **The Internet Archive** (Wayback Machine, digital preservation)
17. **CERN** (European particle physics lab, birthplace of the WWW)
18. **MIT Media Laboratory** (Wearable computers, multimedia research)
19. **O'Reilly & Associates** (Technical computer books: Perl, Unix, Python)
20. **CNN Interactive** (24-hour world news and multimedia reports)
21. **BBC News Online** (British broadcasting international news service)
22. **Craigslist** (San Francisco community classifieds & job listings)
23. **Lycos** (Carnegie Mellon web crawler and catalog)
24. **Excite** (Conceptual search engine and personalized portals)
25. **WebCrawler** (Historic first full-text web search engine)
26. **Deja News** (Usenet newsgroup discussions archive)
27. **Sun Microsystems** (Java programming language, Solaris Unix, SPARC)
28. **IBM** (Deep Blue chess supercomputer, ThinkPad laptops)
29. **The Onion** (America's Finest News Source, satire and parodies)
30. **Hotmail** (Pioneering free webmail founded by Sabeer Bhatia)
31. **RealNetworks** (RealPlayer streaming audio/video over 28.8k dialup)
32. **MP3.com** (Free digital music downloads and independent artists)

Each website entry contains `id`, `title`, `url`, `description`, `keywords`, `category`, and `pageRankScore` (1.0 to 10.0).

---

## Search Engine & Ranking Algorithm

The scoring engine implements multi-zone document evaluation modeled after early search engine information retrieval:

### 1. Tokenization & Quoted Phrases
- **Normalization**: Text is converted to lowercase, stripped of non-alphanumeric punctuation.
- **Quoted Phrases**: Exact phrases (e.g., `"world wide web"`) are extracted and matched contiguously.
- **Stop Words**: Stop words (`the`, `is`, `at`, `which`, etc.) are filtered during general tokenization, with fallback preservation if all words in a query are stop words (e.g. `"the who"`).

### 2. Multi-Zone Field Weights
When calculating relevance for a candidate document:
- **Title Matches**: 15.0 points per matching token (+5.0 boost if title starts with the token).
- **URL Matches**: 12.0 points per matching token (e.g., domain or slug).
- **Keywords Matches**: 8.0 points per matching meta keyword.
- **Description / Body Matches**: 3.0 points per occurrence (capped at 4 occurrences to prevent keyword stuffing).
- **Exact Phrase Matches**: +30.0 points if the exact multi-word phrase occurs in the title; +15.0 points if in the description.
- **Completeness Bonus (AND match)**: +10.0 bonus points when every token in a multi-token query appears in the document.

### 3. 1998 PageRank Authority Multiplier
If a document matches at least one query term, its raw content score is multiplied by its authority weight:
$$\text{Final Score} = \text{Content Score} \times \left(1 + \text{PageRank} \times 0.08\right)$$

Documents with no matching terms score $0$ and are never returned.

### 4. Dynamic Snippet Generation
The engine locates the sentence or excerpt with the highest concentration of matching terms, creates an excerpt, safely escapes all HTML, and wraps matching terms in `<b>` tags.

---

## Key Features

- **Iconic 1998 Aesthetic**:
  - Classic "Google!" logo with authentic multi-colored lettering (G: blue, o: red, o: yellow, g: blue, l: green, e: red, !: blue) and "BETA" subscript.
  - 1998 beveled 3D buttons (`[ Google Search ]`, `[ I'm Feeling Lucky ]`).
  - Classic serif headings, underline blue links (`#0000cc`), green URLs (`#008000`), and light-blue stats bar (`#e5ecf9`).
- **"I'm Feeling Lucky"**:
  - Takes the user directly to the #1 top-ranked website.
  - Supports direct browser navigation and HTTP 302 backend redirects via `/api/lucky?q=...&redirect=true`.
- **"Gooooooogle" Pagination**:
  - Legendary Google pagination at the bottom where each page number is represented by a colored 'o' in "Gooooooogle".
  - Shows 10 results per page with clean "Previous" and "Next" navigation.
- **Recent Search History**:
  - Automatically records searches in browser `localStorage`.
  - Displays clickable badges on the homepage to re-run past queries instantly.
  - Includes a "Clear History" button.
- **Search Statistics & Health Monitoring**:
  - Measures execution time with sub-millisecond precision (`performance.now()`).
  - Displays total matches and execution time (e.g. `Showing results 1 - 10 of about 14 for web (0.0003 seconds)`).
  - Real-time backend status badge on footer querying `/api/health`.

---

## REST API Documentation

### 1. Search
```http
GET /api/search?q={query}&page={page}&limit={limit}
```
**Parameters**:
- `q` (required): The search query string.
- `page` (optional): Page number (default: `1`).
- `limit` (optional): Results per page (default: `10`, max: `50`).

**Response (200 OK)**:
```json
{
  "success": true,
  "query": "stanford",
  "totalResults": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "executionTimeMs": 0.285,
  "results": [
    {
      "id": 1,
      "title": "Stanford University",
      "url": "https://www.stanford.edu/",
      "description": "Stanford University official home page...",
      "snippet": "<b>Stanford</b> University official home page...",
      "category": "Education",
      "score": 76.71
    }
  ]
}
```

### 2. I'm Feeling Lucky
```http
GET /api/lucky?q={query}&redirect={true|false}
```
**Response (200 OK)**:
```json
{
  "success": true,
  "query": "yahoo",
  "targetUrl": "https://www.yahoo.com/",
  "topResult": { "id": 2, "title": "Yahoo!", ... }
}
```
*(If `redirect=true` is passed, returns HTTP 302 with `Location: <targetUrl>`)*

### 3. Engine Statistics
```http
GET /api/stats
```
**Response (200 OK)**:
```json
{
  "status": "ok",
  "uptimeSeconds": 42,
  "stats": {
    "totalWebsites": 32,
    "totalIndexedTokens": 569,
    "categories": ["Education", "Search & Directory", "Technology", ...],
    "averagePageRank": 9.05
  }
}
```

### 4. Health Check
```http
GET /api/health
```
**Response (200 OK)**:
```json
{
  "status": "ok",
  "service": "Mini Google 1998 Search Engine",
  "uptime": 42.15,
  "timestamp": "2026-11-03T06:40:00.000Z",
  "nodeVersion": "v26.13.0",
  "memoryUsageMB": 12.4
}
```

### 5. Website Database
```http
GET /api/websites
```
Returns all 32 indexed websites with full metadata.

### 6. Autocomplete Suggestions
```http
GET /api/suggest?q={prefix}
```
Returns prefix matches from the inverted index.

---

## Installation & Execution

### Prerequisites
- Node.js (v18.0.0 or higher; developed on Node v26)
- npm (v9.0.0 or higher)

### Setup
```bash
# 1. Clone repository or navigate to workspace
cd /path/to/mini-google

# 2. Install dependencies
npm install

# 3. Start the application
npm start
```

Open your browser to:
```
http://localhost:3000
```

---

## Automated Testing

The project uses Node.js's native test runner (`node:test` and `node:assert`) with zero external test harness overhead.

To run the entire automated test suite:
```bash
npm test
```

### Test Coverage Highlights (49 Tests across 5 Test Files):
- **`tests/tokenizer.test.js`**: Normalization, phrase extraction, stop word filtering, and term frequencies.
- **`tests/ranker.test.js`**: Multi-zone field scoring, exact phrase bonus, PageRank multiplier, and snippet extraction.
- **`tests/searchEngine.test.js`**: Empty query validation, multi-term ranking, pagination separation, and "I'm Feeling Lucky".
- **`tests/validator.test.js`**: XSS prevention, parameter boundary tests, and safe HTML highlighting.
- **`tests/api.test.js`**: In-memory integration tests verifying all REST endpoints, status codes (200, 302, 400, 404), and error handling.

---

## Security & Accessibility

- **XSS Prevention**: All raw user inputs and database texts are escaped through `escapeHtml()` prior to DOM insertion or snippet creation. Highlight tags are inserted only on sanitized substrings.
- **Input Validation**: Search queries are limited to 256 characters, stripped of ASCII control characters, and verified against null/empty payloads.
- **Keyboard Navigation & Accessibility**:
  - Skip links for screen readers (`Skip to search input`).
  - Native form controls with explicit labels and `aria-label` attributes.
  - Keyboard navigation: `Enter` executes search, `Escape` clears search box, and clear `:focus-visible` rings are provided.
- **Graceful Error Handling**: Custom 404 handler with vintage 1998 error page, friendly "no results found" suggestions, and defensive `localStorage` access.

