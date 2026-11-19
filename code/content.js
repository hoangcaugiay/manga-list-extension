// code/content.js - Adapter Orchestration & Extension Messaging
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}

const adapters = [
  window.MangaDexAdapter
].filter(Boolean);

function getActiveAdapter() {
  return adapters.find(a => a.match(window.location.href));
}

(async function init() {
  if (window.location.pathname === "/login") {
    await browser.storage.local.remove(["pendingLogin", "pendingScrapeAfterLogin"]);
    window.location.href = "https://mangadex.org/";
    return;
  }

  const adapter = getActiveAdapter();
  if (!adapter) return;

  const { pendingLogin } = await browser.storage.local.get("pendingLogin");
  if (pendingLogin && pendingLogin.username && pendingLogin.password) {
    if (window.location.hostname.includes("auth.mangadex.org")) {
      const res = await adapter.handleLogin(pendingLogin.username, pendingLogin.password);
      if (res.status === "submitted") {
        await browser.storage.local.remove("pendingLogin");
        await browser.storage.local.set({
          scrapeStatus: "Login submitted, awaiting redirect...",
          pendingScrapeAfterLogin: true
        });
      }
    }
  }

  const { pendingScrapeAfterLogin } = await browser.storage.local.get("pendingScrapeAfterLogin");
  if (pendingScrapeAfterLogin && window.location.hostname.includes("mangadex.org") && !window.location.hostname.includes("auth.")) {
    await browser.storage.local.remove("pendingScrapeAfterLogin");
    const { fetchDetails = true } = await browser.storage.local.get("fetchDetails");
    setTimeout(() => {
      runScrape(adapter, { fetchDetails });
    }, 1500);
    return;
  }

  // Auto-resume sync if page was reloaded during active sync
  const isIncognitoContext = Boolean(browser.extension?.inIncognitoContext || chrome?.extension?.inIncognitoContext);
  const { activeSyncItems, activeSyncIndex = 0, isScraping, syncIncognito } = await browser.storage.local.get([
    "activeSyncItems",
    "activeSyncIndex",
    "isScraping",
    "syncIncognito"
  ]);

  // Strict Window Isolation: Only resume if the window mode (Incognito vs Main) matches the sync session!
  if (isScraping && Array.isArray(activeSyncItems) && activeSyncItems.length > 0 && syncIncognito === isIncognitoContext) {
    console.log(`[MangaScraper] Page reloaded during sync in ${isIncognitoContext ? "Private" : "Main"} window. Resuming from item #${activeSyncIndex + 1}...`);
    ensureHUD();
    updateHUD(`Page reloaded. Resuming from (${activeSyncIndex + 1}/${activeSyncItems.length})...`, false);
    setTimeout(() => {
      runSyncToAccount(adapter, activeSyncItems, activeSyncIndex);
    }, 1500);
  }
})();

// Floating HUD Progress Widget & Browser Tab Title Tracker
let originalTabTitle = document.title;

function ensureHUD() {
  let hud = document.getElementById("manga-scraper-hud");
  if (!hud) {
    hud = document.createElement("div");
    hud.id = "manga-scraper-hud";
    hud.innerHTML = `
      <div class="msh-header">
        <div class="msh-title">
          <span class="msh-pulse"></span>
          <span>MangaDex Scraper & Sync</span>
        </div>
        <div class="msh-controls">
          <button id="msh-btn-stop" class="msh-btn-stop" title="Stop process">Stop</button>
          <button id="msh-btn-close" class="msh-btn-close" title="Hide widget">✕</button>
        </div>
      </div>
      <div id="msh-text" class="msh-text">Starting...</div>
      <div class="msh-progress-track">
        <div id="msh-progress-bar" class="msh-progress-bar"></div>
      </div>
    `;

    const style = document.createElement("style");
    style.id = "manga-scraper-hud-style";
    style.textContent = `
      #manga-scraper-hud {
        position: fixed;
        bottom: 24px;
        right: 24px;
        width: 320px;
        background: rgba(18, 20, 26, 0.94);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 103, 31, 0.45);
        border-radius: 12px;
        padding: 10px 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 15px rgba(255, 103, 31, 0.2);
        color: #f3f4f6;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 11.5px;
        z-index: 9999999;
        transition: opacity 0.3s ease, transform 0.3s ease;
        animation: mshSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .msh-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
      }
      .msh-title {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 700;
        font-size: 11.5px;
        color: #ff671f;
      }
      .msh-pulse {
        width: 7px;
        height: 7px;
        background: #10b981;
        border-radius: 50%;
        box-shadow: 0 0 8px #10b981;
        animation: mshPulseAnim 1.2s infinite ease-in-out;
      }
      .msh-controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .msh-btn-stop {
        background: rgba(239, 68, 68, 0.2);
        border: 1px solid rgba(239, 68, 68, 0.5);
        color: #f87171;
        border-radius: 5px;
        padding: 2px 7px;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .msh-btn-stop:hover {
        background: rgba(239, 68, 68, 0.4);
      }
      .msh-btn-close {
        background: none;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        font-size: 12px;
        padding: 2px 4px;
        line-height: 1;
      }
      .msh-btn-close:hover {
        color: #fff;
      }
      .msh-text {
        color: #d1d5db;
        line-height: 1.35;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 10.5px;
        margin-bottom: 6px;
        word-break: break-word;
        max-height: 44px;
        overflow-y: auto;
      }
      .msh-progress-track {
        width: 100%;
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 2px;
        overflow: hidden;
      }
      .msh-progress-bar {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #ff671f 0%, #ff3366 100%);
        border-radius: 2px;
        transition: width 0.25s ease;
      }
      @keyframes mshSlideIn {
        from { opacity: 0; transform: translateY(12px) scale(0.96); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes mshPulseAnim {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.85); }
      }
    `;

    if (!document.getElementById("manga-scraper-hud-style")) {
      document.head.appendChild(style);
    }
    document.body.appendChild(hud);

    hud.querySelector("#msh-btn-stop")?.addEventListener("click", () => {
      const adapter = getActiveAdapter();
      if (adapter) adapter.stopRequested = true;
      browser.storage.local.set({ isScraping: false });
      updateHUD("Stop requested...", false);
    });

    hud.querySelector("#msh-btn-close")?.addEventListener("click", () => {
      hud.style.display = "none";
    });
  }
  hud.style.display = "block";
  return hud;
}

