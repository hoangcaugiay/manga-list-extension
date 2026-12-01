if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}

const siteUrlInput = document.getElementById("siteUrl");
const accountSelect = document.getElementById("accountSelect");
const btnSaveAccount = document.getElementById("btnSaveAccount");
const btnDeleteAccount = document.getElementById("btnDeleteAccount");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const fetchDetailsCheckbox = document.getElementById("fetchDetails");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const btnStart = document.getElementById("btnStart");
const btnStop = document.getElementById("btnStop");
const btnSyncAccount = document.getElementById("btnSyncAccount");
const btnImport = document.getElementById("btnImport");
const fileImportInput = document.getElementById("fileImportInput");
const importModal = document.getElementById("importModal");
const importModalDesc = document.getElementById("importModalDesc");
const btnImportSyncAccount = document.getElementById("btnImportSyncAccount");
const btnImportMerge = document.getElementById("btnImportMerge");
const btnImportReplace = document.getElementById("btnImportReplace");
const btnImportCancel = document.getElementById("btnImportCancel");
const btnExportTxt = document.getElementById("btnExportTxt");
const btnExportMd = document.getElementById("btnExportMd");
const btnExportCsv = document.getElementById("btnExportCsv");
const btnExportJson = document.getElementById("btnExportJson");
const btnClear = document.getElementById("btnClear");
const btnOpenLibrary = document.getElementById("btnOpenLibrary");
const savedCountSpan = document.getElementById("savedCount");
const statusDiv = document.getElementById("status");
const btnStartText = document.getElementById("btnStartText");
const progressTrack = document.getElementById("progressTrack");
const btnTogglePwd = document.getElementById("btnTogglePwd");
const customAccountSelect = document.getElementById("customAccountSelect");
const customAccountTrigger = document.getElementById("customAccountTrigger");
const customAccountSelectedText = document.getElementById("customAccountSelectedText");
const customAccountOptions = document.getElementById("customAccountOptions");
const mismatchWebUser = document.getElementById("mismatchWebUser");

const DEFAULT_ACCOUNT_LABEL = "-- Select or add new --";

let accounts = [];
let isCurrentlyScraping = false;
let currentMangaCount = 0;
let pendingImportItems = [];
let pendingImportFileName = "";

function normalizeAccountKey(user) {
  if (!user) return "default";
  return String(user).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
}

function getCurrentAccountKey() {
  return normalizeAccountKey((accountSelect.value || usernameInput.value).trim());
}

async function getAccountMangaList(accountKey) {
  const key = `mangaList_${accountKey}`;
  const res = await browser.storage.local.get([key, "mangaList"]);
  if (Array.isArray(res[key])) return res[key];

  // Migrate legacy global mangaList into account-scoped key when unassigned or matching
  if (Array.isArray(res.mangaList) && res.mangaList.length > 0) {
    const { savedUsername } = await browser.storage.local.get("savedUsername");
    if (!savedUsername || normalizeAccountKey(savedUsername) === accountKey) {
      await browser.storage.local.set({ [key]: res.mangaList });
      return res.mangaList;
    }
  }
  return [];
}

async function setAccountMangaList(accountKey, list) {
  await browser.storage.local.set({
    [`mangaList_${accountKey}`]: list,
    mangaList: list
  });
}

async function removeAccountMangaList(accountKey) {
  await browser.storage.local.remove([`mangaList_${accountKey}`, "mangaList"]);
}

async function refreshAccountLibraryUI() {
  const list = await getAccountMangaList(getCurrentAccountKey());
  currentMangaCount = list.length;
  savedCountSpan.textContent = `Saved: ${currentMangaCount} manga`;
  updateUIState();
  return list;
}

const iconSpan = (name, size = 16) =>
  `<img class="ui-icon ui-icon-${size}" src="../icons/${name}.svg" width="${size}" height="${size}" alt="">`;

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  btnThemeToggle.innerHTML = iconSpan(isDark ? "sun" : "moon", 16);
  btnThemeToggle.title = isDark ? "Switch to Light theme" : "Switch to Dark theme";
}

btnThemeToggle.addEventListener("click", async () => {
  const newTheme = document.body.classList.toggle("dark") ? "dark" : "light";
  applyTheme(newTheme);
  await browser.storage.local.set({ theme: newTheme });
});

btnTogglePwd?.addEventListener("click", () => {
  const isPwd = passwordInput.type === "password";
  passwordInput.type = isPwd ? "text" : "password";
  btnTogglePwd.setAttribute("aria-label", isPwd ? "Hide password" : "Show password");
  btnTogglePwd.innerHTML = iconSpan(isPwd ? "eye-off" : "eye", 16);
});

