// code/popup.js - UI Manager, Multi-Account, Dark Theme & Exporters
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

let accounts = [];
let isCurrentlyScraping = false;
let currentMangaCount = 0;
let pendingImportItems = [];
let pendingImportFileName = "";

// Multi-Account Isolation Helpers
function normalizeAccountKey(user) {
  if (!user) return "default";
  return String(user).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
}

function getCurrentAccountKey() {
  const user = (accountSelect.value || usernameInput.value).trim();
  return normalizeAccountKey(user);
}

async function getAccountMangaList(accountKey) {
  const key = `mangaList_${accountKey}`;
  const res = await browser.storage.local.get([key, "mangaList"]);
  if (res[key] && Array.isArray(res[key])) {
    return res[key];
  }
  // Migration check: if no account-specific list yet, and legacy mangaList exists
  if (res.mangaList && Array.isArray(res.mangaList) && res.mangaList.length > 0) {
    const { savedUsername } = await browser.storage.local.get("savedUsername");
    if (!savedUsername || normalizeAccountKey(savedUsername) === accountKey) {
      await browser.storage.local.set({ [key]: res.mangaList });
      return res.mangaList;
    }
  }
  return [];
}

async function setAccountMangaList(accountKey, list) {
  const key = `mangaList_${accountKey}`;
  await browser.storage.local.set({
    [key]: list,
    mangaList: list // keep global fallback updated
  });
}

async function removeAccountMangaList(accountKey) {
  const key = `mangaList_${accountKey}`;
  await browser.storage.local.remove([key, "mangaList"]);
}

async function refreshAccountLibraryUI() {
  const accountKey = getCurrentAccountKey();
  const list = await getAccountMangaList(accountKey);
  currentMangaCount = list.length;
  savedCountSpan.textContent = `Saved: ${currentMangaCount} manga`;
  updateUIState();
  return list;
}

// 1. Theme Management (Dark / Light)
const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    btnThemeToggle.innerHTML = SUN_SVG;
    btnThemeToggle.title = "Switch to Light theme";
  } else {
    document.body.classList.remove("dark");
    btnThemeToggle.innerHTML = MOON_SVG;
    btnThemeToggle.title = "Switch to Dark theme";
  }
}

btnThemeToggle.addEventListener("click", async () => {
  const isDark = document.body.classList.toggle("dark");
  const newTheme = isDark ? "dark" : "light";
  applyTheme(newTheme);
  await browser.storage.local.set({ theme: newTheme });
});

// Toggle Show/Hide Password
const btnTogglePwd = document.getElementById("btnTogglePwd");
btnTogglePwd?.addEventListener("click", () => {
  const isPwd = passwordInput.type === "password";
  passwordInput.type = isPwd ? "text" : "password";
  btnTogglePwd.setAttribute("aria-label", isPwd ? "Hide password" : "Show password");
  btnTogglePwd.innerHTML = isPwd
    ? '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
    : '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
});

// UI State Management (Enable / Disable Buttons based on state)
function updateUIState() {
  // 1. Scraping Controls
  btnStart.disabled = isCurrentlyScraping;
  btnStart.classList.toggle("running", isCurrentlyScraping);
  if (btnStartText) {
    btnStartText.textContent = isCurrentlyScraping ? "Scraping..." : "Start Scrape";
  }
  progressTrack?.classList.toggle("active", isCurrentlyScraping);

  // Stop button only enabled while scraping
  btnStop.disabled = !isCurrentlyScraping;

  // Form inputs disabled while scraping
  siteUrlInput.disabled = isCurrentlyScraping;
  usernameInput.disabled = isCurrentlyScraping;
  passwordInput.disabled = isCurrentlyScraping;
  fetchDetailsCheckbox.disabled = isCurrentlyScraping;
  btnSaveAccount.disabled = isCurrentlyScraping;
  customAccountSelect?.classList.toggle("disabled", isCurrentlyScraping);

  // 2. Account Delete Button (only enabled when an account is selected and not scraping)
  const hasSelectedAccount = Boolean(accountSelect.value);
  btnDeleteAccount.disabled = isCurrentlyScraping || !hasSelectedAccount;

  // 3. Export Buttons (only enabled if data exists and not scraping)
  const canExport = !isCurrentlyScraping && currentMangaCount > 0;
  btnExportTxt.disabled = !canExport;
  btnExportMd.disabled = !canExport;
  btnExportCsv.disabled = !canExport;
  btnExportJson.disabled = !canExport;

  // 4. Clear Cache & Transfer Buttons
  btnClear.disabled = !canExport;
  if (btnImport) btnImport.disabled = isCurrentlyScraping;
  if (btnSyncAccount) {
    btnSyncAccount.style.display = currentMangaCount > 0 ? "inline-flex" : "none";
    btnSyncAccount.disabled = isCurrentlyScraping;
  }
}

