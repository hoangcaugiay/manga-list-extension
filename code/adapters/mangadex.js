// code/adapters/mangadex.js - MangaDex Scraper Adapter (Fast Mode & Markdown/TXT Support)
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}
const MangaDexAdapter = {
  name: "MangaDex",
  stopRequested: false,

  match(url) {
    return url.includes("mangadex.org");
  },

  async getCurrentUser() {
    const tokenInfo = this.findTokenInData();
    if (!tokenInfo) return null;

    // 1. Try reading directly from OIDC profile in localStorage / sessionStorage
    if (tokenInfo.data) {
      const p = tokenInfo.data.profile || tokenInfo.data.user || tokenInfo.data;
      if (p.preferred_username) return p.preferred_username;
      if (p.username) return p.username;
      if (p.email) return p.email;
      if (p.name) return p.name;
    }

    // 2. Fallback: fetch from /user/me API
    const token = await this.getAccessToken();
    if (token) {
      try {
        const res = await this.authFetch("https://api.mangadex.org/user/me", token);
        if (res.ok) {
          const json = await res.json();
          if (json.data?.attributes?.username) {
            return json.data.attributes.username;
          }
        }
      } catch (e) {}
    }

    // 3. Token exists and valid, but username field not parsed
    return "Active (Logged In)";
  },

  async fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      return response;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  },

  findTokenInData() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      try {
        const val = localStorage.getItem(key);
        if (val && (val.includes("access_token") || key.includes("oidc") || key.includes("token") || key.includes("auth"))) {
          const parsed = JSON.parse(val);
          if (parsed.access_token) return { token: parsed.access_token, key, source: "localStorage", data: parsed };
          if (parsed.token) return { token: parsed.token, key, source: "localStorage", data: parsed };
        }
      } catch (e) {}
    }

    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      try {
        const val = sessionStorage.getItem(key);
        if (val && (val.includes("access_token") || key.includes("oidc") || key.includes("token") || key.includes("auth"))) {
          const parsed = JSON.parse(val);
          if (parsed.access_token) return { token: parsed.access_token, key, source: "sessionStorage", data: parsed };
        }
      } catch (e) {}
    }
    return null;
  },

  async getAccessToken() {
    const tokenInfo = this.findTokenInData();
    if (!tokenInfo) return null;

    const { token, data, key, source } = tokenInfo;
    const now = Math.floor(Date.now() / 1000);

    if (data && data.expires_at && now >= data.expires_at - 60) {
      if (data.refresh_token) {
        console.log("[MangaScraper] Token expiring soon, refreshing...");
        const refreshed = await this.refreshAccessToken(data.refresh_token, key, data, source);
        if (refreshed) return refreshed;
      }
    }
    return token;
  },

  async refreshAccessToken(refreshToken, key, data, source) {
    if (!refreshToken) return null;
    try {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: "mangadex-frontend-web",
        refresh_token: refreshToken
      });

      const res = await this.fetchWithTimeout("https://auth.mangadex.org/realms/mangadex/protocol/openid-connect/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      }, 5000);

      if (!res.ok) return null;

      const newTokens = await res.json();
      data.access_token = newTokens.access_token;
      if (newTokens.refresh_token) data.refresh_token = newTokens.refresh_token;
      data.expires_at = Math.floor(Date.now() / 1000) + (newTokens.expires_in || 900);

      if (source === "localStorage") {
        localStorage.setItem(key, JSON.stringify(data));
      } else {
        sessionStorage.setItem(key, JSON.stringify(data));
      }
      return newTokens.access_token;
    } catch (err) {
      return null;
    }
  },

  async authFetch(url, currentToken, options = {}, retryCount = 0) {
    let reqOptions = {};
    let retry = 0;
    if (typeof options === "number") {
      retry = options;
    } else if (options && typeof options === "object") {
      reqOptions = options;
      retry = retryCount || 0;
    }

    const headers = { "Content-Type": "application/json", ...(reqOptions.headers || {}) };
    if (currentToken) {
      headers["Authorization"] = `Bearer ${currentToken}`;
    }

    try {
      let res = await this.fetchWithTimeout(url, { ...reqOptions, headers, credentials: "include" }, 6000);

      if (res.status === 429 && retry < 2) {
        console.warn("[MangaScraper] 429 Rate Limit encountered, waiting 2.5s...");
        await this.delay(2500);
        return this.authFetch(url, currentToken, reqOptions, retry + 1);
      }

      if ((res.status === 401 || res.status === 403) && retry === 0) {
        const tokenInfo = this.findTokenInData();
        if (tokenInfo && tokenInfo.data?.refresh_token) {
          const newToken = await this.refreshAccessToken(tokenInfo.data.refresh_token, tokenInfo.key, tokenInfo.data, tokenInfo.source);
          if (newToken) {
            headers["Authorization"] = `Bearer ${newToken}`;
            return this.authFetch(url, newToken, reqOptions, 1);
          }
        }
      }

      return res;
    } catch (err) {
      if (retry < 1) {
        await this.delay(1000);
        return this.authFetch(url, currentToken, reqOptions, retry + 1);
      }
      throw err;
    }
  },

  delay(ms = 250) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  parseLinks(linksObj, mangaId) {
    const urls = [];
    if (!linksObj) return urls;
    if (linksObj.mal) urls.push(`https://myanimelist.net/manga/${linksObj.mal}`);
    if (linksObj.al) urls.push(`https://anilist.co/manga/${linksObj.al}`);
    if (linksObj.mu) urls.push(`https://mangaupdates.com/series/${linksObj.mu}`);
    if (linksObj.ap) urls.push(`https://www.anime-planet.com/manga/${linksObj.ap}`);
    if (linksObj.kt) urls.push(`https://kitsu.app/manga/${linksObj.kt}`);
    return urls;
  },

  async scrapeLibrary(onProgress, options = {}) {
    this.stopRequested = false;
    const fetchDetails = options.fetchDetails !== false;
    let token = await this.getAccessToken();

    onProgress("Loading reading statuses (Reading, On-Hold, Completed...)...");
    const statusMap = {};
    try {
      const statusRes = await this.authFetch("https://api.mangadex.org/manga/status", token);
      if (statusRes.ok) {
        const statusJson = await statusRes.json();
        Object.assign(statusMap, statusJson.statuses || {});
      }
    } catch (e) {
      console.warn("Could not fetch manga status:", e);
    }

    const rawUser = options.accountKey || (await this.getCurrentUser()) || options.username || "default";
    const accountKey = String(rawUser).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
    const storageKey = `mangaList_${accountKey}`;

    const storageRes = await browser.storage.local.get([storageKey, "mangaList"]);
    const cachedList = storageRes[storageKey] || storageRes.mangaList || [];
    const existingMap = new Map();
    for (const item of cachedList) {
      if (item && item.id) existingMap.set(item.id, item);
    }

    onProgress(`Loading catalog (Saved in cache: ${existingMap.size} manga)...`);
    let offset = 0;
    const limit = 100;
    let allManga = [];
    let totalFollows = 0;

    // 1. Fetch followed manga
    try {
      do {
        if (this.stopRequested) {
          onProgress("Stopped by user request.");
          return cachedList;
        }

        const res = await this.authFetch(`https://api.mangadex.org/user/follows/manga?limit=${limit}&offset=${offset}`, token);
        if (!res.ok) break;
        const json = await res.json();
        totalFollows = json.total || 0;
        allManga = allManga.concat(json.data || []);
        offset += limit;

        onProgress(`Follows loaded: ${allManga.length}/${totalFollows} manga...`);
        await this.delay(180);
      } while (offset < totalFollows);
    } catch (followErr) {
      console.warn("Could not load /user/follows/manga:", followErr);
    }

    // 2. Fetch remaining manga from Library reading statuses (Reading, Completed, On-Hold, etc.)
    const loadedIds = new Set(allManga.map(m => m.id));
    const statusIds = Object.keys(statusMap);
    const missingIds = statusIds.filter(id => !loadedIds.has(id));

    if (missingIds.length > 0) {
      const totalExpected = allManga.length + missingIds.length;
      onProgress(`Loaded ${allManga.length} follows. Fetching ${missingIds.length} more titles from Library statuses...`);

      for (let i = 0; i < missingIds.length; i += 100) {
        if (this.stopRequested) {
          onProgress("Stopped by user request.");
          return cachedList;
        }

        const chunk = missingIds.slice(i, i + 100);
        const idsQuery = chunk.map(id => `ids[]=${encodeURIComponent(id)}`).join("&");
        try {
          const res = await this.authFetch(`https://api.mangadex.org/manga?limit=100&${idsQuery}`, token);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json.data)) {
              allManga = allManga.concat(json.data);
            }
          }
        } catch (batchErr) {
          console.warn("Batch fetch error:", batchErr);
        }

        onProgress(`Catalog loaded: ${allManga.length}/${totalExpected} manga...`);
        await this.delay(180);
      }
    }

    if (allManga.length === 0) {
      onProgress("No manga found in bookmarks or library.");
      return [];
    }

    // Fast Mode: No chapter details
    if (!fetchDetails) {
      onProgress(`Fast Mode: Compiling ${allManga.length} manga titles & links...`);
      const result = allManga.map(item => {
        const id = item.id;
        const attr = item.attributes || {};
        const titleObj = attr.title || {};
        const altTitles = Array.isArray(attr.altTitles) ? attr.altTitles : [];

        let titleJp = titleObj.ja || "";
        if (!titleJp) {
          for (const alt of altTitles) {
            if (alt && alt.ja) { titleJp = alt.ja; break; }
          }
        }
        if (!titleJp) titleJp = titleObj["ja-ro"] || "";

        let titleEn = titleObj.en || "";
        if (!titleEn) {
          for (const alt of altTitles) {
            if (alt && alt.en) { titleEn = alt.en; break; }
          }
        }
        if (!titleEn) titleEn = Object.values(titleObj)[0] || "";

        const status = statusMap[id] || "reading";
        const externalLinks = this.parseLinks(attr.links, id);

        return {
          id,
          titleJp,
          titleEn,
          totalChapters: attr.lastChapter || "Unknown",
          lastReadChapter: "Unread",
          status,
          externalLinks,
          url: `https://mangadex.org/title/${id}`
        };
      });

      await browser.storage.local.set({ [storageKey]: result, mangaList: result });
      return result;
    }

    // Detailed Mode
    onProgress(`Total ${allManga.length} manga (Cached: ${existingMap.size})... Fetching details`);

    const result = [];
    let newItemsCount = 0;

    for (let i = 0; i < allManga.length; i++) {
      if (this.stopRequested) {
        onProgress(`Stopped! Currently saved ${result.length}/${allManga.length} manga.`);
        await browser.storage.local.set({ [storageKey]: result, mangaList: result, isScraping: false });
        return result;
      }

      const item = allManga[i];
      const id = item.id;

      if (existingMap.has(id)) {
        const existingItem = existingMap.get(id);
        if (!existingItem.status) existingItem.status = statusMap[id] || "reading";
        if (!existingItem.externalLinks) existingItem.externalLinks = this.parseLinks(item.attributes?.links, id);
        result.push(existingItem);

        if (i % 20 === 0 || i === allManga.length - 1) {
          onProgress(`[Cached - Skipped] (${i + 1}/${allManga.length}): ${result.length} manga ready`);
        }
        continue;
      }

      const attr = item.attributes || {};
      const titleObj = attr.title || {};
      const altTitles = Array.isArray(attr.altTitles) ? attr.altTitles : [];

      let titleJp = titleObj.ja || "";
      if (!titleJp) {
        for (const alt of altTitles) {
          if (alt && alt.ja) { titleJp = alt.ja; break; }
        }
      }
      if (!titleJp) titleJp = titleObj["ja-ro"] || "";

      let titleEn = titleObj.en || "";
      if (!titleEn) {
        for (const alt of altTitles) {
          if (alt && alt.en) { titleEn = alt.en; break; }
        }
      }
      if (!titleEn) titleEn = Object.values(titleObj)[0] || "";

      const totalChapters = attr.lastChapter || "Unknown";
      let lastReadChapter = "Unread";

      try {
        const readRes = await this.authFetch(`https://api.mangadex.org/manga/${id}/read`, token);
        if (readRes && readRes.ok) {
          const readJson = await readRes.json();
          const readChapterIds = readJson.data || [];

          if (readChapterIds.length > 0) {
            lastReadChapter = `Read (${readChapterIds.length} ch.)`;

            try {
              await this.delay(120);
              const aggRes = await this.fetchWithTimeout(`https://api.mangadex.org/manga/${id}/aggregate`, {}, 3000);
              if (aggRes.ok) {
                const aggJson = await aggRes.json();
                const readSet = new Set(readChapterIds);
                let maxChap = -1;

                const volumes = aggJson.volumes || {};
                for (const volKey of Object.keys(volumes)) {
                  const chapters = volumes[volKey].chapters || {};
                  for (const chapKey of Object.keys(chapters)) {
                    const chapInfo = chapters[chapKey];
                    const isRead = readSet.has(chapInfo.id) || (chapInfo.others && chapInfo.others.some(oId => readSet.has(oId)));
                    if (isRead) {
                      const num = parseFloat(chapKey);
                      if (!isNaN(num) && num > maxChap) maxChap = num;
                    }
                  }
                }
                if (maxChap >= 0) lastReadChapter = String(maxChap);
              }
            } catch (aggErr) {}
          }
        }
      } catch (readErr) {}

      const newItem = {
        id,
        titleJp,
        titleEn,
        totalChapters,
        lastReadChapter,
        status: statusMap[id] || "reading",
        externalLinks: this.parseLinks(attr.links, id),
        url: `https://mangadex.org/title/${id}`
      };

      result.push(newItem);
      existingMap.set(id, newItem);
      newItemsCount++;

      if (newItemsCount % 15 === 0 || i === allManga.length - 1) {
        await browser.storage.local.set({ [storageKey]: result, mangaList: result });
      }

      onProgress(`Processing (${i + 1}/${allManga.length}): ${titleEn || titleJp}`);
      await this.delay(200);
    }

    await browser.storage.local.set({ [storageKey]: result, mangaList: result });
    return result;
  },

  async syncToAccount(mangaList, onProgress, startIndex = 0) {
    this.stopRequested = false;
    let token = await this.getAccessToken();
    if (!token) {
      throw new Error("No active MangaDex session found. Please log in on MangaDex first.");
    }

    onProgress("Fetching current MangaDex library & follows...");
    const statusMap = {};
    try {
      const statusRes = await this.authFetch("https://api.mangadex.org/manga/status", token);
      if (statusRes.ok) {
        const json = await statusRes.json();
        Object.assign(statusMap, json.statuses || {});
      } else {
        throw new Error(`Failed to read current library: HTTP ${statusRes.status}`);
      }
    } catch (e) {
      throw new Error("Could not access MangaDex library: " + e.message);
    }

    const totalInAccount = Object.keys(statusMap).length;
    onProgress(`Account has ${totalInAccount} manga. Comparing with ${mangaList.length} items (Starting from #${startIndex + 1})...`);

    let addedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

    for (let i = startIndex; i < mangaList.length; i++) {
      if (this.stopRequested) {
        onProgress(`Stopped! Added ${addedCount} manga, skipped ${skippedCount} already in account.`);
        await browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
        return `Sync stopped by user. Added ${addedCount} manga.`;
      }

      if (i % 5 === 0) {
        await browser.storage.local.set({ activeSyncIndex: i });
      }

      const item = mangaList[i];
      const title = item.titleEn || item.titleJp || `Manga #${i + 1}`;

      // 1. Resolve UUID
      let mangaId = "";
      if (item.id && uuidRegex.test(item.id)) {
        mangaId = item.id;
      } else if (item.url) {
        const match = item.url.match(/\/title\/([0-9a-fA-F-]{36})/);
        if (match) mangaId = match[1];
      }

      // If no UUID yet, try searching MangaDex by title
      if (!mangaId && (item.titleEn || item.titleJp)) {
        const query = item.titleEn || item.titleJp;
        try {
          const searchRes = await this.fetchWithTimeout(`https://api.mangadex.org/manga?limit=1&title=${encodeURIComponent(query)}`, {}, 4000);
          if (searchRes.ok) {
            const searchJson = await searchRes.json();
            if (searchJson.data && searchJson.data[0] && searchJson.data[0].id) {
              mangaId = searchJson.data[0].id;
            }
          }
        } catch (searchErr) {}
        await this.delay(150);
      }

      if (!mangaId) {
        failedCount++;
        onProgress(`[Skipped - Cannot resolve ID] (${i + 1}/${mangaList.length}): ${title}`);
        continue;
      }

      // 2. Check if already followed / in library -> SKIP!
      if (statusMap[mangaId]) {
        skippedCount++;
        if (skippedCount % 5 === 0 || i === mangaList.length - 1) {
          onProgress(`[Skipped - Already in Library] (${i + 1}/${mangaList.length}): ${title}`);
        }
        continue;
      }

      // 3. Add to MangaDex library with Watchdog Timeout & Auto-Recovery
      const targetStatus = item.status || "reading";
      onProgress(`[Adding ${addedCount + 1}] (${i + 1}/${mangaList.length}): ${title} -> ${targetStatus}`);

      let itemSuccess = false;
      let attempts = 0;
      const maxAttempts = 3;

      while (!itemSuccess && attempts < maxAttempts && !this.stopRequested) {
        attempts++;

        try {
          // Hard watchdog timeout: 7000ms max per attempt to prevent infinite hangs
          const singleAttempt = async () => {
            // Periodic token renewal
            if (i > 0 && i % 25 === 0) {
              const freshToken = await this.getAccessToken();
              if (freshToken) token = freshToken;
            }

            const statusRes = await this.authFetch(`https://api.mangadex.org/manga/${mangaId}/status`, token, {
              method: "POST",
              body: JSON.stringify({ status: targetStatus })
            });

            // Handle 429 Rate Limit
            if (statusRes.status === 429) {
              const retryAfter = parseInt(statusRes.headers?.get("Retry-After") || "5", 10);
              const waitMs = Math.min(Math.max(retryAfter, 4), 30) * 1000;
              onProgress(`[Rate Limit 429] Auto-waiting ${waitMs / 1000}s to resume...`);
              await this.delay(waitMs);
              throw new Error("HTTP 429 Rate Limited");
            }

            // Handle 401 Session Expiry
            if (statusRes.status === 401 || statusRes.status === 403) {
              onProgress(`[Session Refresh] Renewing access token...`);
              const freshToken = await this.getAccessToken();
              if (freshToken) token = freshToken;
              throw new Error("HTTP 401 Expired Token");
            }

            // Drain response body to prevent socket connection pool leaks
            await statusRes.text().catch(() => "");

            statusMap[mangaId] = targetStatus;
            addedCount++;
            itemSuccess = true;
          };

          // Race against 7-second hard watchdog
          await Promise.race([
            singleAttempt(),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Timeout (network stalled)")), 7000)
            )
          ]);

        } catch (attemptErr) {
          if (this.stopRequested) break;

          if (attempts < maxAttempts) {
            onProgress(`[Auto-Retrying ${attempts}/${maxAttempts}] (${i + 1}/${mangaList.length}): ${title} (${attemptErr.message})...`);
            await this.delay(1200 * attempts);
          } else {
            console.warn(`[Auto-Skip] Could not update ${title} after ${maxAttempts} attempts:`, attemptErr);
            failedCount++;
            onProgress(`[Auto-Skipped] (${i + 1}/${mangaList.length}): ${title}`);
          }
        }
      }

      await this.delay(350);
    }

    await browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
    const summary = `Done! Added ${addedCount} new manga to your MangaDex account (${skippedCount} already followed skipped${failedCount > 0 ? `, ${failedCount} unresolved` : ""}).`;
    onProgress(summary);
    return summary;
  }
};

window.MangaDexAdapter = MangaDexAdapter;