function updateUIState() {
  btnStart.disabled = isCurrentlyScraping;
  btnStart.classList.toggle("running", isCurrentlyScraping);
  if (btnStartText) btnStartText.textContent = isCurrentlyScraping ? "Scraping..." : "Start Scrape";
  progressTrack?.classList.toggle("active", isCurrentlyScraping);
  btnStop.disabled = !isCurrentlyScraping;

  siteUrlInput.disabled = isCurrentlyScraping;
  usernameInput.disabled = isCurrentlyScraping;
  passwordInput.disabled = isCurrentlyScraping;
  fetchDetailsCheckbox.disabled = isCurrentlyScraping;
  btnSaveAccount.disabled = isCurrentlyScraping;
  customAccountSelect?.classList.toggle("disabled", isCurrentlyScraping);

  btnDeleteAccount.disabled = isCurrentlyScraping || !accountSelect.value;

  const canExport = !isCurrentlyScraping && currentMangaCount > 0;
  btnExportTxt.disabled = !canExport;
  btnExportMd.disabled = !canExport;
  btnExportCsv.disabled = !canExport;
  btnExportJson.disabled = !canExport;
  btnClear.disabled = !canExport;

  if (btnImport) btnImport.disabled = isCurrentlyScraping;
  if (btnSyncAccount) {
    btnSyncAccount.style.display = currentMangaCount > 0 ? "inline-flex" : "none";
    btnSyncAccount.disabled = isCurrentlyScraping;
  }
}

function closeCustomSelect() {
  customAccountSelect?.classList.remove("open");
  customAccountSelect?.closest(".field")?.classList.remove("field-dropdown-open");
}

customAccountTrigger?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (isCurrentlyScraping) return;
  const isOpen = customAccountSelect?.classList.toggle("open");
  customAccountSelect?.closest(".field")?.classList.toggle("field-dropdown-open", isOpen);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("#customAccountSelect")) closeCustomSelect();
});

function upsertAccount(username, password) {
  const idx = accounts.findIndex(a => a.username === username);
  if (idx >= 0) {
    accounts[idx].password = password;
  } else {
    accounts.push({ username, password });
  }
}

function renderAccounts(selectedUsername = "") {
  accountSelect.innerHTML = `<option value="">${DEFAULT_ACCOUNT_LABEL}</option>`;
  if (customAccountOptions) customAccountOptions.innerHTML = "";

  const addCustomOption = (value, label, isSelected) => {
    if (!customAccountOptions) return;
    const el = document.createElement("div");
    el.className = "custom-option" + (isSelected ? " selected" : "");
    el.textContent = label;
    el.addEventListener("click", () => {
      accountSelect.value = value;
      accountSelect.dispatchEvent(new Event("change"));
      if (customAccountSelectedText) customAccountSelectedText.textContent = label;
      closeCustomSelect();
    });
    customAccountOptions.appendChild(el);
  };

  addCustomOption("", DEFAULT_ACCOUNT_LABEL, !selectedUsername);
  let currentTitle = DEFAULT_ACCOUNT_LABEL;

  accounts.forEach((acc) => {
    const isSelected = acc.username === selectedUsername;
    const opt = document.createElement("option");
    opt.value = acc.username;
    opt.textContent = acc.username;
    if (isSelected) {
      opt.selected = true;
      currentTitle = acc.username;
    }
    accountSelect.appendChild(opt);
    addCustomOption(acc.username, acc.username, isSelected);
  });

  if (customAccountSelectedText) customAccountSelectedText.textContent = currentTitle;
  updateUIState();
}

accountSelect.addEventListener("change", async () => {
  const selectedUser = accountSelect.value;
  const displayLabel = selectedUser || DEFAULT_ACCOUNT_LABEL;
  if (customAccountSelectedText) customAccountSelectedText.textContent = displayLabel;
  if (customAccountOptions) {
    Array.from(customAccountOptions.children).forEach((el) => {
      el.classList.toggle("selected", el.textContent === displayLabel);
    });
  }

  updateUIState();

  if (!selectedUser) {
    usernameInput.value = "";
    passwordInput.value = "";
    await browser.storage.local.set({ savedUsername: "", lastPassword: "" });
    await refreshAccountLibraryUI();
    checkActiveWebSession();
    return;
  }

  const found = accounts.find(a => a.username === selectedUser);
  if (found) {
    usernameInput.value = found.username;
    passwordInput.value = found.password || "";
    await browser.storage.local.set({
      savedUsername: found.username,
      lastPassword: found.password || ""
    });
    const list = await refreshAccountLibraryUI();
    setStatus(`Selected account: ${found.username} (${list.length} manga saved).`);
  }
  checkActiveWebSession();
});

