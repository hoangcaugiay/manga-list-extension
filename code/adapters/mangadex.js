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

    if (tokenInfo.data) {
      const p = tokenInfo.data.profile || tokenInfo.data.user || tokenInfo.data;
      const profileUser = p.preferred_username || p.username || p.email || p.name;
      if (profileUser) return profileUser;
    }

    const token = await this.getAccessToken();
    if (token) {
      try {
        const res = await this.authFetch("https://api.mangadex.org/user/me", token);
        if (res.ok) {
          const json = await res.json();
          if (json.data?.attributes?.username) return json.data.attributes.username;
        }
      } catch {}
    }

    return "Active (Logged In)";
  },

  async fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  },

  findTokenInData() {
    const scanStorage = (storage, source, allowTokenFallback) => {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        try {
          const val = storage.getItem(key);
          if (!val || (!val.includes("access_token") && !key.includes("oidc") && !key.includes("token") && !key.includes("auth"))) {
            continue;
          }
          const parsed = JSON.parse(val);
          if (parsed.access_token) return { token: parsed.access_token, key, source, data: parsed };
          if (allowTokenFallback && parsed.token) return { token: parsed.token, key, source, data: parsed };
        } catch {}
      }
      return null;
    };

    return scanStorage(localStorage, "localStorage", true)
      || scanStorage(sessionStorage, "sessionStorage", false);
  },

  async cacheAuthToken(data) {
    if (!data?.access_token) return;
    try {
      await browser.storage.local.set({
        mdAuthCache: {
          access_token: data.access_token,
          refresh_token: data.refresh_token || "",
          expires_at: data.expires_at || 0
        }
      });
    } catch {}
  },

  async getAccessToken() {
    const tokenInfo = this.findTokenInData();
    if (!tokenInfo) return null;

    const { token, data, key, source } = tokenInfo;
    const now = Math.floor(Date.now() / 1000);

    if (data?.expires_at && now >= data.expires_at - 60 && data.refresh_token) {
      console.log("[MangaScraper] Token expiring soon, refreshing...");
      const refreshed = await this.refreshAccessToken(data.refresh_token, key, data, source);
      if (refreshed) return refreshed;
    }
    await this.cacheAuthToken(data);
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

      const targetStorage = source === "localStorage" ? localStorage : sessionStorage;
      targetStorage.setItem(key, JSON.stringify(data));
      await this.cacheAuthToken(data);
      return newTokens.access_token;
    } catch {
      return null;
    }
  },

  async authFetch(url, currentToken, options = {}, retryCount = 0) {
    const isRetryNum = typeof options === "number";
    const reqOptions = !isRetryNum && options && typeof options === "object" ? options : {};
    const retry = isRetryNum ? options : (retryCount || 0);

    const headers = { "Content-Type": "application/json", ...(reqOptions.headers || {}) };
    if (currentToken) headers["Authorization"] = `Bearer ${currentToken}`;

    try {
      const res = await this.fetchWithTimeout(url, { ...reqOptions, headers, credentials: "include" }, 6000);

      if (res.status === 429 && retry < 2) {
        console.warn("[MangaScraper] 429 Rate Limit encountered, waiting 2.5s...");
        await this.delay(2500);
        return this.authFetch(url, currentToken, reqOptions, retry + 1);
      }

      if ((res.status === 401 || res.status === 403) && retry === 0) {
        const tokenInfo = this.findTokenInData();
        if (tokenInfo?.data?.refresh_token) {
          const newToken = await this.refreshAccessToken(tokenInfo.data.refresh_token, tokenInfo.key, tokenInfo.data, tokenInfo.source);
          if (newToken) return this.authFetch(url, newToken, reqOptions, 1);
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

  parseLinks(linksObj) {
    if (!linksObj) return [];
    const prefixes = [
      ["mal", "https://myanimelist.net/manga/"],
      ["al", "https://anilist.co/manga/"],
      ["mu", "https://mangaupdates.com/series/"],
      ["ap", "https://www.anime-planet.com/manga/"],
      ["kt", "https://kitsu.app/manga/"]
    ];
    return prefixes
      .filter(([key]) => Boolean(linksObj[key]))
      .map(([key, prefix]) => `${prefix}${linksObj[key]}`);
  },

  pickHigherChapter(curr, next) {
    if (!curr) return next;
    const currHasNum = !isNaN(curr.num);
    const nextHasNum = !isNaN(next.num);
    if (nextHasNum && currHasNum) {
      if (next.num !== curr.num) return next.num > curr.num ? next : curr;
      return (next.ts || "") > (curr.ts || "") ? next : curr;
    }
    if (nextHasNum !== currHasNum) return nextHasNum ? next : curr;
    return (next.ts || "") > (curr.ts || "") ? next : curr;
  },

  summarizeReadChapters(readIds, chapterMetaMap) {
    const bestByLang = {};
    for (const chId of readIds) {
      const meta = chapterMetaMap.get(chId);
      if (!meta) continue;
      const lang = meta.lang || "unknown";
      bestByLang[lang] = this.pickHigherChapter(bestByLang[lang], meta);
    }

    const readChaptersByLanguage = {};
    let bestOverall = null;
    for (const [lang, entry] of Object.entries(bestByLang)) {
      readChaptersByLanguage[lang] = entry.label;
      bestOverall = this.pickHigherChapter(bestOverall, entry);
    }

    return {
      readCount: readIds.length,
      readChaptersByLanguage,
      lastReadChapter: readIds.length === 0
        ? "Unread"
        : (bestOverall ? bestOverall.label : `Read (${readIds.length} ch.)`)
    };
  },

  async fetchBatchReadMarkers(mangaItems, existingMap, onProgress) {
    const summaryMap = new Map();
    const initialToken = await this.getAccessToken();
    if (!initialToken || !mangaItems.length) return summaryMap;

    const readIdsByManga = new Map();
    const unmappedChapIds = [];
    const mangaChunkSize = 80;

    for (let i = 0; i < mangaItems.length; i += mangaChunkSize) {
      if (this.stopRequested) break;
      const chunk = mangaItems.slice(i, i + mangaChunkSize);
      const idsQuery = chunk.map(m => `ids[]=${encodeURIComponent(m.id)}`).join("&");
      const token = await this.getAccessToken();

      try {
        const res = await this.authFetch(`https://api.mangadex.org/manga/read?grouped=true&${idsQuery}`, token);
        if (res?.status === 401 || res?.status === 403) break;
        if (res?.ok) {
          const json = await res.json();
          if (Array.isArray(json.data)) {
            unmappedChapIds.push(...json.data);
          } else if (json.data && typeof json.data === "object") {
            for (const m of chunk) {
              const ids = Array.isArray(json.data[m.id]) ? json.data[m.id] : [];
              readIdsByManga.set(m.id, ids);
            }
          }
        }
      } catch (e) {
        console.warn("[MangaScraper] Read markers batch error:", e);
      }

      const done = Math.min(i + mangaChunkSize, mangaItems.length);
      onProgress(`Checking read history (${done}/${mangaItems.length})...`);
      await this.delay(180);
    }

    const chapIdsToResolve = new Set(unmappedChapIds);
    for (const m of mangaItems) {
      if (!readIdsByManga.has(m.id)) continue;
      const readIds = readIdsByManga.get(m.id);
      if (readIds.length === 0) {
        summaryMap.set(m.id, { readCount: 0, readChaptersByLanguage: {}, lastReadChapter: "Unread" });
        continue;
      }

      const prev = existingMap.get(m.id);
      const hasCachedByLang = prev?.readChaptersByLanguage && Object.keys(prev.readChaptersByLanguage).length > 0;
      const hasExactLabel = prev?.lastReadChapter && prev.lastReadChapter !== "Unread" && !/^Read \(\d+/i.test(prev.lastReadChapter);
      if (prev?.readCount === readIds.length && hasCachedByLang && hasExactLabel) {
        summaryMap.set(m.id, {
          readCount: prev.readCount,
          readChaptersByLanguage: prev.readChaptersByLanguage,
          lastReadChapter: prev.lastReadChapter
        });
        continue;
      }

      readIds.forEach(chId => chapIdsToResolve.add(chId));
    }

    const chapterMetaMap = new Map();
    const resolveList = Array.from(chapIdsToResolve);
    const ratingsQuery = "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic";

    for (let i = 0; i < resolveList.length; i += 100) {
      if (this.stopRequested) break;
      const chunk = resolveList.slice(i, i + 100);
      const idsQuery = chunk.map(id => `ids[]=${encodeURIComponent(id)}`).join("&");
      try {
        const res = await this.fetchWithTimeout(`https://api.mangadex.org/chapter?limit=100&${ratingsQuery}&${idsQuery}`, {}, 6000);
        if (res.ok) {
          const json = await res.json();
          for (const ch of (json.data || [])) {
            const chAttr = ch.attributes || {};
            const rawChap = chAttr.chapter !== null && chAttr.chapter !== undefined ? String(chAttr.chapter).trim() : "";
            const label = rawChap || chAttr.title?.trim() || "Oneshot";
            const parsedNum = rawChap !== "" ? parseFloat(rawChap) : NaN;
            const ts = chAttr.readableAt || chAttr.publishAt || chAttr.createdAt || "";
            const lang = chAttr.translatedLanguage || "unknown";
            const mangaId = ch.relationships?.find(r => r.type === "manga")?.id || "";
            chapterMetaMap.set(ch.id, { label, num: parsedNum, lang, ts, mangaId });

            if (unmappedChapIds.length > 0 && mangaId) {
              const list = readIdsByManga.get(mangaId) || [];
              if (!list.includes(ch.id)) list.push(ch.id);
              readIdsByManga.set(mangaId, list);
            }
          }
        }
      } catch (e) {
        console.warn("[MangaScraper] Read chapter detail batch error:", e);
      }

      const done = Math.min(i + 100, resolveList.length);
      onProgress(`Resolving read chapter details (${done}/${resolveList.length})...`);
      await this.delay(180);
    }

    for (const [mId, readIds] of readIdsByManga.entries()) {
      if (!summaryMap.has(mId)) {
        summaryMap.set(mId, this.summarizeReadChapters(readIds, chapterMetaMap));
      }
    }

    return summaryMap;
  },

  async scrapeLibrary(onProgress, options = {}) {
    this.stopRequested = false;
    const fetchDetails = options.fetchDetails !== false;
    const token = await this.getAccessToken();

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
      if (item?.id) existingMap.set(item.id, item);
    }

    onProgress(`Loading catalog (Saved in cache: ${existingMap.size} manga)...`);
    let offset = 0;
    const limit = 100;
    let allManga = [];
    let totalFollows = 0;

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

    const loadedIds = new Set(allManga.map(m => m.id));
    const missingIds = Object.keys(statusMap).filter(id => !loadedIds.has(id));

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
        const ratingsQuery = "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic";
        try {
          const res = await this.authFetch(`https://api.mangadex.org/manga?limit=100&${ratingsQuery}&${idsQuery}`, token);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json.data)) allManga = allManga.concat(json.data);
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

    const chapterInfoMap = new Map();
    const latestChapIds = Array.from(new Set(
      allManga.map(m => m.attributes?.latestUploadedChapter).filter(Boolean)
    ));
    for (let i = 0; i < latestChapIds.length; i += 100) {
      if (this.stopRequested) break;
      const chunk = latestChapIds.slice(i, i + 100);
      const idsQuery = chunk.map(id => `ids[]=${encodeURIComponent(id)}`).join("&");
      try {
        const res = await this.fetchWithTimeout(`https://api.mangadex.org/chapter?limit=100&${idsQuery}`, {}, 5000);
        if (res.ok) {
          const json = await res.json();
          for (const ch of (json.data || [])) {
            const chAttr = ch.attributes || {};
            const ts = chAttr.readableAt || chAttr.publishAt || chAttr.createdAt || "";
            const label = chAttr.chapter || chAttr.title || "Oneshot";
            chapterInfoMap.set(ch.id, { ts, label });
          }
        }
      } catch {}
      onProgress(`Loading latest chapter dates (${Math.min(i + 100, latestChapIds.length)}/${latestChapIds.length})...`);
      await this.delay(180);
    }

    const extractAllTitles = (attr) => {
      const seen = new Set();
      const list = [];
      const pushTitle = (val) => {
        if (typeof val !== "string") return;
        const clean = val.trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          list.push(clean);
        }
      };
      Object.values(attr.title || {}).forEach(pushTitle);
      if (Array.isArray(attr.altTitles)) {
        for (const altObj of attr.altTitles) {
          if (typeof altObj === "string") pushTitle(altObj);
          else if (altObj && typeof altObj === "object") Object.values(altObj).forEach(pushTitle);
        }
      }
      return list;
    };

    const readSummaryMap = this.stopRequested
      ? new Map()
      : await this.fetchBatchReadMarkers(allManga, existingMap, onProgress);

    const buildItem = (item) => {
      const id = item.id;
      const attr = item.attributes || {};
      const titleObj = attr.title || {};
      const altTitles = Array.isArray(attr.altTitles) ? attr.altTitles : [];

      const titleJp = titleObj.ja || altTitles.find(a => a?.ja)?.ja || titleObj["ja-ro"] || "";
      const titleEn = titleObj.en || altTitles.find(a => a?.en)?.en || Object.values(titleObj)[0] || "";
      const chapInfo = attr.latestUploadedChapter ? chapterInfoMap.get(attr.latestUploadedChapter) : null;
      const readSummary = readSummaryMap.get(id);

      return {
        id,
        titleJp,
        titleEn,
        altTitles: extractAllTitles(attr),
        totalChapters: attr.lastChapter || chapInfo?.label || "Unknown",
        lastReadChapter: readSummary ? readSummary.lastReadChapter : "Unread",
        readChaptersByLanguage: readSummary ? readSummary.readChaptersByLanguage : {},
        readCount: readSummary ? readSummary.readCount : 0,
        status: statusMap[id] || "reading",
        externalLinks: this.parseLinks(attr.links, id),
        url: `https://mangadex.org/title/${id}`,
        createdAt: attr.createdAt || "",
        updatedAt: attr.updatedAt || "",
        latestChapterUpdatedAt: chapInfo?.ts || "",
        addedAt: new Date().toISOString()
      };
    };

    // Preserve cached fields (coverUrl, latestChaptersByLanguage, availableLanguages, addedAt)
    const mergeWithCached = (prev, fresh, hasReadSync) => {
      if (!prev) return fresh;
      const useFreshRead = hasReadSync && (fresh.readCount > 0 || !prev.manualRead);
      return {
        ...prev,
        ...fresh,
        titleJp: fresh.titleJp || prev.titleJp || "",
        titleEn: fresh.titleEn || prev.titleEn || "",
        altTitles: fresh.altTitles?.length ? fresh.altTitles : (prev.altTitles || []),
        totalChapters: fresh.totalChapters !== "Unknown" ? fresh.totalChapters : (prev.totalChapters || "Unknown"),
        lastReadChapter: useFreshRead
          ? (fresh.readCount > 0 ? fresh.lastReadChapter : "Unread")
          : ((prev.lastReadChapter && prev.lastReadChapter !== "Unread") ? prev.lastReadChapter : fresh.lastReadChapter),
        readChaptersByLanguage: useFreshRead
          ? fresh.readChaptersByLanguage
          : (prev.readChaptersByLanguage || fresh.readChaptersByLanguage || {}),
        readCount: useFreshRead ? fresh.readCount : (prev.readCount || 0),
        manualRead: useFreshRead && fresh.readCount > 0 ? false : Boolean(prev.manualRead),
        externalLinks: fresh.externalLinks.length > 0 ? fresh.externalLinks : (prev.externalLinks || []),
        createdAt: fresh.createdAt || prev.createdAt || "",
        updatedAt: fresh.updatedAt || prev.updatedAt || "",
        latestChapterUpdatedAt: fresh.latestChapterUpdatedAt || prev.latestChapterUpdatedAt || "",
        addedAt: prev.addedAt || fresh.addedAt
      };
    };

    onProgress(`${fetchDetails ? "Compiling" : "Fast Mode: Compiling"} ${allManga.length} manga titles, links & read progress...`);
    const result = allManga.map(item => mergeWithCached(existingMap.get(item.id), buildItem(item), readSummaryMap.has(item.id)));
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
      if (!statusRes.ok) {
        throw new Error(`Failed to read current library: HTTP ${statusRes.status}`);
      }
      const json = await statusRes.json();
      Object.assign(statusMap, json.statuses || {});
    } catch (e) {
      throw new Error("Could not access MangaDex library: " + e.message);
    }

    const totalInAccount = Object.keys(statusMap).length;
    onProgress(`Account has ${totalInAccount} manga. Comparing with ${mangaList.length} items (Starting from #${startIndex + 1})...`);

    let addedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

    const resolveMangaId = async (item) => {
      if (item.id && uuidRegex.test(item.id)) return item.id;
      const urlMatch = item.url?.match(/\/title\/([0-9a-fA-F-]{36})/);
      if (urlMatch) return urlMatch[1];

      const query = item.titleEn || item.titleJp;
      if (!query) return "";

      let resolved = "";
      try {
        const searchRes = await this.fetchWithTimeout(`https://api.mangadex.org/manga?limit=1&title=${encodeURIComponent(query)}`, {}, 4000);
        if (searchRes.ok) {
          const searchJson = await searchRes.json();
          resolved = searchJson.data?.[0]?.id || "";
        }
      } catch {}
      await this.delay(150);
      return resolved;
    };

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
      const mangaId = await resolveMangaId(item);

      if (!mangaId) {
        failedCount++;
        onProgress(`[Skipped - Cannot resolve ID] (${i + 1}/${mangaList.length}): ${title}`);
        continue;
      }

      if (statusMap[mangaId]) {
        skippedCount++;
        if (skippedCount % 5 === 0 || i === mangaList.length - 1) {
          onProgress(`[Skipped - Already in Library] (${i + 1}/${mangaList.length}): ${title}`);
        }
        continue;
      }

      const targetStatus = item.status || "reading";
      onProgress(`[Adding ${addedCount + 1}] (${i + 1}/${mangaList.length}): ${title} -> ${targetStatus}`);

      let itemSuccess = false;
      let attempts = 0;
      const maxAttempts = 3;

      while (!itemSuccess && attempts < maxAttempts && !this.stopRequested) {
        attempts++;
        let watchdogTimer;

        try {
          const singleAttempt = async () => {
            if (i > 0 && i % 25 === 0) {
              const freshToken = await this.getAccessToken();
              if (freshToken) token = freshToken;
            }

            const statusRes = await this.authFetch(`https://api.mangadex.org/manga/${mangaId}/status`, token, {
              method: "POST",
              body: JSON.stringify({ status: targetStatus })
            });

            if (statusRes.status === 429) {
              const retryAfter = parseInt(statusRes.headers?.get("Retry-After") || "5", 10);
              const waitMs = Math.min(Math.max(retryAfter, 4), 30) * 1000;
              onProgress(`[Rate Limit 429] Auto-waiting ${waitMs / 1000}s to resume...`);
              await this.delay(waitMs);
              throw new Error("HTTP 429 Rate Limited");
            }

            if (statusRes.status === 401 || statusRes.status === 403) {
              onProgress("[Session Refresh] Renewing access token...");
              const freshToken = await this.getAccessToken();
              if (freshToken) token = freshToken;
              throw new Error("HTTP 401 Expired Token");
            }

            // Drain response body to prevent socket connection pool leaks
            await statusRes.text().catch(() => "");
            if (!statusRes.ok) {
              throw new Error(`HTTP ${statusRes.status}`);
            }

            statusMap[mangaId] = targetStatus;
            addedCount++;
            itemSuccess = true;
          };

          // 7s hard watchdog prevents stalled network calls from hanging the loop
          await Promise.race([
            singleAttempt(),
            new Promise((_, reject) => {
              watchdogTimer = setTimeout(() => reject(new Error("Timeout (network stalled)")), 7000);
            })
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
        } finally {
          clearTimeout(watchdogTimer);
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