function updateHUD(text, isDone = false) {
  const hud = ensureHUD();
  const textEl = hud.querySelector("#msh-text");
  const barEl = hud.querySelector("#msh-progress-bar");
  const pulseEl = hud.querySelector(".msh-pulse");

  if (textEl) textEl.textContent = text;

  // Extract (X/Y) progress numbers if present
  const match = text.match(/\((\d+)\/(\d+)\)/);
  if (match) {
    const current = parseInt(match[1], 10);
    const total = parseInt(match[2], 10);
    const pct = Math.min(Math.round((current / total) * 100), 100);
    if (barEl) barEl.style.width = `${pct}%`;

    // Update browser tab header: "(190/3325 - 6%) MangaDex"
    document.title = `(${current}/${total} - ${pct}%) MangaDex`;
  } else {
    if (barEl && !isDone && !barEl.style.width) barEl.style.width = "30%";
  }

  if (isDone) {
    if (barEl) barEl.style.width = "100%";
    if (pulseEl) {
      pulseEl.style.background = "#10b981";
      pulseEl.style.boxShadow = "0 0 8px #10b981";
      pulseEl.style.animation = "none";
    }
    document.title = originalTabTitle || "MangaDex";
    setTimeout(() => {
      if (hud) hud.style.display = "none";
    }, 6000);
  }
}

async function runScrape(adapter, options = {}) {
  const updateProgress = async (text) => {
    console.log("[MangaScraper]", text);
    updateHUD(text, false);
    await browser.storage.local.set({ scrapeStatus: text, isScraping: true });
  };

  try {
    const list = await adapter.scrapeLibrary(updateProgress, options);
    const summary = `Completed! Saved ${list.length} manga in storage.`;
    updateHUD(summary, true);
    const user = options.accountKey || options.username || "default";
    const accountKey = String(user).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
    const storageKey = `mangaList_${accountKey}`;
    await browser.storage.local.set({
      [storageKey]: list,
      mangaList: list,
      isScraping: false,
      scrapeStatus: summary
    });
  } catch (err) {
    console.error("[MangaScraper] Error:", err);
    updateHUD("Error: " + err.message, true);
    await browser.storage.local.set({
      isScraping: false,
      scrapeStatus: "Error: " + err.message
    });
  }
}

async function runSyncToAccount(adapter, items = [], startIndex = 0) {
  const updateProgress = async (text) => {
    console.log("[MangaScraper Sync]", text);
    updateHUD(text, false);
    await browser.storage.local.set({ scrapeStatus: text, isScraping: true });
  };

  const isIncognitoContext = Boolean(browser.extension?.inIncognitoContext || chrome?.extension?.inIncognitoContext);

  try {
    await browser.storage.local.set({
      activeSyncItems: items,
      activeSyncIndex: startIndex,
      isScraping: true,
      syncIncognito: isIncognitoContext
    });

    const summary = await adapter.syncToAccount(items, updateProgress, startIndex);
    updateHUD(summary || "Sync completed!", true);
    await browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
    await browser.storage.local.set({
      isScraping: false,
      scrapeStatus: summary || "Sync completed!"
    });
  } catch (err) {
    console.error("[MangaScraper Sync] Error:", err);
    updateHUD("Error during sync: " + err.message, true);
    await browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
    await browser.storage.local.set({
      isScraping: false,
      scrapeStatus: "Error during sync: " + err.message
    });
  }
}

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const adapter = getActiveAdapter();
  if (!adapter) {
    sendResponse({ success: false, error: "No matching adapter found for this URL." });
    return false;
  }

  if (message.action === "GET_CURRENT_USER") {
    (async () => {
      try {
        const username = await adapter.getCurrentUser?.();
        sendResponse({ username: username || null });
      } catch (err) {
        sendResponse({ username: null });
      }
    })();
    return true; // Keep message channel open for async response
  }

  if (message.action === "STOP_SCRAPE") {
    adapter.stopRequested = true;
    browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
    browser.storage.local.set({ isScraping: false, scrapeStatus: "Stopped by user." });
    sendResponse({ success: true });
    updateHUD("Stopped by user.", true);
    return false;
  }

  if (message.action === "START_SCRAPE") {
    adapter.stopRequested = false;
    const { fetchDetails = true, username = "", accountKey = "" } = message.payload || {};
    runScrape(adapter, { fetchDetails, username, accountKey });
    sendResponse({ success: true });
    return false;
  }

  if (message.action === "SYNC_TO_ACCOUNT") {
    adapter.stopRequested = false;
    const { items = [] } = message.payload || {};
    runSyncToAccount(adapter, items);
    sendResponse({ success: true });
    return false;
  }
});