btnSaveAccount.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  if (!username) {
    setStatus("Please enter username/email to save.");
    return;
  }

  upsertAccount(username, password);
  await browser.storage.local.set({ savedAccounts: accounts, savedUsername: username, lastPassword: password });
  renderAccounts(username);
  await refreshAccountLibraryUI();
  setStatus(`Account ${username} saved successfully.`);
});

btnDeleteAccount.addEventListener("click", async () => {
  const selectedUser = accountSelect.value;
  if (!selectedUser) {
    setStatus("Please select an account from the list to remove.");
    return;
  }

  if (confirm(`Are you sure you want to delete account "${selectedUser}" and its cached manga?`)) {
    accounts = accounts.filter(a => a.username !== selectedUser);
    await browser.storage.local.set({ savedAccounts: accounts });
    await removeAccountMangaList(normalizeAccountKey(selectedUser));
    renderAccounts("");
    usernameInput.value = "";
    passwordInput.value = "";
    await refreshAccountLibraryUI();
    setStatus(`Account ${selectedUser} deleted.`);
  }
});

async function isIncognitoWindow() {
  if (Boolean(browser.extension?.inIncognitoContext || globalThis.chrome?.extension?.inIncognitoContext)) {
    return true;
  }
  try {
    const win = await browser.windows.getCurrent();
    if (win?.incognito) return true;
  } catch {}
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.incognito) return true;
  } catch {}
  return false;
}

browser.storage.local.get([
  "theme",
  "savedSiteUrl",
  "savedAccounts",
  "savedUsername",
  "lastPassword",
  "fetchDetails",
  "scrapeStatus",
  "mangaList",
  "isScraping",
  "syncIncognito"
]).then(async (res) => {
  applyTheme(res.theme || "dark");
  siteUrlInput.value = res.savedSiteUrl || "https://mangadex.org/";

  accounts = Array.isArray(res.savedAccounts) ? res.savedAccounts : [];
  if (res.savedUsername && !accounts.some(a => a.username === res.savedUsername)) {
    accounts.push({ username: res.savedUsername, password: res.lastPassword || "" });
  }
  renderAccounts(res.savedUsername || "");

  if (res.savedUsername) usernameInput.value = res.savedUsername;
  if (res.lastPassword) passwordInput.value = res.lastPassword;
  fetchDetailsCheckbox.checked = res.fetchDetails === true;

  await refreshAccountLibraryUI();

  const isCurrentIncognito = await isIncognitoWindow();
  const isSameContext = res.syncIncognito === undefined || res.syncIncognito === isCurrentIncognito;
  isCurrentlyScraping = Boolean(res.isScraping && isSameContext);

  let initialStatus = res.scrapeStatus;
  if (res.isScraping && !isSameContext) {
    setStatus(`Ready (Sync in progress in ${res.syncIncognito ? "Private" : "Main"} window)`);
  } else if (initialStatus) {
    if (/^(Completed|Error|Ready|Done|Cache cleared)/.test(initialStatus)) {
      isCurrentlyScraping = false;
      browser.storage.local.set({ isScraping: false });
    }
    // Migrate legacy Vietnamese status messages to English
    if (/Hoàn tất! Đã lưu (\d+) truyện/i.test(initialStatus)) {
      initialStatus = initialStatus.replace(/Hoàn tất! Đã lưu (\d+) truyện trong bộ nhớ\./i, "Completed! Saved $1 manga in storage.");
      browser.storage.local.set({ scrapeStatus: initialStatus });
    } else if (/Đã chọn tài khoản:\s*(.+)/i.test(initialStatus)) {
      initialStatus = initialStatus.replace(/Đã chọn tài khoản:\s*(.+)/i, "Selected account: $1");
      browser.storage.local.set({ scrapeStatus: initialStatus });
    } else if (/[\u00C0-\u1EF9]/.test(initialStatus)) {
      initialStatus = `Completed! Saved ${currentMangaCount} manga in storage.`;
      browser.storage.local.set({ scrapeStatus: initialStatus });
    }
    setStatus(initialStatus);
  } else if (currentMangaCount > 0) {
    setStatus(`Ready: ${currentMangaCount} manga in storage.`);
  }

  updateUIState();
  checkActiveWebSession();
});

