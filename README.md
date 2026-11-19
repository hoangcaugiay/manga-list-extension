# 📚 Manga Library Scraper

A lightweight, powerful, and privacy-focused Firefox extension (Manifest V3) to scrape, back up, and export your entire manga bookmarks and reading lists from **MangaDex** into TXT, Markdown, CSV, and JSON.

Built with **vanilla JavaScript and CSS**, requiring **no build tools**, **no npm dependencies**, and **zero external CDN requests**.

---

## ✨ Features

- **📖 Visual Library & Search Engine (`pages/library.html`)**:
  - **Full-tab visual collection**: Browse your entire manga library in a spacious full-browser tab.
  - **Live instant search**: Real-time filtering across English titles, Japanese titles, Romaji, and IDs with search keyword highlighting.
  - **Dashboard KPI Metrics**: Interactive cards tracking reading progress (*All*, *Reading*, *Completed*, *On-Hold*, *Plan to Read*, *Dropped*, *Re-reading*) - click any card to filter instantly.
  - **Cover Art & Smart Fallback**: Displays high-resolution cover posters or stylish SVG gradient monograms if covers are missing.
  - **Dual View Modes**: Switch between **Visual Grid View** (rich poster cards with progress bars and status pills) and **Compact Table View** (spreadsheet-like fast scanning).
  - **Chapter Progress Tracking**: Visual progress bars and badges showing exact chapters read vs total chapters.
  - **Quick Detail Modal**: Inspect full titles, status, progress, and direct links to MangaDex, MyAnimeList, AniList, and MangaUpdates.
  - **On-demand Cover Fetcher**: Automatically queries MangaDex public API to fetch missing cover art in polite batches.
- **⚡ Blazing Fast Scraping**:
  - **Fast Mode**: Backs up **3,300+ manga in ~15 seconds** (extracts Japanese titles, English titles, reading statuses, and external database links).
  - **Detailed Mode**: Extracts chapter progress (*Total Chapters* & *Last Read Chapter*) with aggregate mapping and intelligent incremental caching (resumes instantly without re-fetching already saved manga).
- **🔄 Robust Token Handling & Rate Limiting**:
  - Automatically recovers and refreshes 15-minute MangaDex OIDC access tokens via refresh token rotation.
  - Built-in request timeouts and exponential backoff to respect MangaDex API limits.
- **📥 Smart Multi-Format Import**:
  - Restore or transfer manga libraries by importing `.json`, `.csv`, `.md`, or `.txt` files.
  - Automatically identifies file formats, headers, and metadata.
  - Safe import dialog offering **Merge** (smart deduplication and updating) or **Replace All**.
- **🚀 2-Way Sync to MangaDex Account**:
  - 1-click **Add to MangaDex Account Follows**: automatically adds imported manga into your current MangaDex reading list.
  - **Intelligent Skip**: automatically checks your account and skips all manga you are already following.
  - Preserves specific reading statuses (*Reading*, *Completed*, *On-Hold*, *Plan to Read*, etc.).
- **📦 4 Export Formats**:
  - **TXT (`.txt`)**: Cleanly grouped by reading status (*Reading*, *Completed*, *On-Hold*, *Plan to Read*, *Dropped*, *Re-reading*) with Japanese & English titles, chapter counts, and database links.
  - **Markdown (`.md`)**: Beautifully formatted with headers, lists, and clickable markdown hyperlinks.
  - **CSV (`.csv`)**: Spreadsheet-ready for Microsoft Excel and Google Sheets, encoded with **UTF-8 BOM**.
  - **JSON (`.json`)**: Raw structured JSON for backups, migrations, or custom developer scripts.
- **👥 Multi-Account Support**:
  - Save, switch, and manage multiple accounts with a custom glassmorphism dropdown.
- **🎨 Modern Glassmorphism UI**:
  - Dark & Light themes with persistent preference storage.
  - Smooth animations, live terminal status box, progress bar, and dynamic button states.

---

## 🚀 Installation

You can install this extension as an unpackaged add-on in seconds on both **Google Chrome** (and Chromium-based browsers like Edge, Brave, Cốc Cốc) and **Mozilla Firefox**.

