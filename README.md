# Manga Library Scraper

A Manifest V3 browser extension for Chrome and Firefox to back up, browse, import, and export your MangaDex library. Built with plain HTML, CSS, and JavaScript—no build step or external dependencies.

## Features

- **Library Scraper**:
  - **Fast mode**: Saves titles, reading statuses, and external links (MAL, AniList, MangaUpdates, Anime-Planet, Kitsu).
  - **Detailed mode**: Also fetches total chapters and your last read chapter, with incremental caching so stopped runs can resume.
- **Visual Library (`pages/library.html`)**: Search and filter by status, reading progress, or language in grid or table view. Edit read progress manually, fetch missing cover art, and scan latest chapters per language.
- **Export & Import**: Export to `.txt`, `.md`, `.csv` (UTF-8 BOM), or `.json`. Import any of those formats to merge with or replace your saved list.
- **Sync to MangaDex**: Push a saved or imported list to your currently logged-in MangaDex account (titles already in your library are skipped).
- **Multi-Account & Themes**: Keep separate cached lists per account, with dark and light modes.

## Installation

1. Clone or download this repository:
   ```bash
   git clone https://github.com/hoangcaugiay/manga-list-extension.git
   ```
2. Load the extension in your browser:
   - **Chrome / Edge / Brave**: Open `chrome://extensions/`, enable **Developer mode**, click **Load unpacked**, and select the `manga-list-extension` folder.
   - **Firefox**: Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `manifest.json`.

## Usage

1. Open [MangaDex](https://mangadex.org/) and log in.
2. Click the extension icon in your toolbar.
3. Keep **Fetch details** unchecked for a fast scrape, or check it to include chapter-level read progress.
4. Click **Start Scrape**. You can click **Stop** at any time without losing items already saved.
5. Export directly from the popup, or click **Browse Library** to search and manage your collection in a full tab.

## Privacy

- All data (scraped lists, settings, saved credentials) stays in local browser storage (`browser.storage.local`).
- API calls go directly from your browser to `mangadex.org`—no external backend or tracking.

## Disclaimer

This is a personal backup tool and is not affiliated with MangaDex. It only stores library metadata and links, and does not download chapter images.