async function checkActiveWebSession() {
  const sessionDot = document.getElementById("sessionDot");
  const sessionText = document.getElementById("sessionText");
  const accountMismatchWarning = document.getElementById("accountMismatchWarning");

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url?.includes("mangadex.org")) {
      if (sessionDot) sessionDot.className = "session-dot dot-gray";
      if (sessionText) sessionText.textContent = "Web session: Not on MangaDex";
      if (accountMismatchWarning) accountMismatchWarning.style.display = "none";
      return;
    }

    const res = await browser.tabs.sendMessage(tab.id, { action: "GET_CURRENT_USER" }).catch(() => null);
    if (res?.username) {
      if (sessionDot) sessionDot.className = "session-dot dot-green";
      if (sessionText) sessionText.textContent = `Web session: ${res.username}`;

      const selectedAccount = (accountSelect.value || usernameInput.value).trim();
      const isMismatch = selectedAccount
        && !selectedAccount.toLowerCase().includes(res.username.toLowerCase())
        && !res.username.toLowerCase().includes(selectedAccount.toLowerCase());

      if (accountMismatchWarning) {
        if (isMismatch) {
          if (mismatchWebUser) mismatchWebUser.textContent = res.username;
          accountMismatchWarning.style.display = "block";
        } else {
          accountMismatchWarning.style.display = "none";
        }
      }
    } else {
      if (sessionDot) sessionDot.className = "session-dot dot-amber";
      if (sessionText) sessionText.textContent = "Web session: Not logged in";
      if (accountMismatchWarning) accountMismatchWarning.style.display = "none";
    }
  } catch {
    if (sessionDot) sessionDot.className = "session-dot dot-gray";
    if (sessionText) sessionText.textContent = "Web session: Unknown";
  }
}

document.getElementById("btnSwitchToWebAccount")?.addEventListener("click", async (e) => {
  e.preventDefault();
  const targetUser = mismatchWebUser?.textContent?.trim();
  if (!targetUser) return;

  const targetLower = targetUser.toLowerCase();
  const found = accounts.find((a) => {
    const u = a.username.toLowerCase();
    return u === targetLower || u.includes(targetLower) || targetLower.includes(u);
  });

  const newUsername = found ? found.username : targetUser;
  if (!accounts.some(a => a.username === newUsername)) {
    accounts.push({ username: newUsername, password: "" });
    await browser.storage.local.set({ savedAccounts: accounts });
  }

  renderAccounts(newUsername);
  usernameInput.value = newUsername;
  passwordInput.value = found?.password || "";
  await browser.storage.local.set({ savedUsername: newUsername, lastPassword: found?.password || "" });
  const list = await refreshAccountLibraryUI();
  checkActiveWebSession();
  setStatus(`Switched to account: ${newUsername} (${list.length} manga saved).`);
});

fetchDetailsCheckbox.addEventListener("change", () => {
  browser.storage.local.set({ fetchDetails: fetchDetailsCheckbox.checked });
});

browser.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;

  const isCurrentIncognito = await isIncognitoWindow();
  const { syncIncognito, isScraping } = await browser.storage.local.get(["syncIncognito", "isScraping"]);
  const isSameContext = syncIncognito === undefined || syncIncognito === isCurrentIncognito;

  const currentKey = `mangaList_${getCurrentAccountKey()}`;
  if (changes[currentKey] || changes.mangaList) {
    await refreshAccountLibraryUI();
  }
  if (changes.isScraping !== undefined) {
    isCurrentlyScraping = Boolean(changes.isScraping.newValue) && isSameContext;
    updateUIState();
  }
  if (changes.scrapeStatus) {
    if (isSameContext) {
      setStatus(changes.scrapeStatus.newValue);
    } else if (isScraping) {
      setStatus(`Ready (Sync running in ${syncIncognito ? "Private" : "Main"} window)`);
    }
  }
});

function setStatus(text) {
  statusDiv.textContent = text;
}

async function failScrapingState(statusMsg) {
  setStatus(statusMsg);
  isCurrentlyScraping = false;
  await browser.storage.local.set({ isScraping: false });
  updateUIState();
}

btnStart.addEventListener("click", async () => {
  const siteUrl = siteUrlInput.value.trim() || "https://mangadex.org/";
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const fetchDetails = fetchDetailsCheckbox.checked;

  if (username) {
    upsertAccount(username, password);
    renderAccounts(username);
  }

  const isCurrentIncognito = await isIncognitoWindow();
  isCurrentlyScraping = true;
  updateUIState();

  await browser.storage.local.set({
    savedSiteUrl: siteUrl,
    savedAccounts: accounts,
    savedUsername: username,
    lastPassword: password,
    fetchDetails,
    isScraping: true,
    syncIncognito: isCurrentIncognito
  });
  setStatus("Connecting to MangaDex...");

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    await failScrapingState("Browser tab not found.");
    return;
  }

  const isTargetSite = tab.url && (tab.url.includes("mangadex.org") || tab.url.includes("auth.mangadex.org"));
  if (!isTargetSite) {
    await failScrapingState("Opening MangaDex website... Please log in and click Start Scrape again.");
    await browser.tabs.update(tab.id, { url: siteUrl });
    return;
  }

  try {
    const res = await browser.tabs.sendMessage(tab.id, {
      action: "START_SCRAPE",
      payload: { siteUrl, username, password, fetchDetails, accountKey: getCurrentAccountKey() }
    });
    if (res?.error) await failScrapingState(res.error);
  } catch {
    await failScrapingState("Please refresh (F5) the MangaDex tab and try again.");
  }
});