### 1. Download / Clone
```bash
git clone https://github.com/hoangcaugiay/manga-list-extension.git
```
*(Or download the repository ZIP file and extract it).*

---

### 🌐 Google Chrome / Chromium (Brave, Edge, Cốc Cốc)

1. Open Google Chrome and navigate to:
   ```text
   chrome://extensions/
   ```
   *(For Brave: `brave://extensions/`, Edge: `edge://extensions/`, Cốc Cốc: `coccoc://extensions/`)*
2. Turn ON **"Developer mode"** using the toggle switch in the top-right corner.
3. Click the **"Load unpacked"** button in the top-left corner.
4. Select the `manga-list-extension` root folder (the folder containing `manifest.json`).
5. Click the **Extensions** (puzzle piece 🧩) icon in the Chrome toolbar and **Pin** 📌 the **Manga Library Scraper** extension for easy access!

---

### 🦊 Mozilla Firefox

1. Open Firefox and navigate to:
   ```text
   about:debugging#/runtime/this-firefox
   ```
2. Click **"Load Temporary Add-on..."**.
3. Select the `manifest.json` file inside the `manga-list-extension` directory.
4. The extension icon will now appear in your Firefox toolbar!

---

## 📖 How to Use

1. **Log in to MangaDex**:
   - Open [MangaDex](https://mangadex.org/) in your browser tab (Chrome / Firefox / Brave / Edge) and ensure you are logged into your account.
2. **Open Extension Popup**:
   - Click the **Manga Library Scraper** icon in your toolbar.
3. **Choose Scraping Mode**:
   - **Fast Mode (Recommended for large libraries)**: Keep *"Fetch details (total & read chapters)"* **unchecked** to scrape thousands of manga in just ~15 seconds.
   - **Detailed Mode**: Check the toggle if you want the extension to query chapter-by-chapter reading progress.
4. **Start Scraping**:
   - Click **"Start Scrape"**. You can monitor the real-time progress in the status log box.
   - Click **"Stop"** at any time to pause or halt the process without losing already scraped items.
5. **Export Your Data**:
   - Once scraping is complete, choose your preferred export format:
     - `Export TXT (.txt)`
     - `Export MD (.md)`
     - `Export CSV (.csv)`
     - `Export JSON (.json)`

---

## 🔒 Privacy & Security

- **100% Local**: All scraped lists and credentials are saved strictly inside your local browser storage (`browser.storage.local`).
- **No Remote Telemetry**: Zero analytics, tracking, or communication with external third-party servers. All API calls go directly between your browser and `mangadex.org`.
- **Safe Open-Source Code**: Does not contain any hardcoded secrets or personal tokens.

---

## 🛠️ Project Structure

```text
manga-list-extension/
├── manifest.json         # Manifest V3 configuration (Chrome & Firefox)
├── README.md             # Documentation & setup guide
├── pages/                # Extension HTML views
│   ├── popup.html        # Extension popup UI
│   └── library.html      # Visual manga library & search web application
├── style/                # Stylesheets (CSS)
│   ├── popup.css         # Popup glassmorphism styling & animations
│   └── library.css       # Visual library layout, cards, table & themes
├── code/                 # JavaScript logic & controllers
│   ├── popup.js          # Popup controller, scraping triggers & exporters
│   ├── library.js        # Library filtering, instant search, modals & cover fetcher
│   ├── content.js        # Content script orchestrating scraping tasks
│   └── adapters/
│       └── mangadex.js   # MangaDex API adapter (tokens, follows, aggregate, covers)
└── icons/                # Extension icons (16px, 48px, 128px, SVG)
```

---

## ⚠️ Disclaimer

- This project is an independent open-source tool developed purely for **personal backup and educational purposes**.
- It is **not** officially affiliated with, endorsed, maintained, or sponsored by MangaDex or any associated parties.
- All manga titles, metadata, and trademarks referenced are the intellectual property of their respective creators and copyright owners.
- The extension does not download, host, cache, or distribute any copyrighted manga pages, scans, or chapter images.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
Feel free to contribute, report issues, or fork this repository!