// 2. Multi-Account Management & Custom Dropdown
const customAccountSelect = document.getElementById("customAccountSelect");
const customAccountTrigger = document.getElementById("customAccountTrigger");
const customAccountSelectedText = document.getElementById("customAccountSelectedText");
const customAccountOptions = document.getElementById("customAccountOptions");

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
  if (!e.target.closest("#customAccountSelect")) {
    closeCustomSelect();
  }
});

function renderAccounts(selectedUsername = "") {
  accountSelect.innerHTML = '<option value="">-- Select or add new --</option>';
  if (customAccountOptions) customAccountOptions.innerHTML = "";

  const defaultOption = document.createElement("div");
  defaultOption.className = "custom-option" + (!selectedUsername ? " selected" : "");
  defaultOption.textContent = "-- Select or add new --";
  defaultOption.addEventListener("click", () => {
    accountSelect.value = "";
    accountSelect.dispatchEvent(new Event("change"));
    if (customAccountSelectedText) customAccountSelectedText.textContent = "-- Select or add new --";
    closeCustomSelect();
  });
  if (customAccountOptions) customAccountOptions.appendChild(defaultOption);

  let currentTitle = "-- Select or add new --";

  accounts.forEach((acc) => {
    const opt = document.createElement("option");
    opt.value = acc.username;
    opt.textContent = acc.username;
    if (acc.username === selectedUsername) {
      opt.selected = true;
      currentTitle = acc.username;
    }
    accountSelect.appendChild(opt);

    if (customAccountOptions) {
      const cOpt = document.createElement("div");
      cOpt.className = "custom-option" + (acc.username === selectedUsername ? " selected" : "");
      cOpt.textContent = acc.username;
      cOpt.addEventListener("click", () => {
        accountSelect.value = acc.username;
        accountSelect.dispatchEvent(new Event("change"));
        if (customAccountSelectedText) customAccountSelectedText.textContent = acc.username;
        closeCustomSelect();
      });
      customAccountOptions.appendChild(cOpt);
    }
  });

  if (customAccountSelectedText) customAccountSelectedText.textContent = currentTitle;
  updateUIState();
}