btnStop.addEventListener("click", async () => {
  const isCurrentIncognito = await isIncognitoWindow();
  const { syncIncognito } = await browser.storage.local.get("syncIncognito");
  if (syncIncognito !== undefined && syncIncognito !== isCurrentIncognito) {
    if (!confirm(`Sync was started from the ${syncIncognito ? "Private" : "Main"} window. Do you really want to stop it from here?`)) {
      return;
    }
  }

  setStatus("Stop requested...");
  isCurrentlyScraping = false;
  updateUIState();
  await browser.storage.local.remove(["activeSyncItems", "activeSyncIndex", "syncIncognito"]);
  await browser.storage.local.set({ isScraping: false, scrapeStatus: "Stopped by user." });

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    browser.tabs.sendMessage(tab.id, { action: "STOP_SCRAPE" }).catch(() => {});
  }
});

btnClear.addEventListener("click", async () => {
  const accountKey = getCurrentAccountKey();
  const displayName = accountSelect.value || usernameInput.value || "current account";
  if (confirm(`Are you sure you want to clear saved manga cache for account "${displayName}"?`)) {
    await removeAccountMangaList(accountKey);
    currentMangaCount = 0;
    savedCountSpan.textContent = "Saved: 0 manga";
    setStatus(`Cache cleared for ${displayName}. Other accounts remain untouched.`);
    updateUIState();
  }
});

btnOpenLibrary?.addEventListener("click", () => {
  browser.tabs.create({ url: browser.runtime.getURL("pages/library.html") });
});

function buildGroupedText(mangaList) {
  const statusDisplayNames = {
    reading: "Reading",
    on_hold: "On-Hold",
    plan_to_read: "Plan to Read",
    completed: "Completed",
    dropped: "Dropped",
    re_reading: "Re-reading"
  };

  const groups = {};
  for (const item of mangaList) {
    const groupName = statusDisplayNames[item.status || "reading"] || "Reading";
    (groups[groupName] ||= []).push(item);
  }

  const preferredOrder = ["Reading", "On-Hold", "Plan to Read", "Completed", "Dropped", "Re-reading"];
  const orderedGroups = [
    ...preferredOrder,
    ...Object.keys(groups).filter(g => !preferredOrder.includes(g))
  ];

  const lines = [];
  for (const groupName of orderedGroups) {
    const items = groups[groupName];
    if (!items?.length) continue;
    lines.push(`### ${groupName}`);
    for (const item of items) {
      lines.push(`# ${item.titleEn || item.titleJp || "Untitled"}`);
      const links = item.externalLinks?.length ? item.externalLinks : [item.url];
      lines.push(...links);
    }
  }

  return lines.join("\n");
}

async function exportAccountData(getFilename, mimeType, buildContent) {
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga data to export for account "${accountKey}"!`);
    return;
  }
  const filename = getFilename(accountKey);
  downloadBlob(new Blob([buildContent(mangaList)], { type: mimeType }), filename);
  setStatus(`Exported ${mangaList.length} manga to ${filename}`);
}

btnExportTxt.addEventListener("click", () =>
  exportAccountData(k => `manga_list_${k}.txt`, "text/plain;charset=utf-8;", buildGroupedText)
);

btnExportMd.addEventListener("click", () =>
  exportAccountData(k => `manga_list_${k}.md`, "text/markdown;charset=utf-8;", buildGroupedText)
);

btnExportCsv.addEventListener("click", () =>
  exportAccountData(k => `mangadex_library_${k}.csv`, "text/csv;charset=utf-8;", (mangaList) => {
    const headers = ["Japanese Title", "English Title", "Status", "Total Chapters", "Last Read Chapter", "URL", "Links (MAL/AniList/MU)"];
    const rows = mangaList.map(item => [
      escapeCsv(item.titleJp || ""),
      escapeCsv(item.titleEn || ""),
      escapeCsv(item.status || "reading"),
      item.totalChapters ?? "",
      item.lastReadChapter ?? "",
      escapeCsv(item.url || ""),
      escapeCsv((item.externalLinks || []).join(" | "))
    ]);
    return "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
  })
);

btnExportJson.addEventListener("click", () =>
  exportAccountData(k => `manga_list_${k}.json`, "application/json", list => JSON.stringify(list, null, 2))
);

function escapeCsv(str) {
  return `"${String(str).replace(/"/g, '""')}"`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

