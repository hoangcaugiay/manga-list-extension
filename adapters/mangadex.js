// adapters/mangadex.js - MangaDex Scraper Adapter (Fast Mode & Markdown/TXT Support)
const MangaDexAdapter = {
  name: "MangaDex",
  stopRequested: false,

  match(url) {
    return url.includes("mangadex.org");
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

  async authFetch(url, currentToken, retryCount = 0) {
    const headers = { "Content-Type": "application/json" };
    if (currentToken) {
      headers["Authorization"] = `Bearer ${currentToken}`;
    }

    try {
      let res = await this.fetchWithTimeout(url, { headers, credentials: "include" }, 6000);

      if (res.status === 429 && retryCount < 2) {
        console.warn("[MangaScraper] 429 Rate Limit encountered, waiting 2.5s...");
        await this.delay(2500);
        return this.authFetch(url, currentToken, retryCount + 1);
      }

      if ((res.status === 401 || res.status === 403) && retryCount === 0) {
        const tokenInfo = this.findTokenInData();
        if (tokenInfo && tokenInfo.data?.refresh_token) {
          const newToken = await this.refreshAccessToken(tokenInfo.data.refresh_token, tokenInfo.key, tokenInfo.data, tokenInfo.source);
          if (newToken) {
            headers["Authorization"] = `Bearer ${newToken}`;
            return this.authFetch(url, newToken, 1);
          }
        }
      }

      return res;
    } catch (err) {
      if (retryCount < 1) {
        await this.delay(1000);
        return this.authFetch(url, currentToken, retryCount + 1);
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

    const { mangaList: cachedList = [] } = await browser.storage.local.get("mangaList");
    const existingMap = new Map();
    for (const item of cachedList) {
      if (item && item.id) existingMap.set(item.id, item);
    }

    onProgress(`Loading catalog (Saved in cache: ${existingMap.size} manga)...`);
    let offset = 0;
    const limit = 100;
    let allManga = [];
    let total = 0;

    do {
      if (this.stopRequested) {
        onProgress("Stopped by user request.");
        return cachedList;
      }

      const res = await this.authFetch(`https://api.mangadex.org/user/follows/manga?limit=${limit}&offset=${offset}`, token);
      if (!res.ok) {
        throw new Error(`Failed to load catalog: HTTP ${res.status}`);
      }
      const json = await res.json();
      total = json.total || 0;
      allManga = allManga.concat(json.data || []);
      offset += limit;

      onProgress(`Catalog loaded: ${allManga.length}/${total} manga...`);
      await this.delay(200);
    } while (offset < total);

    if (allManga.length === 0) {
      onProgress("No manga found in bookmarks.");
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

      await browser.storage.local.set({ mangaList: result });
      return result;
    }

    // Detailed Mode
    onProgress(`Total ${allManga.length} manga (Cached: ${existingMap.size})... Fetching details`);

    const result = [];
    let newItemsCount = 0;

    for (let i = 0; i < allManga.length; i++) {
      if (this.stopRequested) {
        onProgress(`Stopped! Currently saved ${result.length}/${allManga.length} manga.`);
        await browser.storage.local.set({ mangaList: result, isScraping: false });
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
        await browser.storage.local.set({ mangaList: result });
      }

      onProgress(`Processing (${i + 1}/${allManga.length}): ${titleEn || titleJp}`);
      await this.delay(200);
    }

    await browser.storage.local.set({ mangaList: result });
    return result;
  }
};

window.MangaDexAdapter = MangaDexAdapter;
