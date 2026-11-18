// popup.js - UI Manager, Multi-Account, Dark Theme & Exporters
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
const btnExportTxt = document.getElementById("btnExportTxt");
const btnExportMd = document.getElementById("btnExportMd");
const btnExportCsv = document.getElementById("btnExportCsv");
const btnExportJson = document.getElementById("btnExportJson");
const btnClear = document.getElementById("btnClear");
const savedCountSpan = document.getElementById("savedCount");
const statusDiv = document.getElementById("status");
const btnStartText = document.getElementById("btnStartText");
const progressTrack = document.getElementById("progressTrack");

let accounts = [];
let isCurrentlyScraping = false;
let currentMangaCount = 0;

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

  // 4. Clear Cache Button (only enabled if data exists and not scraping)
  btnClear.disabled = !canExport;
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

accountSelect.addEventListener("change", () => {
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
    return;
  }
  const found = accounts.find(a => a.username === selectedUser);
  if (found) {
    usernameInput.value = found.username;
    passwordInput.value = found.password || "";
    setStatus(`Selected account: ${found.username}`);
  }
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
  setStatus(`Account ${username} saved successfully.`);
});

btnDeleteAccount.addEventListener("click", async () => {
  const selectedUser = accountSelect.value;
  if (!selectedUser) {
    setStatus("Please select an account from the list to remove.");
    return;
  }

  if (confirm(`Are you sure you want to delete account "${selectedUser}"?`)) {
    accounts = accounts.filter(a => a.username !== selectedUser);
    await browser.storage.local.set({ savedAccounts: accounts });
    renderAccounts("");
    usernameInput.value = "";
    passwordInput.value = "";
    setStatus(`Account ${selectedUser} deleted.`);
  }
});

// 3. Load Saved Settings on Startup
browser.storage.local.get([
  "theme",
  "savedSiteUrl",
  "savedAccounts",
  "savedUsername",
  "lastPassword",
  "fetchDetails",
  "scrapeStatus",
  "mangaList",
  "isScraping"
]).then((res) => {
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

  currentMangaCount = res.mangaList ? res.mangaList.length : 0;
  savedCountSpan.textContent = `Saved: ${currentMangaCount} manga`;
  isCurrentlyScraping = Boolean(res.isScraping);

  let initialStatus = res.scrapeStatus;
  if (initialStatus) {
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
});

fetchDetailsCheckbox.addEventListener("change", () => {
  browser.storage.local.set({ fetchDetails: fetchDetailsCheckbox.checked });
});

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local") {
    if (changes.scrapeStatus) setStatus(changes.scrapeStatus.newValue);
    if (changes.mangaList) {
      currentMangaCount = changes.mangaList.newValue ? changes.mangaList.newValue.length : 0;
      savedCountSpan.textContent = `Saved: ${currentMangaCount} manga`;
      updateUIState();
    }
    if (changes.isScraping !== undefined) {
      isCurrentlyScraping = Boolean(changes.isScraping.newValue);
      updateUIState();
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

  isCurrentlyScraping = true;
  updateUIState();

  await browser.storage.local.set({
    savedSiteUrl: siteUrl,
    savedAccounts: accounts,
    savedUsername: username,
    lastPassword: password,
    fetchDetails,
    isScraping: true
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
    setStatus("Opening MangaDex website...");
    await browser.tabs.update(tab.id, { url: siteUrl });
    return;
  }

  try {
    const res = await browser.tabs.sendMessage(tab.id, {
      action: "START_SCRAPE",
      payload: { siteUrl, username, password, fetchDetails }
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

// Stop Scraper
btnStop.addEventListener("click", async () => {
  setStatus("Stop requested...");
  isCurrentlyScraping = false;
  updateUIState();
  await browser.storage.local.set({ isScraping: false });

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    browser.tabs.sendMessage(tab.id, { action: "STOP_SCRAPE" }).catch(() => {});
  }
});

// Clear Cache
btnClear.addEventListener("click", async () => {
  if (confirm("Are you sure you want to clear all saved manga from cache?")) {
    await browser.storage.local.remove("mangaList");
    currentMangaCount = 0;
    savedCountSpan.textContent = "Saved: 0 manga";
    setStatus("Cache cleared. Ready to start fresh.");
    updateUIState();
  }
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
  const { mangaList = [] } = await browser.storage.local.get("mangaList");
  if (!mangaList.length) {
    setStatus("No manga data to export!");
    return;
  }
  const content = buildGroupedText(mangaList);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  downloadBlob(blob, "manga_list.txt");
  setStatus(`Exported ${mangaList.length} manga to manga_list.txt`);
});

btnExportMd.addEventListener("click", async () => {
  const { mangaList = [] } = await browser.storage.local.get("mangaList");
  if (!mangaList.length) {
    setStatus("No manga data to export!");
    return;
  }
  const content = buildGroupedText(mangaList);
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8;" });
  downloadBlob(blob, "manga_list.md");
  setStatus(`Exported ${mangaList.length} manga to manga_list.md`);
});

btnExportCsv.addEventListener("click", async () => {
  const { mangaList = [] } = await browser.storage.local.get("mangaList");
  if (!mangaList.length) {
    setStatus("No manga data to export!");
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
  downloadBlob(blob, "mangadex_library.csv");
  setStatus(`Exported ${mangaList.length} manga to mangadex_library.csv`);
});

btnExportJson.addEventListener("click", async () => {
  const { mangaList = [] } = await browser.storage.local.get("mangaList");
  if (!mangaList.length) {
    setStatus("No manga data to export!");
    return;
  }
  const blob = new Blob([JSON.stringify(mangaList, null, 2)], { type: "application/json" });
  downloadBlob(blob, "manga_list.json");
  setStatus(`Exported ${mangaList.length} manga to manga_list.json`);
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