const STATUS_MATCHERS = [
  [["re_reading", "rereading"], "re_reading"],
  [["reading"], "reading"],
  [["completed", "finish"], "completed"],
  [["hold", "on_hold"], "on_hold"],
  [["plan", "plan_to_read"], "plan_to_read"],
  [["drop", "dropped"], "dropped"]
];

function normalizeStatus(raw) {
  if (!raw) return "reading";
  const s = String(raw).toLowerCase().trim().replace(/[\s-]+/g, "_");
  const matched = STATUS_MATCHERS.find(([tokens]) => tokens.some(t => s.includes(t)));
  return matched ? matched[1] : "reading";
}

function generateSimpleId(seed) {
  let hash = 0;
  const str = String(seed || Math.random());
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, "0");
  return `import-${hex}-${Math.random().toString(16).slice(2, 6)}`;
}

function extractMangaDexId(url) {
  return url?.match(/\/title\/([0-9a-fA-F-]+)/)?.[1] || "";
}

function parseJsonManga(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    return null;
  }

  const items = Array.isArray(data) ? data : (data.mangaList || data.data || data.items || []);
  if (!Array.isArray(items) || items.length === 0) return null;

  const result = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const titleEn = (item.titleEn || item.title || item.name || "").trim();
    const titleJp = (item.titleJp || "").trim();
    if (!titleEn && !titleJp) continue;

    const url = item.url || "";
    const id = item.id || extractMangaDexId(url) || generateSimpleId(url || titleEn || titleJp);

    result.push({
      id,
      titleEn,
      titleJp,
      status: normalizeStatus(item.status),
      totalChapters: item.totalChapters ?? "Unknown",
      lastReadChapter: item.lastReadChapter ?? "Unread",
      url,
      externalLinks: Array.isArray(item.externalLinks) ? item.externalLinks : [],
      ...(Array.isArray(item.altTitles) ? { altTitles: item.altTitles } : {}),
      ...(item.createdAt ? { createdAt: item.createdAt } : {}),
      ...(item.updatedAt ? { updatedAt: item.updatedAt } : {}),
      ...(item.latestChapterUpdatedAt ? { latestChapterUpdatedAt: item.latestChapterUpdatedAt } : {}),
      ...(item.addedAt ? { addedAt: item.addedAt } : {})
    });
  }

  return result.length > 0 ? result : null;
}

function parseCsvManga(content) {
  const text = content.charCodeAt(0) === 0xFEFF ? content.slice(1) : content;

  const rows = [];
  let currentRow = [];
  let currentField = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      currentRow.push(currentField);
      currentField = "";
    } else if ((char === "\r" || char === "\n") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") i++;
      currentRow.push(currentField);
      currentField = "";
      if (currentRow.length > 0 && currentRow.some(f => f.trim() !== "")) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some(f => f.trim() !== "")) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) return null;

  const header = rows[0].map(h => h.trim().toLowerCase());
  const jpIdx = header.findIndex(h => h.includes("japanese") || h === "titlejp");
  const enIdx = header.findIndex(h => h.includes("english") || h.includes("title") || h === "titleen");
  const statusIdx = header.findIndex(h => h.includes("status"));
  const totalIdx = header.findIndex(h => h.includes("total"));
  const readIdx = header.findIndex(h => h.includes("last read") || h.includes("read chapter"));
  const urlIdx = header.findIndex(h => h.includes("url") || h.includes("link"));
  const extIdx = header.findIndex(h => h.includes("mal") || h.includes("links") || h.includes("external"));

  const col = (row, idx, fallbackIdx) => (idx >= 0 ? row[idx] : row[fallbackIdx])?.trim() || "";

  const results = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const titleJp = col(row, jpIdx, 0);
    const titleEn = col(row, enIdx, 1);
    if (!titleJp && !titleEn) continue;

    const rawStatus = col(row, statusIdx, 2) || "reading";
    const totalChapters = col(row, totalIdx, 3) || "Unknown";
    const lastReadChapter = col(row, readIdx, 4) || "Unread";
    const url = col(row, urlIdx, 5);
    const linksRaw = col(row, extIdx, 6);
    const externalLinks = linksRaw ? linksRaw.split(/\s*\|\s*/).map(l => l.trim()).filter(Boolean) : [];
    const id = extractMangaDexId(url) || generateSimpleId(url || titleEn || titleJp);

    results.push({
      id,
      titleJp,
      titleEn,
      status: normalizeStatus(rawStatus),
      totalChapters,
      lastReadChapter,
      url,
      externalLinks
    });
  }

  return results.length > 0 ? results : null;
}

