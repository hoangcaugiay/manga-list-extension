// content.js - Adapter Orchestration & Extension Messaging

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
  }
})();

async function runScrape(adapter, options = {}) {
  const updateProgress = async (text) => {
    console.log("[MangaScraper]", text);
    await browser.storage.local.set({ scrapeStatus: text, isScraping: true });
  };

  try {
    const list = await adapter.scrapeLibrary(updateProgress, options);
    await browser.storage.local.set({
      mangaList: list,
      isScraping: false,
      scrapeStatus: `Completed! Saved ${list.length} manga in storage.`
    });
  } catch (err) {
    console.error("[MangaScraper] Error:", err);
    await browser.storage.local.set({
      isScraping: false,
      scrapeStatus: "Error: " + err.message
    });
  }
}

browser.runtime.onMessage.addListener(async (message) => {
  const adapter = getActiveAdapter();
  if (!adapter) {
    return { success: false, error: "No matching adapter found for this URL." };
  }

  if (message.action === "STOP_SCRAPE") {
    adapter.stopRequested = true;
    await browser.storage.local.set({ isScraping: false });
    return { success: true };
  }

  if (message.action === "START_SCRAPE") {
    adapter.stopRequested = false;
    const { fetchDetails = true } = message.payload || {};
    runScrape(adapter, { fetchDetails });
    return { success: true };
  }
});