accountSelect.addEventListener("change", async () => {
  const selectedUser = accountSelect.value;
  if (customAccountSelectedText) {
    customAccountSelectedText.textContent = selectedUser || "-- Select or add new --";
  }
  if (customAccountOptions) {
    Array.from(customAccountOptions.children).forEach((el) => {
      el.classList.toggle("selected", el.textContent === (selectedUser || "-- Select or add new --"));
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

  const existingIdx = accounts.findIndex(a => a.username === username);
  if (existingIdx >= 0) {
    accounts[existingIdx].password = password;
  } else {
    accounts.push({ username, password });
  }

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
    const accKey = normalizeAccountKey(selectedUser);
    accounts = accounts.filter(a => a.username !== selectedUser);
    await browser.storage.local.set({ savedAccounts: accounts });
    await removeAccountMangaList(accKey);
    renderAccounts("");
    usernameInput.value = "";
    passwordInput.value = "";
    await refreshAccountLibraryUI();
    setStatus(`Account ${selectedUser} deleted.`);
  }
});

// 3. Load Saved Settings on Startup & Window Isolation
async function isIncognitoWindow() {
  if (Boolean(browser.extension?.inIncognitoContext || chrome?.extension?.inIncognitoContext)) {
    return true;
  }
  try {
    const win = await browser.windows.getCurrent();
    if (win && win.incognito) return true;
  } catch (e) {}
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.incognito) return true;
  } catch (e) {}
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

  const initialList = await refreshAccountLibraryUI();

  const isCurrentIncognito = await isIncognitoWindow();
  const isSameContext = res.syncIncognito === undefined || res.syncIncognito === isCurrentIncognito;

  if (res.isScraping && isSameContext) {
    isCurrentlyScraping = true;
  } else {
    isCurrentlyScraping = false;
  }

  let initialStatus = res.scrapeStatus;
  if (res.isScraping && !isSameContext) {
    initialStatus = `Ready (Sync in progress in ${res.syncIncognito ? "Private" : "Main"} window)`;
    setStatus(initialStatus);
  } else if (initialStatus) {
    if (initialStatus.startsWith("Completed") || initialStatus.startsWith("Error") || initialStatus.startsWith("Ready") || initialStatus.startsWith("Done") || initialStatus.startsWith("Cache cleared")) {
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

// Check Active Web Session & Detect Account Mismatch
async function checkActiveWebSession() {
  const sessionDot = document.getElementById("sessionDot");
  const sessionText = document.getElementById("sessionText");
  const accountMismatchWarning = document.getElementById("accountMismatchWarning");
  const mismatchWebUser = document.getElementById("mismatchWebUser");

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url || !tab.url.includes("mangadex.org")) {
      if (sessionDot) sessionDot.className = "session-dot dot-gray";
      if (sessionText) sessionText.textContent = "Web session: Not on MangaDex";
      if (accountMismatchWarning) accountMismatchWarning.style.display = "none";
      return;
    }

    const res = await browser.tabs.sendMessage(tab.id, { action: "GET_CURRENT_USER" }).catch(() => null);
    if (res && res.username) {
      if (sessionDot) sessionDot.className = "session-dot dot-green";
      if (sessionText) sessionText.textContent = `Web session: ${res.username}`;

      const selectedAccount = (accountSelect.value || usernameInput.value).trim();
      const isMismatch = selectedAccount && !selectedAccount.toLowerCase().includes(res.username.toLowerCase()) && !res.username.toLowerCase().includes(selectedAccount.toLowerCase());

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
  } catch (e) {
    if (sessionDot) sessionDot.className = "session-dot dot-gray";
    if (sessionText) sessionText.textContent = "Web session: Unknown";
  }
}

document.getElementById("btnSwitchToWebAccount")?.addEventListener("click", async (e) => {
  e.preventDefault();
  const targetUser = mismatchWebUser?.textContent?.trim();
  if (!targetUser) return;

  const found = accounts.find(a => 
    a.username.toLowerCase() === targetUser.toLowerCase() ||
    a.username.toLowerCase().includes(targetUser.toLowerCase()) ||
    targetUser.toLowerCase().includes(a.username.toLowerCase())
  );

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
  if (area === "local") {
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
  }
});

function setStatus(text) {
  statusDiv.textContent = text;
}

// 4. Start Scraping
btnStart.addEventListener("click", async () => {
  const siteUrl = siteUrlInput.value.trim() || "https://mangadex.org/";
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const fetchDetails = fetchDetailsCheckbox.checked;

  if (username) {
    const idx = accounts.findIndex(a => a.username === username);
    if (idx >= 0) {
      accounts[idx].password = password;
    } else {
      accounts.push({ username, password });
    }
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
  if (!tab || !tab.id) {
    setStatus("Browser tab not found.");
    isCurrentlyScraping = false;
    await browser.storage.local.set({ isScraping: false });
    updateUIState();
    return;
  }

  const isTargetSite = tab.url && (tab.url.includes("mangadex.org") || tab.url.includes("auth.mangadex.org"));

  if (!isTargetSite) {
    setStatus("Opening MangaDex website... Please log in and click Start Scrape again.");
    isCurrentlyScraping = false;
    await browser.storage.local.set({ isScraping: false });
    updateUIState();
    await browser.tabs.update(tab.id, { url: siteUrl });
    return;
  }

  try {
    const accountKey = getCurrentAccountKey();
    const res = await browser.tabs.sendMessage(tab.id, {
      action: "START_SCRAPE",
      payload: { siteUrl, username, password, fetchDetails, accountKey }
    });

    if (res && res.error) {
      setStatus(res.error);
      isCurrentlyScraping = false;
      await browser.storage.local.set({ isScraping: false });
      updateUIState();
    }
  } catch (err) {
    setStatus("Please refresh (F5) the MangaDex tab and try again.");
    isCurrentlyScraping = false;
    await browser.storage.local.set({ isScraping: false });
    updateUIState();
  }
});

// Stop Scraper & Sync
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
  if (tab && tab.id) {
    browser.tabs.sendMessage(tab.id, { action: "STOP_SCRAPE" }).catch(() => {});
  }
});

// Clear Cache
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

// Open Visual Library Tab
btnOpenLibrary?.addEventListener("click", () => {
  const url = browser.runtime.getURL("pages/library.html");
  browser.tabs.create({ url });
});

// 5. Build Grouped Text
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
    const s = item.status || "reading";
    const groupName = statusDisplayNames[s] || "Reading";
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(item);
  }

  const preferredOrder = ["Reading", "On-Hold", "Plan to Read", "Completed", "Dropped", "Re-reading"];
  const lines = [];

  for (const groupName of preferredOrder) {
    const items = groups[groupName];
    if (items && items.length > 0) {
      lines.push(`### ${groupName}`);
      for (const item of items) {
        const title = item.titleEn || item.titleJp || "Untitled";
        lines.push(`# ${title}`);
        const links = item.externalLinks && item.externalLinks.length > 0 ? item.externalLinks : [item.url];
        for (const link of links) {
          lines.push(link);
        }
      }
    }
  }

  for (const groupName of Object.keys(groups)) {
    if (!preferredOrder.includes(groupName)) {
      lines.push(`### ${groupName}`);
      for (const item of groups[groupName]) {
        const title = item.titleEn || item.titleJp || "Untitled";
        lines.push(`# ${title}`);
        const links = item.externalLinks && item.externalLinks.length > 0 ? item.externalLinks : [item.url];
        for (const link of links) {
          lines.push(link);
        }
      }
    }
  }

  return lines.join("\n");
}