function parseTextOrMarkdownManga(content) {
  const lines = content.split(/\r?\n/);
  const results = [];

  let currentStatus = "reading";
  let currentTitle = "";
  let currentLinks = [];

  function commitCurrent() {
    if (currentTitle) {
      let mangaDexUrl = "";
      const extLinks = [];
      for (const link of currentLinks) {
        if (link.includes("mangadex.org/title/")) {
          mangaDexUrl = link;
        } else {
          extLinks.push(link);
        }
      }

      const id = extractMangaDexId(mangaDexUrl) || generateSimpleId(mangaDexUrl || currentTitle);

      results.push({
        id,
        titleEn: currentTitle,
        titleJp: "",
        status: currentStatus,
        totalChapters: "Unknown",
        lastReadChapter: "Unread",
        url: mangaDexUrl || currentLinks[0] || "",
        externalLinks: extLinks
      });
    }
    currentTitle = "";
    currentLinks = [];
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("###")) {
      commitCurrent();
      currentStatus = normalizeStatus(line.replace(/^###\s*/, "").trim());
      continue;
    }

    if (line.startsWith("# ")) {
      commitCurrent();
      currentTitle = line.replace(/^#\s*/, "").trim();
      continue;
    }

    const mdLinkMatch = line.match(/\[(.*?)\]\((https?:\/\/[^\s)]+)\)/);
    if (mdLinkMatch) {
      commitCurrent();
      currentTitle = mdLinkMatch[1].trim();
      currentLinks.push(mdLinkMatch[2].trim());
      continue;
    }

    if (/^https?:\/\//i.test(line)) {
      currentLinks.push(line);
      continue;
    }

    if (!currentTitle && !line.startsWith("-") && !line.startsWith("*") && !line.startsWith("//")) {
      currentTitle = line;
    }
  }

  commitCurrent();
  return results.length > 0 ? results : null;
}

function parseImportFile(fileName, content) {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  const trimmed = content.trim();

  if (ext === "json" || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const jsonResult = parseJsonManga(content);
    if (jsonResult) return { format: "JSON", items: jsonResult };
  }

  const firstLine = trimmed.split(/\r?\n/)[0] || "";
  if (ext === "csv" || firstLine.includes(",")) {
    const csvResult = parseCsvManga(content);
    if (csvResult) return { format: "CSV", items: csvResult };
  }

  const txtResult = parseTextOrMarkdownManga(content);
  if (txtResult) return { format: "Markdown/TXT", items: txtResult };

  return null;
}

function mergeMangaLists(existingList, importedList) {
  const existingMap = new Map();
  const titleMap = new Map();

  for (const item of existingList) {
    if (item.id) existingMap.set(item.id, item);
    const key = (item.titleEn || item.titleJp || "").toLowerCase();
    if (key) titleMap.set(key, item);
  }

  let addedCount = 0;
  let updatedCount = 0;

  for (const item of importedList) {
    const key = (item.titleEn || item.titleJp || "").toLowerCase();
    const target = (item.id && existingMap.get(item.id)) || (key && titleMap.get(key)) || null;

    if (target) {
      if (item.titleEn && !target.titleEn) target.titleEn = item.titleEn;
      if (item.titleJp && !target.titleJp) target.titleJp = item.titleJp;
      if (item.status && item.status !== target.status) target.status = item.status;
      if (item.totalChapters && item.totalChapters !== "Unknown") target.totalChapters = item.totalChapters;
      if (item.lastReadChapter && item.lastReadChapter !== "Unread") target.lastReadChapter = item.lastReadChapter;
      if (item.url && !target.url) target.url = item.url;
      if (Array.isArray(item.externalLinks) && item.externalLinks.length > 0) {
        target.externalLinks = Array.from(new Set([...(target.externalLinks || []), ...item.externalLinks]));
      }
      updatedCount++;
    } else {
      existingList.push(item);
      if (item.id) existingMap.set(item.id, item);
      if (key) titleMap.set(key, item);
      addedCount++;
    }
  }

  return { mergedList: existingList, addedCount, updatedCount };
}

function closeImportModal() {
  if (importModal) importModal.style.display = "none";
  if (fileImportInput) fileImportInput.value = "";
  pendingImportItems = [];
  pendingImportFileName = "";
}

async function mergePendingIntoAccount(accountKey, items) {
  const currentList = await getAccountMangaList(accountKey);
  const result = mergeMangaLists([...currentList], items);
  await setAccountMangaList(accountKey, result.mergedList);
  await refreshAccountLibraryUI();
  return result;
}

btnImport?.addEventListener("click", () => {
  if (!isCurrentlyScraping) fileImportInput?.click();
});

fileImportInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  setStatus(`Reading "${file.name}"...`);

  try {
    const content = await file.text();
    const parsed = parseImportFile(file.name, content);

    if (!parsed?.items.length) {
      setStatus(`Error: Could not recognize any valid manga in "${file.name}".`);
      fileImportInput.value = "";
      return;
    }

    pendingImportItems = parsed.items;
    pendingImportFileName = file.name;

    const currentList = await getAccountMangaList(getCurrentAccountKey());
    if (importModalDesc) {
      importModalDesc.innerHTML = `Found <strong>${pendingImportItems.length} manga</strong> (${parsed.format}) in <em>${escapeHtml(file.name)}</em>.<br>What would you like to do with this list?`;
    }
    if (btnImportReplace) {
      btnImportReplace.style.display = currentList.length > 0 ? "block" : "none";
    }
    if (importModal) {
      importModal.style.display = "flex";
    }
  } catch (err) {
    setStatus(`Error reading file: ${err.message}`);
    fileImportInput.value = "";
  }
});

btnImportCancel?.addEventListener("click", () => {
  closeImportModal();
  setStatus("Import cancelled.");
});

btnImportSyncAccount?.addEventListener("click", async () => {
  if (!pendingImportItems.length) {
    closeImportModal();
    return;
  }

  const itemsToSync = [...pendingImportItems];
  await mergePendingIntoAccount(getCurrentAccountKey(), itemsToSync);
  closeImportModal();
  await startSyncToMangaDex(itemsToSync);
});

btnImportReplace?.addEventListener("click", async () => {
  if (!pendingImportItems.length) {
    closeImportModal();
    return;
  }
  const accountKey = getCurrentAccountKey();
  await setAccountMangaList(accountKey, pendingImportItems);
  await refreshAccountLibraryUI();
  setStatus(`Saved ${pendingImportItems.length} manga from "${pendingImportFileName}" to cache (${accountKey}).`);
  closeImportModal();
});

btnImportMerge?.addEventListener("click", async () => {
  if (!pendingImportItems.length) {
    closeImportModal();
    return;
  }
  const accountKey = getCurrentAccountKey();
  const { mergedList, addedCount, updatedCount } = await mergePendingIntoAccount(accountKey, pendingImportItems);
  setStatus(`Saved to ${accountKey}! Total: ${mergedList.length} manga (+${addedCount} new, ${updatedCount} updated).`);
  closeImportModal();
});

async function startSyncToMangaDex(itemsToSync) {
  if (!itemsToSync?.length) {
    setStatus("No manga to sync.");
    return;
  }

  const siteUrl = siteUrlInput.value.trim() || "https://mangadex.org/";
  let [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  const isTargetSite = tab?.url && (tab.url.includes("mangadex.org") || tab.url.includes("auth.mangadex.org"));
  if (!isTargetSite) {
    const tabs = await browser.tabs.query({ url: "*://*.mangadex.org/*" });
    if (tabs.length > 0) {
      tab = tabs[0];
      await browser.tabs.update(tab.id, { active: true });
    } else {
      setStatus("Please open MangaDex in a tab and make sure you are logged in.");
      await browser.tabs.create({ url: siteUrl });
      return;
    }
  }

  const isCurrentIncognito = await isIncognitoWindow();
  isCurrentlyScraping = true;
  updateUIState();
  await browser.storage.local.set({ isScraping: true, syncIncognito: isCurrentIncognito });
  setStatus(`Connecting to MangaDex to add ${itemsToSync.length} manga to account...`);

  try {
    const res = await browser.tabs.sendMessage(tab.id, {
      action: "SYNC_TO_ACCOUNT",
      payload: { items: itemsToSync }
    });
    if (res?.error) await failScrapingState(res.error);
  } catch {
    await failScrapingState("Please refresh (F5) the MangaDex tab and try again.");
  }
}

btnSyncAccount?.addEventListener("click", async () => {
  if (isCurrentlyScraping) return;
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga in cache for account "${accountKey}" to sync.`);
    return;
  }
  if (confirm(`Do you want to add ${mangaList.length} saved manga of account "${accountKey}" to your current MangaDex account?\n(Manga already followed will be skipped automatically)`)) {
    await startSyncToMangaDex(mangaList);
  }
});