// 6. Export Handlers
btnExportTxt.addEventListener("click", async () => {
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga data to export for account "${accountKey}"!`);
    return;
  }
  const content = buildGroupedText(mangaList);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  downloadBlob(blob, `manga_list_${accountKey}.txt`);
  setStatus(`Exported ${mangaList.length} manga to manga_list_${accountKey}.txt`);
});

btnExportMd.addEventListener("click", async () => {
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga data to export for account "${accountKey}"!`);
    return;
  }
  const content = buildGroupedText(mangaList);
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8;" });
  downloadBlob(blob, `manga_list_${accountKey}.md`);
  setStatus(`Exported ${mangaList.length} manga to manga_list_${accountKey}.md`);
});

btnExportCsv.addEventListener("click", async () => {
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga data to export for account "${accountKey}"!`);
    return;
  }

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

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `mangadex_library_${accountKey}.csv`);
  setStatus(`Exported ${mangaList.length} manga to mangadex_library_${accountKey}.csv`);
});

btnExportJson.addEventListener("click", async () => {
  const accountKey = getCurrentAccountKey();
  const mangaList = await getAccountMangaList(accountKey);
  if (!mangaList.length) {
    setStatus(`No manga data to export for account "${accountKey}"!`);
    return;
  }
  const blob = new Blob([JSON.stringify(mangaList, null, 2)], { type: "application/json" });
  downloadBlob(blob, `manga_list_${accountKey}.json`);
  setStatus(`Exported ${mangaList.length} manga to manga_list_${accountKey}.json`);
});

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

// 7. File Import & Smart Format Detection
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function normalizeStatus(raw) {
  if (!raw) return "reading";
  const s = String(raw).toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (s.includes("re_reading") || s.includes("rereading")) return "re_reading";
  if (s.includes("reading")) return "reading";
  if (s.includes("completed") || s.includes("finish")) return "completed";
  if (s.includes("hold") || s.includes("on_hold")) return "on_hold";
  if (s.includes("plan") || s.includes("plan_to_read")) return "plan_to_read";
  if (s.includes("drop") || s.includes("dropped")) return "dropped";
  return "reading";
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

function parseJsonManga(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch (e) {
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
    let id = item.id;
    if (!id) {
      const urlMatch = url.match(/\/title\/([0-9a-fA-F-]+)/);
      id = urlMatch ? urlMatch[1] : generateSimpleId(url || titleEn || titleJp);
    }

    result.push({
      id,
      titleEn,
      titleJp,
      status: normalizeStatus(item.status),
      totalChapters: item.totalChapters ?? "Unknown",
      lastReadChapter: item.lastReadChapter ?? "Unread",
      url,
      externalLinks: Array.isArray(item.externalLinks) ? item.externalLinks : []
    });
  }

  return result.length > 0 ? result : null;
}

function parseCsvManga(content) {
  let text = content;
  if (text.charCodeAt(0) === 0xFEFF) {
    text = text.slice(1);
  }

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
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField);
      currentField = "";
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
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

  const results = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const titleJp = (jpIdx >= 0 ? row[jpIdx] : row[0])?.trim() || "";
    const titleEn = (enIdx >= 0 ? row[enIdx] : row[1])?.trim() || "";
    if (!titleJp && !titleEn) continue;

    const rawStatus = (statusIdx >= 0 ? row[statusIdx] : row[2])?.trim() || "reading";
    const totalChapters = (totalIdx >= 0 ? row[totalIdx] : row[3])?.trim() || "Unknown";
    const lastReadChapter = (readIdx >= 0 ? row[readIdx] : row[4])?.trim() || "Unread";
    const url = (urlIdx >= 0 ? row[urlIdx] : row[5])?.trim() || "";
    const linksRaw = (extIdx >= 0 ? row[extIdx] : row[6])?.trim() || "";
    const externalLinks = linksRaw ? linksRaw.split(/\s*\|\s*/).map(l => l.trim()).filter(Boolean) : [];

    let id = "";
    const urlMatch = url.match(/\/title\/([0-9a-fA-F-]+)/);
    if (urlMatch) {
      id = urlMatch[1];
    } else {
      id = generateSimpleId(url || titleEn || titleJp);
    }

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

      let id = "";
      if (mangaDexUrl) {
        const match = mangaDexUrl.match(/\/title\/([0-9a-fA-F-]+)/);
        if (match) id = match[1];
      }
      if (!id) id = generateSimpleId(mangaDexUrl || currentTitle);

      results.push({
        id,
        titleEn: currentTitle,
        titleJp: "",
        status: currentStatus,
        totalChapters: "Unknown",
        lastReadChapter: "Unread",
        url: mangaDexUrl || (currentLinks[0] || ""),
        externalLinks: extLinks
      });
    }
    currentTitle = "";
    currentLinks = [];
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Status group header: "### Reading"
    if (line.startsWith("###")) {
      commitCurrent();
      const statusText = line.replace(/^###\s*/, "").trim();
      currentStatus = normalizeStatus(statusText);
      continue;
    }

    // Title header: "# One Piece"
    if (line.startsWith("# ")) {
      commitCurrent();
      currentTitle = line.replace(/^#\s*/, "").trim();
      continue;
    }

    // Markdown link format: "- [Title](url)" or "[Title](url)"
    const mdLinkMatch = line.match(/\[(.*?)\]\((https?:\/\/[^\s)]+)\)/);
    if (mdLinkMatch) {
      commitCurrent();
      currentTitle = mdLinkMatch[1].trim();
      currentLinks.push(mdLinkMatch[2].trim());
      continue;
    }

    // Raw URL line
    if (/^https?:\/\//i.test(line)) {
      currentLinks.push(line);
      continue;
    }

    // Fallback: simple text line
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

  // 1. JSON
  if (ext === "json" || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const jsonResult = parseJsonManga(content);
    if (jsonResult) return { format: "JSON", items: jsonResult };
  }

  // 2. CSV
  const firstLine = trimmed.split(/\r?\n/)[0] || "";
  if (ext === "csv" || firstLine.includes(",")) {
    const csvResult = parseCsvManga(content);
    if (csvResult) return { format: "CSV", items: csvResult };
  }

  // 3. Markdown / TXT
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
    let target = null;

    if (item.id && existingMap.has(item.id)) {
      target = existingMap.get(item.id);
    } else if (key && titleMap.has(key)) {
      target = titleMap.get(key);
    }

    if (target) {
      if (item.titleEn && !target.titleEn) target.titleEn = item.titleEn;
      if (item.titleJp && !target.titleJp) target.titleJp = item.titleJp;
      if (item.status && item.status !== target.status) target.status = item.status;
      if (item.totalChapters && item.totalChapters !== "Unknown") target.totalChapters = item.totalChapters;
      if (item.lastReadChapter && item.lastReadChapter !== "Unread") target.lastReadChapter = item.lastReadChapter;
      if (item.url && !target.url) target.url = item.url;
      if (Array.isArray(item.externalLinks) && item.externalLinks.length > 0) {
        const union = new Set([...(target.externalLinks || []), ...item.externalLinks]);
        target.externalLinks = Array.from(union);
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

btnImport?.addEventListener("click", () => {
  if (isCurrentlyScraping) return;
  fileImportInput?.click();
});

fileImportInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  setStatus(`Reading "${file.name}"...`);

  try {
    const content = await file.text();
    const parsed = parseImportFile(file.name, content);

    if (!parsed || !parsed.items.length) {
      setStatus(`Error: Could not recognize any valid manga in "${file.name}".`);
      fileImportInput.value = "";
      return;
    }

    pendingImportItems = parsed.items;
    pendingImportFileName = file.name;

    const accountKey = getCurrentAccountKey();
    const currentList = await getAccountMangaList(accountKey);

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
  const fileName = pendingImportFileName;

  // Also save/merge into account storage cache
  const accountKey = getCurrentAccountKey();
  const currentList = await getAccountMangaList(accountKey);
  const { mergedList } = mergeMangaLists([...currentList], itemsToSync);
  await setAccountMangaList(accountKey, mergedList);
  await refreshAccountLibraryUI();

  closeImportModal();

  // Trigger sync to MangaDex account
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
  const currentList = await getAccountMangaList(accountKey);
  const { mergedList, addedCount, updatedCount } = mergeMangaLists([...currentList], pendingImportItems);

  await setAccountMangaList(accountKey, mergedList);
  await refreshAccountLibraryUI();
  setStatus(`Saved to ${accountKey}! Total: ${mergedList.length} manga (+${addedCount} new, ${updatedCount} updated).`);
  closeImportModal();
});

// 8. Sync Saved Manga to MangaDex Account
async function startSyncToMangaDex(itemsToSync) {
  if (!itemsToSync || !itemsToSync.length) {
    setStatus("No manga to sync.");
    return;
  }

  const siteUrl = siteUrlInput.value.trim() || "https://mangadex.org/";
  let [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  const isTargetSite = tab && tab.url && (tab.url.includes("mangadex.org") || tab.url.includes("auth.mangadex.org"));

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

    if (res && res.error) {
      setStatus(res.error);
      isCurrentlyScraping = false;
      await browser.storage.local.set({ isScraping: false });
      updateUIState();
    }
  } catch (err) {
    setStatus("Please refresh (F5) the MangaDex tab and try again.");
    isCurrentlyScraping = false;
    await browser.storage.local.set({ isScraping: false });
    updateUIState();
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
