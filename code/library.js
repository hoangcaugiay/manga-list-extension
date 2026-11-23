// code/library.js - Visual Library Viewer & Search Engine
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}

// Language Mapping
const LANG_MAP = {
  en: { name: "English (EN)", flag: "🇬🇧" },
  vi: { name: "Vietnamese (VI)", flag: "🇻🇳" },
  ja: { name: "Raw / Japanese (JA)", flag: "🇯🇵" },
  fr: { name: "French (FR)", flag: "🇫🇷" },
  es: { name: "Spanish (ES)", flag: "🇪🇸" },
  "es-la": { name: "Spanish (Latin America)", flag: "🇲🇽" },
  "pt-br": { name: "Portuguese (Brazil)", flag: "🇧🇷" },
  id: { name: "Indonesian (ID)", flag: "🇮🇩" },
  ru: { name: "Russian (RU)", flag: "🇷🇺" },
  ko: { name: "Korean (KO)", flag: "🇰🇷" },
  zh: { name: "Chinese (Simplified)", flag: "🇨🇳" },
  "zh-hk": { name: "Chinese (Traditional)", flag: "🇭🇰" },
  de: { name: "German (DE)", flag: "🇩🇪" },
  it: { name: "Italian (IT)", flag: "🇮🇹" }
};

// State
let accounts = [];
let currentAccountKey = "default";
let allManga = [];
let filteredManga = [];
let currentFilter = {
  searchQuery: "",
  status: "all",
  progress: "all",
  lang: "all",
  sort: "title_asc",
  viewMode: "grid",
  pageSize: 48,
  currentPage: 1
};
let isFetchingCovers = false;
let isSyncingChapters = false;
let pendingImportItems = [];
let currentActiveDetailItem = null;

// DOM Elements
const accountSelect = document.getElementById("accountSelect");
const headerCountBadge = document.getElementById("headerCountBadge");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const btnRefresh = document.getElementById("btnRefresh");
const btnSyncChapters = document.getElementById("btnSyncChapters");
const btnFetchCovers = document.getElementById("btnFetchCovers");
const btnOpenExport = document.getElementById("btnOpenExport");
const btnOpenImport = document.getElementById("btnOpenImport");

// Search & Toolbar
const searchInput = document.getElementById("searchInput");
const btnClearSearch = document.getElementById("btnClearSearch");
const statusPills = document.getElementById("statusPills");
const progressFilter = document.getElementById("progressFilter");
const langFilter = document.getElementById("langFilter");
const sortSelect = document.getElementById("sortSelect");
const pageSizeSelect = document.getElementById("pageSizeSelect");
const btnViewGrid = document.getElementById("btnViewGrid");
const btnViewList = document.getElementById("btnViewList");
const resultsCount = document.getElementById("resultsCount");
const activeFilterTags = document.getElementById("activeFilterTags");

// Views
const mangaGrid = document.getElementById("mangaGrid");
const mangaTableWrap = document.getElementById("mangaTableWrap");
const mangaTableBody = document.getElementById("mangaTableBody");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptyDesc = document.getElementById("emptyDesc");
const btnResetFilters = document.getElementById("btnResetFilters");
const paginationBar = document.getElementById("paginationBar");
const paginationInfo = document.getElementById("paginationInfo");
const paginationControls = document.getElementById("paginationControls");

// Detail Modal
const detailModal = document.getElementById("detailModal");
const btnDetailClose = document.getElementById("btnDetailClose");
const detailCoverWrap = document.getElementById("detailCoverWrap");
const detailStatusBadge = document.getElementById("detailStatusBadge");
const detailTitleEn = document.getElementById("detailTitleEn");
const detailTitleJp = document.getElementById("detailTitleJp");
const detailProgressRatio = document.getElementById("detailProgressRatio");
const detailProgressBar = document.getElementById("detailProgressBar");
const detailInputReadChap = document.getElementById("detailInputReadChap");
const btnSaveReadChap = document.getElementById("btnSaveReadChap");
const btnFetchDetailChapters = document.getElementById("btnFetchDetailChapters");
const detailLangList = document.getElementById("detailLangList");
const detailLinksGrid = document.getElementById("detailLinksGrid");
const detailMangaId = document.getElementById("detailMangaId");
const btnCopyId = document.getElementById("btnCopyId");
const detailLinkMangaDex = document.getElementById("detailLinkMangaDex");
const btnDetailCopyTitle = document.getElementById("btnDetailCopyTitle");
const btnDetailCopyMarkdown = document.getElementById("btnDetailCopyMarkdown");

// Export Modal
const exportModal = document.getElementById("exportModal");
const btnExportClose = document.getElementById("btnExportClose");
const exportFilteredCount = document.getElementById("exportFilteredCount");
const exportAllCount = document.getElementById("exportAllCount");
const btnExportTxt = document.getElementById("btnExportTxt");
const btnExportMd = document.getElementById("btnExportMd");
const btnExportCsv = document.getElementById("btnExportCsv");
const btnExportJson = document.getElementById("btnExportJson");

// Import Modal
const importModal = document.getElementById("importModal");
const btnImportClose = document.getElementById("btnImportClose");
const importDropzone = document.getElementById("importDropzone");
const fileImportInput = document.getElementById("fileImportInput");
const importPreview = document.getElementById("importPreview");
const importPreviewCount = document.getElementById("importPreviewCount");
const importPreviewName = document.getElementById("importPreviewName");
const btnImportMerge = document.getElementById("btnImportMerge");
const btnImportReplace = document.getElementById("btnImportReplace");

// Cover Fetch Modal
const coverFetchModal = document.getElementById("coverFetchModal");
const coverFetchProgressBar = document.getElementById("coverFetchProgressBar");
const coverFetchStatus = document.getElementById("coverFetchStatus");
const btnStopCoverFetch = document.getElementById("btnStopCoverFetch");

// Sync Chapters Modal & Floating Indicator
const syncChaptersModal = document.getElementById("syncChaptersModal");
const btnSyncChaptersClose = document.getElementById("btnSyncChaptersClose");
const syncTotalMangaCount = document.getElementById("syncTotalMangaCount");
const syncFilteredMangaCount = document.getElementById("syncFilteredMangaCount");
const syncProgressBar = document.getElementById("syncProgressBar");
const syncStatus = document.getElementById("syncStatus");
const btnStartSyncChapters = document.getElementById("btnStartSyncChapters");
const btnStopSyncChapters = document.getElementById("btnStopSyncChapters");
const btnMinimizeSyncChapters = document.getElementById("btnMinimizeSyncChapters");
const syncBgNotice = document.getElementById("syncBgNotice");

// Floating Background Scan Widget
const syncFloatingWidget = document.getElementById("syncFloatingWidget");
const syncFloatContent = document.getElementById("syncFloatContent");
const syncFloatStatus = document.getElementById("syncFloatStatus");
const syncFloatBar = document.getElementById("syncFloatBar");
const btnSyncFloatOpen = document.getElementById("btnSyncFloatOpen");
const btnSyncFloatStop = document.getElementById("btnSyncFloatStop");

// Toast & Scroll Top
const toastContainer = document.getElementById("toastContainer");
const btnScrollTop = document.getElementById("btnScrollTop");

// Status display mappings
const STATUS_CONFIG = {
  reading: { label: "Reading", cls: "status-reading", kpiId: "kpiReading" },
  completed: { label: "Completed", cls: "status-completed", kpiId: "kpiCompleted" },
  on_hold: { label: "On-Hold", cls: "status-on_hold", kpiId: "kpiOnHold" },
  plan_to_read: { label: "Plan to Read", cls: "status-plan_to_read", kpiId: "kpiPlanToRead" },
  dropped: { label: "Dropped", cls: "status-dropped", kpiId: "kpiDropped" },
  re_reading: { label: "Re-reading", cls: "status-re_reading", kpiId: "kpiReReading" }
};

// Multi-Account Isolation Helpers
function normalizeAccountKey(user) {
  if (!user) return "default";
  return String(user).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
}

async function getAccountMangaList(accountKey) {
  const key = `mangaList_${accountKey}`;
  const res = await browser.storage.local.get([key, "mangaList"]);
  if (res[key] && Array.isArray(res[key])) {
    return res[key];
  }
  if (res.mangaList && Array.isArray(res.mangaList) && res.mangaList.length > 0) {
    const { savedUsername } = await browser.storage.local.get("savedUsername");
    if (!savedUsername || normalizeAccountKey(savedUsername) === accountKey) {
      return res.mangaList;
    }
  }
  return [];
}

async function setAccountMangaList(accountKey, list) {
  const key = `mangaList_${accountKey}`;
  await browser.storage.local.set({
    [key]: list,
    mangaList: list
  });
}

// Toast Notifications
function showToast(msg, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.2s ease";
    setTimeout(() => toast.remove(), 250);
  }, 2800);
}

// 1. Initialization & Skeleton Loader
function showLibrarySkeleton(count = 16) {
  if (emptyState) emptyState.style.display = "none";
  if (resultsCount) resultsCount.textContent = "Loading library...";

  if (currentFilter.viewMode === "grid") {
    mangaTableWrap.style.display = "none";
    mangaGrid.style.display = "grid";
    let html = "";
    for (let i = 0; i < count; i++) {
      html += `
        <div class="manga-card skeleton-card" aria-hidden="true">
          <div class="card-cover-wrap">
            <div class="skeleton-shimmer skeleton-cover"></div>
            <div class="skeleton-shimmer skeleton-status-pill"></div>
            <div class="skeleton-shimmer skeleton-read-badge"></div>
            <div class="card-progress-bar-wrap">
              <div class="skeleton-shimmer" style="height: 100%; width: ${30 + (i * 17) % 65}%;"></div>
            </div>
          </div>
          <div class="card-body">
            <div class="skeleton-shimmer skeleton-line skeleton-title"></div>
            <div class="skeleton-shimmer skeleton-line skeleton-subtitle"></div>
            <div class="skeleton-tags">
              <div class="skeleton-shimmer skeleton-tag"></div>
              <div class="skeleton-shimmer skeleton-tag" style="width: 42px;"></div>
            </div>
            <div class="skeleton-chips">
              <div class="skeleton-shimmer skeleton-chip"></div>
              <div class="skeleton-shimmer skeleton-chip"></div>
            </div>
          </div>
        </div>
      `;
    }
    mangaGrid.innerHTML = html;
  } else {
    mangaGrid.style.display = "none";
    mangaTableWrap.style.display = "block";
    let rows = "";
    for (let i = 0; i < 10; i++) {
      rows += `
        <tr class="skeleton-row" aria-hidden="true">
          <td class="td-cover"><div class="skeleton-shimmer skeleton-table-thumb"></div></td>
          <td class="td-title">
            <div class="skeleton-shimmer skeleton-table-line" style="width: ${55 + (i * 11) % 40}%;"></div>
            <div class="skeleton-shimmer skeleton-table-line" style="width: 35%; height: 10px;"></div>
          </td>
          <td class="td-status"><div class="skeleton-shimmer skeleton-table-line" style="width: 75px; height: 18px; border-radius: 4px;"></div></td>
          <td class="td-progress">
            <div class="skeleton-shimmer skeleton-table-line" style="width: 100%; height: 12px;"></div>
            <div class="skeleton-shimmer skeleton-table-bar" style="width: 100%;"></div>
          </td>
          <td class="td-links">
            <div style="display: flex; gap: 4px;">
              <div class="skeleton-shimmer skeleton-chip"></div>
              <div class="skeleton-shimmer skeleton-chip"></div>
            </div>
          </td>
          <td class="td-actions">
            <div class="skeleton-shimmer skeleton-table-line" style="width: 58px; height: 26px; border-radius: 4px; margin-left: auto;"></div>
          </td>
        </tr>
      `;
    }
    mangaTableBody.innerHTML = rows;
  }
}

async function init() {
  const { theme } = await browser.storage.local.get("theme");
  applyTheme(theme || "dark");

  showLibrarySkeleton();

  const res = await browser.storage.local.get(["savedAccounts", "savedUsername"]);
  accounts = res.savedAccounts || [];
  const savedUser = res.savedUsername || "";

  renderAccountOptions(savedUser);
  currentAccountKey = normalizeAccountKey(accountSelect.value || savedUser);

  await loadCurrentAccountLibrary();
  setupEventListeners();
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    btnThemeToggle.title = "Switch to Light theme";
  } else {
    document.body.classList.remove("dark");
    btnThemeToggle.title = "Switch to Dark theme";
  }
}

function renderAccountOptions(selectedUser = "") {
  accountSelect.innerHTML = "";

  const defaultOpt = document.createElement("option");
  defaultOpt.value = "";
  defaultOpt.textContent = "Default Account";
  accountSelect.appendChild(defaultOpt);

  let hasSelected = false;
  accounts.forEach(acc => {
    const opt = document.createElement("option");
    opt.value = acc.username;
    opt.textContent = acc.username;
    if (acc.username === selectedUser) {
      opt.selected = true;
      hasSelected = true;
    }
    accountSelect.appendChild(opt);
  });

  if (!hasSelected && selectedUser) {
    const opt = document.createElement("option");
    opt.value = selectedUser;
    opt.textContent = selectedUser;
    opt.selected = true;
    accountSelect.appendChild(opt);
  }
}

async function loadCurrentAccountLibrary() {
  showLibrarySkeleton();
  allManga = await getAccountMangaList(currentAccountKey);
  headerCountBadge.textContent = `${allManga.length} titles`;

  updateKPIDashboard();
  filterAndSort();
}

// 2. KPI Dashboard
function updateKPIDashboard() {
  const counts = {
    all: allManga.length,
    reading: 0,
    completed: 0,
    on_hold: 0,
    plan_to_read: 0,
    dropped: 0,
    re_reading: 0
  };

  allManga.forEach(item => {
    const s = item.status || "reading";
    if (counts[s] !== undefined) {
      counts[s]++;
    } else {
      counts.reading++;
    }
  });

  document.getElementById("kpiAll").textContent = counts.all;
  document.getElementById("kpiReading").textContent = counts.reading;
  document.getElementById("kpiCompleted").textContent = counts.completed;
  document.getElementById("kpiOnHold").textContent = counts.on_hold;
  document.getElementById("kpiPlanToRead").textContent = counts.plan_to_read;
  document.getElementById("kpiDropped").textContent = counts.dropped;
  document.getElementById("kpiReReading").textContent = counts.re_reading;
}

// 3. Filter & Sort Engine
function filterAndSort(keepPage = false) {
  const query = currentFilter.searchQuery.trim().toLowerCase();
  const status = currentFilter.status;
  const progress = currentFilter.progress;
  const lang = currentFilter.lang;

  filteredManga = allManga.filter(item => {
    // 1. Status Filter
    if (status !== "all") {
      const itemStatus = item.status || "reading";
      if (itemStatus !== status) return false;
    }

    // 2. Language Filter
    if (lang !== "all") {
      const langData = item.latestChaptersByLanguage || {};
      const availLangs = item.availableLanguages || [];
      const hasLang = Boolean(langData[lang]) || availLangs.includes(lang);
      if (!hasLang) return false;
    }

    // 3. Progress Filter
    if (progress !== "all") {
      const lastRead = String(item.lastReadChapter || "Unread").toLowerCase();
      const total = String(item.totalChapters || "Unknown").toLowerCase();

      if (progress === "unread" && lastRead !== "unread") return false;
      if (progress === "reading") {
        if (lastRead === "unread") return false;
        if (total !== "unknown" && lastRead === total) return false;
      }
      if (progress === "completed") {
        if (total === "unknown" || lastRead !== total) return false;
      }
    }

    // 4. Search Query
    if (query) {
      const titleEn = String(item.titleEn || "").toLowerCase();
      const titleJp = String(item.titleJp || "").toLowerCase();
      const url = String(item.url || "").toLowerCase();
      const id = String(item.id || "").toLowerCase();

      const match = titleEn.includes(query) ||
                    titleJp.includes(query) ||
                    id.includes(query) ||
                    url.includes(query);
      if (!match) return false;
    }

    return true;
  });

  applySorting();
  updateResultsHeader();

  if (!keepPage) {
    currentFilter.currentPage = 1;
  }

  renderCurrentView();
}

function parseChapterNumber(val) {
  if (!val || val === "Unknown" || val === "Unread") return -1;
  const match = String(val).match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : -1;
}

function applySorting() {
  const sort = currentFilter.sort;

  if (sort === "title_asc") {
    filteredManga.sort((a, b) => {
      const nameA = a.titleEn || a.titleJp || "";
      const nameB = b.titleEn || b.titleJp || "";
      return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: "base" });
    });
  } else if (sort === "title_desc") {
    filteredManga.sort((a, b) => {
      const nameA = a.titleEn || a.titleJp || "";
      const nameB = b.titleEn || b.titleJp || "";
      return nameB.localeCompare(nameA, undefined, { numeric: true, sensitivity: "base" });
    });
  } else if (sort === "chapters_desc") {
    filteredManga.sort((a, b) => {
      const numA = parseChapterNumber(a.totalChapters);
      const numB = parseChapterNumber(b.totalChapters);
      return numB - numA;
    });
  } else if (sort === "chapters_asc") {
    filteredManga.sort((a, b) => {
      const numA = parseChapterNumber(a.totalChapters);
      const numB = parseChapterNumber(b.totalChapters);
      return numA - numB;
    });
  } else if (sort === "read_desc") {
    filteredManga.sort((a, b) => {
      const numA = parseChapterNumber(a.lastReadChapter);
      const numB = parseChapterNumber(b.lastReadChapter);
      return numB - numA;
    });
  } else if (sort === "status") {
    const order = ["reading", "completed", "on_hold", "plan_to_read", "dropped", "re_reading"];
    filteredManga.sort((a, b) => {
      const idxA = order.indexOf(a.status || "reading");
      const idxB = order.indexOf(b.status || "reading");
      return (idxA >= 0 ? idxA : 99) - (idxB >= 0 ? idxB : 99);
    });
  } else if (sort === "random") {
    for (let i = filteredManga.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filteredManga[i], filteredManga[j]] = [filteredManga[j], filteredManga[i]];
    }
  }
}

function updateResultsHeader() {
  resultsCount.textContent = `Showing ${filteredManga.length} of ${allManga.length} manga`;

  activeFilterTags.innerHTML = "";
  if (currentFilter.status !== "all") {
    const cfg = STATUS_CONFIG[currentFilter.status];
    const tag = document.createElement("span");
    tag.className = "filter-tag";
    tag.innerHTML = `Status: ${cfg ? cfg.label : currentFilter.status} <span class="filter-tag-del" data-del="status">✕</span>`;
    activeFilterTags.appendChild(tag);
  }

  if (currentFilter.lang !== "all") {
    const info = LANG_MAP[currentFilter.lang];
    const tag = document.createElement("span");
    tag.className = "filter-tag";
    tag.innerHTML = `Language: ${info ? info.flag + " " + info.name : currentFilter.lang} <span class="filter-tag-del" data-del="lang">✕</span>`;
    activeFilterTags.appendChild(tag);
  }

  if (currentFilter.progress !== "all") {
    const tag = document.createElement("span");
    tag.className = "filter-tag";
    const label = progressFilter.options[progressFilter.selectedIndex]?.text || currentFilter.progress;
    tag.innerHTML = `Progress: ${label} <span class="filter-tag-del" data-del="progress">✕</span>`;
    activeFilterTags.appendChild(tag);
  }

  if (currentFilter.searchQuery.trim()) {
    const tag = document.createElement("span");
    tag.className = "filter-tag";
    tag.innerHTML = `Query: "${escapeHtml(currentFilter.searchQuery)}" <span class="filter-tag-del" data-del="query">✕</span>`;
    activeFilterTags.appendChild(tag);
  }

  activeFilterTags.querySelectorAll(".filter-tag-del").forEach(el => {
    el.addEventListener("click", () => {
      const del = el.getAttribute("data-del");
      if (del === "status") setStatusFilter("all");
      else if (del === "lang") {
        langFilter.value = "all";
        currentFilter.lang = "all";
        filterAndSort();
      } else if (del === "progress") {
        progressFilter.value = "all";
        currentFilter.progress = "all";
        filterAndSort();
      } else if (del === "query") {
        searchInput.value = "";
        btnClearSearch.style.display = "none";
        currentFilter.searchQuery = "";
        filterAndSort();
      }
    });
  });
}

// 4. View Rendering
function renderCurrentView() {
  if (filteredManga.length === 0) {
    mangaGrid.style.display = "none";
    mangaTableWrap.style.display = "none";
    paginationBar.style.display = "none";
    emptyState.style.display = "block";

    if (allManga.length === 0) {
      emptyTitle.textContent = "Your library is empty";
      emptyDesc.textContent = "Open the extension popup on MangaDex and click 'Start Scrape' to back up your manga library!";
      btnResetFilters.style.display = "none";
    } else {
      emptyTitle.textContent = "No matching manga found";
      emptyDesc.textContent = "Try adjusting your search keywords, clear filter tags, or choose 'All Manga'.";
      btnResetFilters.style.display = "inline-block";
    }
    return;
  }

  emptyState.style.display = "none";

  const total = filteredManga.length;
  const pageSize = currentFilter.pageSize === "all" ? total : parseInt(currentFilter.pageSize, 10);
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (currentFilter.currentPage > totalPages) currentFilter.currentPage = totalPages;

  const startIdx = (currentFilter.currentPage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, total);
  const pageItems = filteredManga.slice(startIdx, endIdx);

  if (currentFilter.viewMode === "grid") {
    mangaTableWrap.style.display = "none";
    mangaGrid.style.display = "grid";
    renderGridCards(pageItems);
  } else {
    mangaGrid.style.display = "none";
    mangaTableWrap.style.display = "block";
    renderTableRows(pageItems);
  }

  renderPagination(total, startIdx + 1, endIdx, totalPages);
}

function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function highlightMatch(text, query) {
  const escaped = escapeHtml(text);
  if (!query) return escaped;
  const q = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!q) return escaped;
  const regex = new RegExp(`(${q})`, "gi");
  return escaped.replace(regex, '<mark class="search-match">$1</mark>');
}

function calculateProgress(lastRead, total) {
  const readNum = parseChapterNumber(lastRead);
  const totalNum = parseChapterNumber(total);
  if (readNum <= 0 || totalNum <= 0) return 0;
  return Math.min(100, Math.round((readNum / totalNum) * 100));
}

// Available chapters by language generator for cards
function buildLanguageChaptersHtml(item, selectedLang = "all") {
  const langData = item.latestChaptersByLanguage || {};
  const availLangs = item.availableLanguages || [];
  const pills = [];

  if (Object.keys(langData).length > 0) {
    if (selectedLang !== "all" && langData[selectedLang]) {
      const info = LANG_MAP[selectedLang] || { flag: "", name: selectedLang.toUpperCase() };
      pills.push(`<span class="lang-chap-pill lang-chap-${selectedLang}">${info.flag} ${selectedLang.toUpperCase()}: Ch. ${escapeHtml(langData[selectedLang])}</span>`);
    } else {
      if (langData.en) pills.push(`<span class="lang-chap-pill lang-chap-en" title="English: Ch. ${langData.en}">🇬🇧 EN: Ch. ${escapeHtml(langData.en)}</span>`);
      if (langData.vi) pills.push(`<span class="lang-chap-pill lang-chap-vi" title="Vietnamese: Ch. ${langData.vi}">🇻🇳 VI: Ch. ${escapeHtml(langData.vi)}</span>`);
      if (langData.ja) pills.push(`<span class="lang-chap-pill lang-chap-ja" title="Raw / Japanese: Ch. ${langData.ja}">🇯🇵 RAW: Ch. ${escapeHtml(langData.ja)}</span>`);
    }
  }

  if (pills.length === 0 && availLangs.length > 0) {
    pills.push(`<span class="lang-chap-pill lang-chap-gen">⚡ Available: Ch. ${escapeHtml(item.totalChapters || "?")}</span>`);
    availLangs.slice(0, 3).forEach(code => {
      const info = LANG_MAP[code];
      const flag = info ? info.flag : "";
      pills.push(`<span class="lang-chap-pill lang-chap-${code}">${flag} ${code.toUpperCase()}</span>`);
    });
    if (availLangs.length > 3) {
      pills.push(`<span class="lang-chap-pill lang-chap-unread">+${availLangs.length - 3}</span>`);
    }
  }

  if (pills.length === 0) {
    const chapText = (item.totalChapters && item.totalChapters !== "Unknown") ? `Ch. ${item.totalChapters}` : "Unknown";
    pills.push(`<span class="lang-chap-pill lang-chap-gen" title="Latest available chapter">⚡ Latest: ${escapeHtml(chapText)}</span>`);
  }

  return `<div class="card-lang-row">${pills.join("")}</div>`;
}

// Grid Card Renderer
function renderGridCards(items) {
  mangaGrid.innerHTML = "";
  const query = currentFilter.searchQuery;

  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "manga-card";

    const s = item.status || "reading";
    const statusCfg = STATUS_CONFIG[s] || STATUS_CONFIG.reading;
    const progressPct = calculateProgress(item.lastReadChapter, item.totalChapters);

    const titleEn = item.titleEn || item.titleJp || "Untitled Manga";
    const titleJp = item.titleJp || "";

    // Cover Image or Gradient Monogram Placeholder
    let coverHtml = "";
    if (item.coverUrl) {
      coverHtml = `
        <img class="card-cover-img" src="${escapeHtml(item.coverUrl)}" alt="${escapeHtml(titleEn)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <div class="card-cover-placeholder" style="display: none;">
          <div class="placeholder-monogram">${getMonogram(titleEn)}</div>
          <div class="placeholder-title">${escapeHtml(titleEn)}</div>
        </div>
      `;
    } else {
      coverHtml = `
        <div class="card-cover-placeholder">
          <div class="placeholder-monogram">${getMonogram(titleEn)}</div>
          <div class="placeholder-title">${escapeHtml(titleEn)}</div>
        </div>
      `;
    }

    // Top-Right: Current last read chapter
    let readBadgeHtml = "";
    if (item.lastReadChapter && item.lastReadChapter !== "Unread") {
      readBadgeHtml = `<span class="card-read-badge badge-has-read" title="Current last read chapter">📖 Read: Ch. ${escapeHtml(item.lastReadChapter)}</span>`;
    } else {
      readBadgeHtml = `<span class="card-read-badge badge-unread" title="No chapters read yet">📖 Unread</span>`;
    }

    // Body: Available chapters by language row
    const langChaptersHtml = buildLanguageChaptersHtml(item, currentFilter.lang);

    // Links Chips
    const linkChips = buildLinkChipsHtml(item);

    card.innerHTML = `
      <div class="card-cover-wrap">
        ${coverHtml}
        <span class="card-status-pill ${statusCfg.cls}">${statusCfg.label}</span>
        ${readBadgeHtml}
        <div class="card-progress-bar-wrap">
          <div class="card-progress-bar-fill" style="width: ${progressPct}%;"></div>
        </div>
      </div>
      <div class="card-body">
        <div class="card-title-en" title="${escapeHtml(titleEn)}">${highlightMatch(titleEn, query)}</div>
        <div class="card-title-jp" title="${escapeHtml(titleJp)}">${highlightMatch(titleJp, query)}</div>
        ${langChaptersHtml}
        <div class="card-links-row">
          ${linkChips}
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      openDetailModal(item);
    });

    mangaGrid.appendChild(card);
  });
}

// Table / List View Renderer
function renderTableRows(items) {
  mangaTableBody.innerHTML = "";
  const query = currentFilter.searchQuery;

  items.forEach(item => {
    const tr = document.createElement("tr");
    tr.className = "manga-table-row";

    const s = item.status || "reading";
    const statusCfg = STATUS_CONFIG[s] || STATUS_CONFIG.reading;
    const progressPct = calculateProgress(item.lastReadChapter, item.totalChapters);

    const titleEn = item.titleEn || item.titleJp || "Untitled Manga";
    const titleJp = item.titleJp || "";

    const coverSrc = item.coverUrl || "../icons/icon-48.png";
    const linkChips = buildLinkChipsHtml(item);

    // Read progress formatting without emojis
    const hasRead = item.lastReadChapter && item.lastReadChapter !== "Unread";
    const readNumber = hasRead ? `Ch. ${escapeHtml(item.lastReadChapter)}` : "Unread";
    const totalChapters = (item.totalChapters && item.totalChapters !== "Unknown") ? `Ch. ${escapeHtml(item.totalChapters)}` : "Unknown";

    let availText = "";
    if (item.latestChaptersByLanguage && Object.keys(item.latestChaptersByLanguage).length > 0) {
      const parts = [];
      if (item.latestChaptersByLanguage.en) parts.push(`EN ${item.latestChaptersByLanguage.en}`);
      if (item.latestChaptersByLanguage.vi) parts.push(`VI ${item.latestChaptersByLanguage.vi}`);
      if (item.latestChaptersByLanguage.ja) parts.push(`JA ${item.latestChaptersByLanguage.ja}`);
      availText = `<div class="table-avail-text" title="Available chapters">${parts.join(" • ")}</div>`;
    } else {
      availText = `<div class="table-avail-text" title="Latest available chapter">Latest: ${totalChapters}</div>`;
    }

    tr.innerHTML = `
      <td class="td-cover">
        <img class="table-cover-thumb" src="${escapeHtml(coverSrc)}" alt="Cover" loading="lazy" onerror="this.src='../icons/icon-48.png'">
      </td>
      <td class="td-title">
        <div class="table-title-main" title="${escapeHtml(titleEn)}">${highlightMatch(titleEn, query)}</div>
        ${titleJp ? `<div class="table-title-sub" title="${escapeHtml(titleJp)}">${highlightMatch(titleJp, query)}</div>` : ""}
      </td>
      <td class="td-status">
        <span class="table-status-pill status-${s}">
          <span class="table-status-dot"></span>
          <span>${statusCfg.label}</span>
        </span>
      </td>
      <td class="td-progress">
        <div class="table-progress-wrap">
          <div class="table-progress-header">
            <span class="prog-read ${hasRead ? "has-read" : "is-unread"}">${readNumber}</span>
            <span class="prog-pct">${progressPct}%</span>
          </div>
          <div class="table-progress-bar">
            <div class="table-progress-fill" style="width: ${progressPct}%;"></div>
          </div>
          ${availText}
        </div>
      </td>
      <td class="td-links">
        <div class="table-links-wrap">${linkChips}</div>
      </td>
      <td class="td-actions">
        <button class="btn-table-action btn-view-detail" type="button" title="View details">
          <span>Details</span>
          <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </td>
    `;

    tr.querySelector(".btn-view-detail").addEventListener("click", (e) => {
      e.stopPropagation();
      openDetailModal(item);
    });
    tr.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest("button")) return;
      openDetailModal(item);
    });

    mangaTableBody.appendChild(tr);
  });
}

function getMonogram(title) {
  if (!title) return "M";
  const words = title.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return title.slice(0, 2).toUpperCase();
}

function buildLinkChipsHtml(item) {
  const chips = [];
  if (item.url) {
    chips.push(`<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-md" title="Open on MangaDex"><img src="../icons/mangadex.svg" width="13" height="13" alt="MangaDex"></a>`);
  }

  const links = item.externalLinks || [];
  links.forEach(l => {
    if (l.includes("myanimelist.net")) {
      chips.push(`<a href="${escapeHtml(l)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-mal" title="MyAnimeList"><img src="../icons/myanimelist.svg" width="13" height="13" alt="MyAnimeList"></a>`);
    } else if (l.includes("anilist.co")) {
      chips.push(`<a href="${escapeHtml(l)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-al" title="AniList"><img src="../icons/anilist.svg" width="13" height="13" alt="AniList"></a>`);
    } else if (l.includes("mangaupdates.com")) {
      chips.push(`<a href="${escapeHtml(l)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-mu" title="MangaUpdates"><img src="../icons/mangaupdates.svg" width="13" height="13" alt="MangaUpdates"></a>`);
    } else if (l.includes("anime-planet.com")) {
      chips.push(`<a href="${escapeHtml(l)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-ap" title="Anime-Planet"><img src="../icons/animeplanet.svg" width="13" height="13" alt="Anime-Planet"></a>`);
    } else if (l.includes("kitsu.app") || l.includes("kitsu.io")) {
      chips.push(`<a href="${escapeHtml(l)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-kt" title="Kitsu"><img src="../icons/kitsu.svg" width="13" height="13" alt="Kitsu"></a>`);
    }
  });

  const queryTitle = item.titleEn || item.titleJp || "";
  if (queryTitle) {
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(queryTitle + " manga")}`;
    chips.push(`<a href="${escapeHtml(googleUrl)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn chip-gg" title="Search on Google"><img src="../icons/google.svg" width="13" height="13" alt="Google"></a>`);
  }

  return chips.join("");
}

// 5. Pagination Controls
function renderPagination(total, start, end, totalPages) {
  if (currentFilter.pageSize === "all" || totalPages <= 1) {
    paginationBar.style.display = "none";
    return;
  }

  paginationBar.style.display = "flex";
  paginationInfo.textContent = `Showing ${start}-${end} of ${total} manga (Page ${currentFilter.currentPage} of ${totalPages})`;

  paginationControls.innerHTML = "";

  const btnPrev = document.createElement("button");
  btnPrev.className = "page-btn";
  btnPrev.textContent = "‹ Prev";
  btnPrev.disabled = currentFilter.currentPage <= 1;
  btnPrev.addEventListener("click", () => {
    if (currentFilter.currentPage > 1) {
      currentFilter.currentPage--;
      renderCurrentView();
      window.scrollTo({ top: 120, behavior: "smooth" });
    }
  });
  paginationControls.appendChild(btnPrev);

  const cur = currentFilter.currentPage;
  let pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (cur > 3) pages.push("...");
    const startP = Math.max(2, cur - 1);
    const endP = Math.min(totalPages - 1, cur + 1);
    for (let i = startP; i <= endP; i++) pages.push(i);
    if (cur < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  pages.forEach(p => {
    if (p === "...") {
      const span = document.createElement("span");
      span.style.padding = "0 4px";
      span.style.color = "var(--text-muted)";
      span.textContent = "…";
      paginationControls.appendChild(span);
    } else {
      const btn = document.createElement("button");
      btn.className = `page-btn ${p === cur ? "active" : ""}`;
      btn.textContent = p;
      btn.addEventListener("click", () => {
        currentFilter.currentPage = p;
        renderCurrentView();
        window.scrollTo({ top: 120, behavior: "smooth" });
      });
      paginationControls.appendChild(btn);
    }
  });

  const btnNext = document.createElement("button");
  btnNext.className = "page-btn";
  btnNext.textContent = "Next ›";
  btnNext.disabled = currentFilter.currentPage >= totalPages;
  btnNext.addEventListener("click", () => {
    if (currentFilter.currentPage < totalPages) {
      currentFilter.currentPage++;
      renderCurrentView();
      window.scrollTo({ top: 120, behavior: "smooth" });
    }
  });
  paginationControls.appendChild(btnNext);
}

// 6. Detail Modal
function openDetailModal(item) {
  currentActiveDetailItem = item;
  const s = item.status || "reading";
  const statusCfg = STATUS_CONFIG[s] || STATUS_CONFIG.reading;
  const progressPct = calculateProgress(item.lastReadChapter, item.totalChapters);

  const titleEn = item.titleEn || item.titleJp || "Untitled Manga";
  const titleJp = item.titleJp || "";

  detailTitleEn.textContent = titleEn;
  detailTitleJp.textContent = titleJp || "No native title available";

  detailStatusBadge.className = `detail-status-badge ${statusCfg.cls}`;
  detailStatusBadge.textContent = statusCfg.label;

  // Current last read chapter
  const lastReadVal = (item.lastReadChapter && item.lastReadChapter !== "Unread") ? item.lastReadChapter : "";
  detailInputReadChap.value = lastReadVal;
  
  if (lastReadVal) {
    detailProgressRatio.textContent = `Read: Ch. ${lastReadVal} / Available: Ch. ${item.totalChapters || "Unknown"} (${progressPct}%)`;
  } else {
    detailProgressRatio.textContent = `Unread / Available: Ch. ${item.totalChapters || "Unknown"}`;
  }
  detailProgressBar.style.width = `${progressPct}%`;

  // Save Read Chapter handler
  btnSaveReadChap.onclick = async () => {
    const val = detailInputReadChap.value.trim();
    item.lastReadChapter = val || "Unread";
    await setAccountMangaList(currentAccountKey, allManga);
    showToast(`Reading progress saved: Ch. ${item.lastReadChapter}`, "success");
    
    const newPct = calculateProgress(item.lastReadChapter, item.totalChapters);
    detailProgressBar.style.width = `${newPct}%`;
    detailProgressRatio.textContent = `Read: Ch. ${item.lastReadChapter} / Available: Ch. ${item.totalChapters || "Unknown"} (${newPct}%)`;
    filterAndSort(true);
  };

  detailMangaId.textContent = item.id || "N/A";
  detailLinkMangaDex.href = item.url || `https://mangadex.org/title/${item.id}`;

  // Cover in modal
  detailCoverWrap.innerHTML = "";
  if (item.coverUrl) {
    const img = document.createElement("img");
    img.src = item.coverUrl;
    img.alt = titleEn;
    img.onerror = () => {
      detailCoverWrap.innerHTML = `
        <div class="card-cover-placeholder">
          <div class="placeholder-monogram">${getMonogram(titleEn)}</div>
          <div class="placeholder-title">${escapeHtml(titleEn)}</div>
        </div>
      `;
    };
    detailCoverWrap.appendChild(img);
  } else {
    detailCoverWrap.innerHTML = `
      <div class="card-cover-placeholder">
        <div class="placeholder-monogram">${getMonogram(titleEn)}</div>
        <div class="placeholder-title">${escapeHtml(titleEn)}</div>
      </div>
    `;
  }

  // Chapters Available by Language in modal
  renderDetailLanguageList(item);

  // Fetch single manga chapters button
  btnFetchDetailChapters.onclick = async () => {
    btnFetchDetailChapters.disabled = true;
    btnFetchDetailChapters.textContent = "Scanning...";
    try {
      const langs = await fetchMangaLanguageChapters(item.id, ["en", "vi", "ja"]);
      if (Object.keys(langs).length > 0) {
        item.latestChaptersByLanguage = langs;
        if (langs.en && (!item.totalChapters || item.totalChapters === "Unknown")) {
          item.totalChapters = langs.en;
        }
        await setAccountMangaList(currentAccountKey, allManga);
        showToast("Language chapters updated!", "success");
        renderDetailLanguageList(item);
        filterAndSort(true);
      } else {
        showToast("No language chapters found for this title.", "info");
      }
    } catch (e) {
      showToast("Error connecting to MangaDex API.", "error");
    } finally {
      btnFetchDetailChapters.disabled = false;
      btnFetchDetailChapters.innerHTML = `
        <svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="none"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
        <span>Scan from MangaDex</span>
      `;
    }
  };

  // External Links Grid
  detailLinksGrid.innerHTML = "";
  if (item.url) {
    addDetailLinkButton("MangaDex Page", item.url, "chip-md");
  }

  const links = item.externalLinks || [];
  links.forEach(l => {
    if (l.includes("myanimelist.net")) addDetailLinkButton("MyAnimeList", l, "chip-mal");
    else if (l.includes("anilist.co")) addDetailLinkButton("AniList", l, "chip-al");
    else if (l.includes("mangaupdates.com")) addDetailLinkButton("MangaUpdates", l, "chip-mu");
    else if (l.includes("anime-planet.com")) addDetailLinkButton("Anime-Planet", l, "chip-ap");
    else if (l.includes("kitsu.app") || l.includes("kitsu.io")) addDetailLinkButton("Kitsu", l, "chip-kt");
    else addDetailLinkButton("Database Link", l, "chip-db");
  });

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(titleEn + " manga")}`;
  addDetailLinkButton("Search Google", googleSearchUrl, "chip-gg");

  // Copy buttons
  btnCopyId.onclick = () => {
    navigator.clipboard.writeText(item.id || "");
    btnCopyId.textContent = "Copied ✓";
    setTimeout(() => { btnCopyId.textContent = "Copy"; }, 1500);
    showToast("MangaDex ID copied to clipboard!", "success");
  };

  btnDetailCopyTitle.onclick = () => {
    navigator.clipboard.writeText(titleEn);
    showToast("Title copied to clipboard!", "success");
  };

  btnDetailCopyMarkdown.onclick = () => {
    const md = `[${titleEn}](${item.url || `https://mangadex.org/title/${item.id}`}) - Status: ${statusCfg.label} (Read: ${item.lastReadChapter || "Unread"}/${item.totalChapters || "Unknown"} ch.)`;
    navigator.clipboard.writeText(md);
    showToast("Markdown link copied!", "success");
  };

  detailModal.style.display = "flex";
}

function renderDetailLanguageList(item) {
  detailLangList.innerHTML = "";
  const langData = item.latestChaptersByLanguage || {};
  const availLangs = item.availableLanguages || Object.keys(langData);

  const allTargetLangs = Array.from(new Set(["en", "vi", "ja", ...availLangs]));

  allTargetLangs.forEach(code => {
    const info = LANG_MAP[code] || { name: code.toUpperCase(), flag: "🌐" };
    const latestChap = langData[code];

    if (!latestChap && availLangs.length > 0 && !availLangs.includes(code)) return;

    const row = document.createElement("div");
    row.className = "detail-lang-row";

    const hasTranslation = Boolean(latestChap);
    const chapDisplay = latestChap ? `Ch. ${latestChap}` : (availLangs.includes(code) ? "Translated (click scan to fetch)" : "No translation available");
    const chapClass = hasTranslation ? "detail-lang-chap has-chap" : "detail-lang-chap no-chap";
    const readUrl = `https://mangadex.org/title/${item.id}`;

    row.innerHTML = `
      <div class="detail-lang-info">
        <span class="detail-lang-flag" style="font-size: 15px;">${info.flag}</span>
        <span class="detail-lang-name">${escapeHtml(info.name)}</span>
        <span class="${chapClass}">${escapeHtml(chapDisplay)}</span>
      </div>
      <div class="detail-lang-actions">
        <a href="${escapeHtml(readUrl)}" target="_blank" rel="noopener noreferrer" class="btn-read-lang">Read on MD ↗</a>
      </div>
    `;

    detailLangList.appendChild(row);
  });
}

async function fetchMangaLanguageChapters(mangaId, targetLangs = ["en", "vi", "ja"]) {
  const result = {};
  for (const lang of targetLangs) {
    try {
      const res = await fetch(`https://api.mangadex.org/manga/${mangaId}/aggregate?translatedLanguage[]=${lang}`);
      if (res.ok) {
        const json = await res.json();
        const volumes = json.volumes || {};
        let maxChap = -1;
        for (const volKey of Object.keys(volumes)) {
          const chapters = volumes[volKey].chapters || {};
          for (const chapKey of Object.keys(chapters)) {
            const num = parseFloat(chapKey);
            if (!isNaN(num) && num > maxChap) {
              maxChap = num;
            }
          }
        }
        if (maxChap >= 0) {
          result[lang] = String(maxChap);
        }
      }
    } catch (e) {
      console.warn(`Aggregate error for ${lang}:`, e);
    }
  }
  return result;
}

function addDetailLinkButton(label, url, cls) {
  const a = document.createElement("a");
  a.className = `chip-link ${cls}`;
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";

  let iconFile = "database.svg";
  if (label === "MangaDex Page" || cls === "chip-md") {
    iconFile = "mangadex.svg";
  } else if (label === "MyAnimeList" || cls === "chip-mal") {
    iconFile = "myanimelist.svg";
  } else if (label === "AniList" || cls === "chip-al") {
    iconFile = "anilist.svg";
  } else if (label === "MangaUpdates" || cls === "chip-mu") {
    iconFile = "mangaupdates.svg";
  } else if (label === "Search Google" || cls === "chip-gg") {
    iconFile = "google.svg";
  } else if (label === "Anime-Planet" || cls === "chip-ap" || url.includes("anime-planet.com")) {
    iconFile = "animeplanet.svg";
  } else if (label === "Kitsu" || cls === "chip-kt" || url.includes("kitsu.app") || url.includes("kitsu.io")) {
    iconFile = "kitsu.svg";
  }

  a.innerHTML = `<img src="../icons/${iconFile}" width="14" height="14" alt="${escapeHtml(label)}" class="detail-link-icon"><span>${escapeHtml(label)}</span> <span class="chip-arrow">↗</span>`;
  detailLinksGrid.appendChild(a);
}

function closeDetailModal() {
  detailModal.style.display = "none";
  currentActiveDetailItem = null;
}

// 7. Event Listeners Setup
function setupEventListeners() {
  accountSelect.addEventListener("change", async () => {
    currentAccountKey = normalizeAccountKey(accountSelect.value);
    await loadCurrentAccountLibrary();
    showToast(`Switched account: ${accountSelect.value || "Default"}`, "info");
  });

  btnThemeToggle.addEventListener("click", async () => {
    const isDark = document.body.classList.toggle("dark");
    const newTheme = isDark ? "dark" : "light";
    applyTheme(newTheme);
    await browser.storage.local.set({ theme: newTheme });
  });

  btnRefresh.addEventListener("click", async () => {
    await loadCurrentAccountLibrary();
    showToast("Library reloaded from storage.", "info");
  });

  let searchTimer = null;
  searchInput.addEventListener("input", () => {
    btnClearSearch.style.display = searchInput.value ? "flex" : "none";
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      currentFilter.searchQuery = searchInput.value;
      filterAndSort();
    }, 150);
  });

  btnClearSearch.addEventListener("click", () => {
    searchInput.value = "";
    btnClearSearch.style.display = "none";
    currentFilter.searchQuery = "";
    filterAndSort();
    searchInput.focus();
  });

  document.querySelectorAll(".kpi-card").forEach(card => {
    card.addEventListener("click", () => {
      const st = card.getAttribute("data-status");
      setStatusFilter(st);
    });
  });

  statusPills.querySelectorAll(".pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const st = btn.getAttribute("data-status");
      setStatusFilter(st);
    });
  });

  progressFilter.addEventListener("change", () => {
    currentFilter.progress = progressFilter.value;
    filterAndSort();
  });

  langFilter.addEventListener("change", () => {
    currentFilter.lang = langFilter.value;
    filterAndSort();
  });

  sortSelect.addEventListener("change", () => {
    currentFilter.sort = sortSelect.value;
    filterAndSort(true);
  });

  pageSizeSelect.addEventListener("change", () => {
    currentFilter.pageSize = pageSizeSelect.value === "all" ? "all" : parseInt(pageSizeSelect.value, 10);
    currentFilter.currentPage = 1;
    renderCurrentView();
  });

  btnViewGrid.addEventListener("click", () => {
    btnViewGrid.classList.add("active");
    btnViewList.classList.remove("active");
    currentFilter.viewMode = "grid";
    renderCurrentView();
  });

  btnViewList.addEventListener("click", () => {
    btnViewList.classList.add("active");
    btnViewGrid.classList.remove("active");
    currentFilter.viewMode = "list";
    renderCurrentView();
  });

  btnResetFilters.addEventListener("click", () => {
    resetAllFilters();
  });

  btnDetailClose.addEventListener("click", closeDetailModal);
  detailModal.addEventListener("click", (e) => {
    if (e.target === detailModal) closeDetailModal();
  });

  btnExportClose.addEventListener("click", () => exportModal.style.display = "none");
  exportModal.addEventListener("click", (e) => {
    if (e.target === exportModal) exportModal.style.display = "none";
  });

  btnImportClose.addEventListener("click", () => importModal.style.display = "none");
  importModal.addEventListener("click", (e) => {
    if (e.target === importModal) importModal.style.display = "none";
  });

  coverFetchModal.addEventListener("click", (e) => {
    if (e.target === coverFetchModal) coverFetchModal.style.display = "none";
  });

  btnOpenExport.addEventListener("click", () => {
    exportFilteredCount.textContent = filteredManga.length;
    exportAllCount.textContent = allManga.length;
    exportModal.style.display = "flex";
  });

  btnOpenImport.addEventListener("click", () => {
    importPreview.style.display = "none";
    fileImportInput.value = "";
    importModal.style.display = "flex";
  });

  setupExportHandlers();
  setupImportHandlers();
  setupCoverFetcher();
  setupSyncChapters();

  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      btnScrollTop.classList.add("show");
    } else {
      btnScrollTop.classList.remove("show");
    }
  });

  btnScrollTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") {
      if (e.key === "Escape") {
        e.target.blur();
        if (searchInput.value) {
          searchInput.value = "";
          btnClearSearch.style.display = "none";
          currentFilter.searchQuery = "";
          filterAndSort();
        }
      }
      return;
    }

    if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      closeDetailModal();
      exportModal.style.display = "none";
      importModal.style.display = "none";
      coverFetchModal.style.display = "none";
      hideSyncChaptersModal();
    } else if (e.key.toLowerCase() === "g") {
      if (currentFilter.viewMode === "grid") btnViewList.click();
      else btnViewGrid.click();
    } else if (e.key.toLowerCase() === "t") {
      btnThemeToggle.click();
    }
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local") {
      const key = `mangaList_${currentAccountKey}`;
      if (changes[key] || changes.mangaList) {
        loadCurrentAccountLibrary();
      }
      if (changes.theme) {
        applyTheme(changes.theme.newValue);
      }
    }
  });
}

function setStatusFilter(st) {
  currentFilter.status = st;

  statusPills.querySelectorAll(".pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-status") === st);
  });

  document.querySelectorAll(".kpi-card").forEach(card => {
    card.classList.toggle("active", card.getAttribute("data-status") === st);
  });

  filterAndSort();
}

function resetAllFilters() {
  searchInput.value = "";
  btnClearSearch.style.display = "none";
  currentFilter.searchQuery = "";
  currentFilter.status = "all";
  currentFilter.progress = "all";
  currentFilter.lang = "all";
  currentFilter.sort = "title_asc";
  sortSelect.value = "title_asc";
  progressFilter.value = "all";
  langFilter.value = "all";

  setStatusFilter("all");
}

// 8. Export Handlers
function setupExportHandlers() {
  function getExportList() {
    const scope = document.querySelector('input[name="exportScope"]:checked')?.value || "filtered";
    return scope === "all" ? allManga : filteredManga;
  }

  btnExportTxt.addEventListener("click", () => {
    const list = getExportList();
    if (!list.length) return showToast("No manga to export!", "error");
    const content = buildGroupedText(list);
    downloadBlob(new Blob([content], { type: "text/plain;charset=utf-8;" }), `manga_library_${currentAccountKey}.txt`);
    showToast(`Exported ${list.length} manga to TXT`, "success");
    exportModal.style.display = "none";
  });

  btnExportMd.addEventListener("click", () => {
    const list = getExportList();
    if (!list.length) return showToast("No manga to export!", "error");
    const content = buildGroupedMarkdown(list);
    downloadBlob(new Blob([content], { type: "text/markdown;charset=utf-8;" }), `manga_library_${currentAccountKey}.md`);
    showToast(`Exported ${list.length} manga to Markdown`, "success");
    exportModal.style.display = "none";
  });

  btnExportCsv.addEventListener("click", () => {
    const list = getExportList();
    if (!list.length) return showToast("No manga to export!", "error");
    const headers = ["Japanese Title", "English Title", "Status", "Total Chapters", "Last Read Chapter", "URL", "Links (MAL/AniList/MU)", "Cover URL", "Available Languages"];
    const rows = list.map(item => [
      escapeCsv(item.titleJp || ""),
      escapeCsv(item.titleEn || ""),
      escapeCsv(item.status || "reading"),
      item.totalChapters ?? "",
      item.lastReadChapter ?? "",
      escapeCsv(item.url || ""),
      escapeCsv((item.externalLinks || []).join(" | ")),
      escapeCsv(item.coverUrl || ""),
      escapeCsv((item.availableLanguages || []).join(" | "))
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
    downloadBlob(new Blob([csvContent], { type: "text/csv;charset=utf-8;" }), `manga_library_${currentAccountKey}.csv`);
    showToast(`Exported ${list.length} manga to CSV`, "success");
    exportModal.style.display = "none";
  });

  btnExportJson.addEventListener("click", () => {
    const list = getExportList();
    if (!list.length) return showToast("No manga to export!", "error");
    downloadBlob(new Blob([JSON.stringify(list, null, 2)], { type: "application/json" }), `manga_library_${currentAccountKey}.json`);
    showToast(`Exported ${list.length} manga to JSON`, "success");
    exportModal.style.display = "none";
  });
}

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

function buildGroupedText(mangaList) {
  const groups = {};
  for (const item of mangaList) {
    const s = item.status || "reading";
    const groupName = STATUS_CONFIG[s] ? STATUS_CONFIG[s].label : "Reading";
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
        lines.push(`# ${item.titleEn || item.titleJp || "Untitled"}`);
        const links = item.externalLinks && item.externalLinks.length > 0 ? item.externalLinks : [item.url];
        links.forEach(l => lines.push(l));
      }
    }
  }

  return lines.join("\n");
}

function buildGroupedMarkdown(mangaList) {
  const groups = {};
  for (const item of mangaList) {
    const s = item.status || "reading";
    const groupName = STATUS_CONFIG[s] ? STATUS_CONFIG[s].label : "Reading";
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(item);
  }

  const preferredOrder = ["Reading", "On-Hold", "Plan to Read", "Completed", "Dropped", "Re-reading"];
  const lines = [`# 📚 Manga Library Export (${mangaList.length} titles)`, ""];

  for (const groupName of preferredOrder) {
    const items = groups[groupName];
    if (items && items.length > 0) {
      lines.push(`## ${groupName} (${items.length})`);
      lines.push("");
      for (const item of items) {
        const title = item.titleEn || item.titleJp || "Untitled";
        const chapInfo = `[${item.lastReadChapter || "Unread"}/${item.totalChapters || "Unknown"} ch.]`;
        lines.push(`- **[${title}](${item.url})** ${chapInfo}`);
        if (item.externalLinks && item.externalLinks.length > 0) {
          lines.push(`  - Links: ${item.externalLinks.join(" | ")}`);
        }
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

// 9. Import Handlers
function setupImportHandlers() {
  importDropzone.addEventListener("click", () => fileImportInput.click());

  importDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    importDropzone.classList.add("dragover");
  });

  importDropzone.addEventListener("dragleave", () => {
    importDropzone.classList.remove("dragover");
  });

  importDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    importDropzone.classList.remove("dragover");
    if (e.dataTransfer.files?.length) {
      handleImportFile(e.dataTransfer.files[0]);
    }
  });

  fileImportInput.addEventListener("change", (e) => {
    if (e.target.files?.length) {
      handleImportFile(e.target.files[0]);
    }
  });

  btnImportMerge.addEventListener("click", async () => {
    if (!pendingImportItems.length) return;
    const existingMap = new Map(allManga.map(m => [m.id, m]));
    let added = 0;
    let updated = 0;

    for (const item of pendingImportItems) {
      if (existingMap.has(item.id)) {
        const current = existingMap.get(item.id);
        Object.assign(current, item);
        updated++;
      } else {
        allManga.push(item);
        existingMap.set(item.id, item);
        added++;
      }
    }

    await setAccountMangaList(currentAccountKey, allManga);
    showToast(`Merged: ${added} added, ${updated} updated!`, "success");
    importModal.style.display = "none";
    await loadCurrentAccountLibrary();
  });

  btnImportReplace.addEventListener("click", async () => {
    if (!pendingImportItems.length) return;
    if (confirm(`Replace all ${allManga.length} manga in current library with ${pendingImportItems.length} items from import?`)) {
      allManga = pendingImportItems;
      await setAccountMangaList(currentAccountKey, allManga);
      showToast(`Library replaced with ${allManga.length} manga!`, "success");
      importModal.style.display = "none";
      await loadCurrentAccountLibrary();
    }
  });
}

function handleImportFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = e.target.result;
      const items = parseImportText(text, file.name);
      if (!items || items.length === 0) {
        showToast("No valid manga entries found in file.", "error");
        return;
      }

      pendingImportItems = items;
      importPreviewName.textContent = file.name;
      importPreviewCount.textContent = items.length;
      importPreview.style.display = "block";
    } catch (err) {
      showToast(`Error parsing file: ${err.message}`, "error");
    }
  };
  reader.readAsText(file, "UTF-8");
}

function parseImportText(text, fileName) {
  const ext = fileName.split(".").pop().toLowerCase();

  if (ext === "json") {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.map(sanitizeImportItem).filter(Boolean) : [];
  }

  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const items = [];

  if (ext === "csv" || lines[0]?.toLowerCase().includes("title")) {
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length >= 2) {
        const url = cols[5] || "";
        const idMatch = url.match(/title\/([a-f0-9-]+)/i);
        const id = idMatch ? idMatch[1] : `imported_${Date.now()}_${i}`;
        items.push({
          id,
          titleJp: cols[0] || "",
          titleEn: cols[1] || cols[0] || "Untitled",
          status: normalizeStatus(cols[2] || "reading"),
          totalChapters: cols[3] || "Unknown",
          lastReadChapter: cols[4] || "Unread",
          url: url || `https://mangadex.org/title/${id}`,
          externalLinks: cols[6] ? cols[6].split("|").map(s => s.trim()).filter(Boolean) : [],
          coverUrl: cols[7] || "",
          availableLanguages: cols[8] ? cols[8].split("|").map(s => s.trim()).filter(Boolean) : []
        });
      }
    }
    return items;
  }

  let currentStatus = "reading";
  let currentTitle = "";

  for (const line of lines) {
    if (line.startsWith("###") || line.startsWith("##")) {
      currentStatus = normalizeStatus(line.replace(/^[#\s]+/, ""));
      continue;
    }
    if (line.startsWith("# ") || line.startsWith("- **")) {
      const cleanTitle = line.replace(/^[#\s\-*\[]+/, "").replace(/\]\(.*$/, "").trim();
      currentTitle = cleanTitle;
      continue;
    }
    if (line.includes("mangadex.org/title/")) {
      const idMatch = line.match(/title\/([a-f0-9-]+)/i);
      if (idMatch) {
        items.push({
          id: idMatch[1],
          titleEn: currentTitle || "Imported Title",
          titleJp: "",
          status: currentStatus,
          totalChapters: "Unknown",
          lastReadChapter: "Unread",
          url: `https://mangadex.org/title/${idMatch[1]}`,
          externalLinks: []
        });
        currentTitle = "";
      }
    }
  }

  return items;
}

function parseCsvLine(line) {
  const result = [];
  let inQuotes = false;
  let cur = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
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

function sanitizeImportItem(item) {
  if (!item) return null;
  const id = item.id || (item.url?.match(/title\/([a-f0-9-]+)/i)?.[1]) || `imported_${Math.random()}`;
  return {
    id,
    titleEn: item.titleEn || item.title || item.titleJp || "Untitled",
    titleJp: item.titleJp || "",
    status: normalizeStatus(item.status),
    totalChapters: item.totalChapters || "Unknown",
    lastReadChapter: item.lastReadChapter || "Unread",
    url: item.url || `https://mangadex.org/title/${id}`,
    externalLinks: Array.isArray(item.externalLinks) ? item.externalLinks : [],
    coverUrl: item.coverUrl || "",
    availableLanguages: Array.isArray(item.availableLanguages) ? item.availableLanguages : []
  };
}

// 10. Fetch Missing Covers from MangaDex API
function setupCoverFetcher() {
  btnFetchCovers.addEventListener("click", async () => {
    if (isFetchingCovers) return;

    const missing = allManga.filter(m => !m.coverUrl && m.id && m.id.length >= 30);
    if (missing.length === 0) {
      return showToast("All manga in your library already have covers!", "success");
    }

    if (!confirm(`Found ${missing.length} manga without cover art. Start fetching covers from MangaDex now?`)) {
      return;
    }

    isFetchingCovers = true;
    coverFetchModal.style.display = "flex";
    coverFetchProgressBar.style.width = "0%";
    coverFetchStatus.textContent = `Preparing to fetch covers for ${missing.length} manga...`;

    let fetchedCount = 0;
    const chunkSize = 50;

    for (let i = 0; i < missing.length; i += chunkSize) {
      if (!isFetchingCovers) break;

      const chunk = missing.slice(i, i + chunkSize);
      const idsQuery = chunk.map(m => `ids[]=${encodeURIComponent(m.id)}`).join("&");

      try {
        const res = await fetch(`https://api.mangadex.org/manga?limit=${chunkSize}&${idsQuery}&includes[]=cover_art`);
        if (res.ok) {
          const json = await res.json();
          const itemsData = json.data || [];

          for (const mData of itemsData) {
            const mId = mData.id;
            const coverRel = mData.relationships?.find(r => r.type === "cover_art");
            if (coverRel?.attributes?.fileName) {
              const coverUrl = `https://uploads.mangadex.org/covers/${mId}/${coverRel.attributes.fileName}.256.jpg`;
              const target = allManga.find(m => m.id === mId);
              if (target) {
                target.coverUrl = coverUrl;
                if (!target.availableLanguages && Array.isArray(mData.attributes?.availableTranslatedLanguages)) {
                  target.availableLanguages = mData.attributes.availableTranslatedLanguages;
                }
                fetchedCount++;
              }
            }
          }
        }
      } catch (err) {
        console.warn("Cover fetch chunk error:", err);
      }

      const pct = Math.round(((i + chunk.length) / missing.length) * 100);
      coverFetchProgressBar.style.width = `${pct}%`;
      coverFetchStatus.textContent = `Progress: ${Math.min(i + chunkSize, missing.length)} / ${missing.length} (${fetchedCount} covers found)...`;

      await new Promise(r => setTimeout(r, 220));
    }

    await setAccountMangaList(currentAccountKey, allManga);
    isFetchingCovers = false;
    coverFetchModal.style.display = "none";

    showToast(`Updated ${fetchedCount} manga covers!`, "success");
    filterAndSort(true);
  });

  btnStopCoverFetch.addEventListener("click", () => {
    isFetchingCovers = false;
    coverFetchStatus.textContent = "Stopping cover fetch...";
  });
}

// 11. Sync Chapters & Reading Progress Tool
function showSyncChaptersModal() {
  hideSyncFloatingWidget();
  syncTotalMangaCount.textContent = allManga.length;
  syncFilteredMangaCount.textContent = filteredManga.length;
  if (!isSyncingChapters) {
    syncProgressBar.style.width = "0%";
    syncStatus.textContent = "Ready to scan...";
    btnStartSyncChapters.style.display = "inline-block";
    btnStopSyncChapters.style.display = "none";
    if (btnMinimizeSyncChapters) btnMinimizeSyncChapters.style.display = "none";
    if (syncBgNotice) syncBgNotice.style.display = "none";
  } else {
    btnStartSyncChapters.style.display = "none";
    btnStopSyncChapters.style.display = "inline-block";
    if (btnMinimizeSyncChapters) btnMinimizeSyncChapters.style.display = "inline-block";
    if (syncBgNotice) syncBgNotice.style.display = "flex";
  }
  syncChaptersModal.style.display = "flex";
}

function hideSyncChaptersModal() {
  syncChaptersModal.style.display = "none";
  if (isSyncingChapters) {
    showSyncFloatingWidget();
  }
}

function showSyncFloatingWidget() {
  if (syncFloatingWidget && isSyncingChapters) {
    syncFloatingWidget.style.display = "flex";
  }
}

function hideSyncFloatingWidget() {
  if (syncFloatingWidget) {
    syncFloatingWidget.style.display = "none";
  }
}

function stopSyncChapters() {
  if (!isSyncingChapters) return;
  isSyncingChapters = false;
  syncStatus.textContent = "Stopping scan...";
  if (syncFloatStatus) syncFloatStatus.textContent = "Stopping...";
  btnStopSyncChapters.disabled = true;
  if (btnSyncFloatStop) btnSyncFloatStop.disabled = true;
  showToast("Stopping chapter scan...", "info");
}

function setupSyncChapters() {
  btnSyncChapters.addEventListener("click", () => {
    showSyncChaptersModal();
  });

  // Close / minimize handlers (do NOT kill scan, just hide modal)
  btnSyncChaptersClose.addEventListener("click", () => {
    hideSyncChaptersModal();
  });

  if (btnMinimizeSyncChapters) {
    btnMinimizeSyncChapters.addEventListener("click", () => {
      hideSyncChaptersModal();
    });
  }

  // Click on background overlay closes modal and allows surfing
  syncChaptersModal.addEventListener("click", (e) => {
    if (e.target === syncChaptersModal) {
      hideSyncChaptersModal();
    }
  });

  // Floating widget controls
  if (syncFloatContent) {
    syncFloatContent.addEventListener("click", () => {
      showSyncChaptersModal();
    });
  }

  if (btnSyncFloatOpen) {
    btnSyncFloatOpen.addEventListener("click", (e) => {
      e.stopPropagation();
      showSyncChaptersModal();
    });
  }

  if (btnSyncFloatStop) {
    btnSyncFloatStop.addEventListener("click", (e) => {
      e.stopPropagation();
      stopSyncChapters();
    });
  }

  btnStopSyncChapters.addEventListener("click", () => {
    stopSyncChapters();
  });

  btnStartSyncChapters.addEventListener("click", async () => {
    if (isSyncingChapters) return;

    const scope = document.querySelector('input[name="syncScope"]:checked')?.value || "all";
    const targetList = scope === "all" ? allManga : filteredManga;

    if (!targetList.length) {
      showToast("No manga to scan!", "error");
      return;
    }

    isSyncingChapters = true;
    btnStartSyncChapters.style.display = "none";
    btnStopSyncChapters.style.display = "inline-block";
    btnStopSyncChapters.disabled = false;
    if (btnSyncFloatStop) btnSyncFloatStop.disabled = false;
    if (btnMinimizeSyncChapters) btnMinimizeSyncChapters.style.display = "inline-block";
    if (syncBgNotice) syncBgNotice.style.display = "flex";

    syncStatus.textContent = `Starting chapter scan for ${targetList.length} manga...`;
    syncProgressBar.style.width = "0%";
    if (syncFloatBar) syncFloatBar.style.width = "0%";
    if (syncFloatStatus) syncFloatStatus.textContent = `0 / ${targetList.length} (0%)`;

    let updatedCount = 0;

    for (let i = 0; i < targetList.length; i++) {
      if (!isSyncingChapters) break;

      const item = targetList[i];
      if (item && item.id && item.id.length >= 30) {
        try {
          // Query aggregate for primary languages (en, vi, ja)
          const langs = await fetchMangaLanguageChapters(item.id, ["en", "vi", "ja"]);
          if (Object.keys(langs).length > 0) {
            item.latestChaptersByLanguage = langs;
            if (langs.en && (!item.totalChapters || item.totalChapters === "Unknown")) {
              item.totalChapters = langs.en;
            }
            updatedCount++;
          }
        } catch (e) {
          console.warn("Sync chapter item error:", e);
        }
      }

      if (i % 5 === 0 || i === targetList.length - 1) {
        const pct = Math.round(((i + 1) / targetList.length) * 100);
        syncProgressBar.style.width = `${pct}%`;
        syncStatus.textContent = `Progress: ${i + 1} / ${targetList.length} (${updatedCount} with chapters)...`;
        if (syncFloatBar) syncFloatBar.style.width = `${pct}%`;
        if (syncFloatStatus) syncFloatStatus.textContent = `${i + 1} / ${targetList.length} (${pct}%)`;
        await setAccountMangaList(currentAccountKey, allManga);
      }

      await new Promise(r => setTimeout(r, 180));
    }

    await setAccountMangaList(currentAccountKey, allManga);
    isSyncingChapters = false;
    hideSyncFloatingWidget();
    btnStartSyncChapters.style.display = "inline-block";
    btnStopSyncChapters.style.display = "none";
    btnStopSyncChapters.disabled = false;
    if (btnSyncFloatStop) btnSyncFloatStop.disabled = false;
    if (btnMinimizeSyncChapters) btnMinimizeSyncChapters.style.display = "none";
    if (syncBgNotice) syncBgNotice.style.display = "none";
    syncStatus.textContent = `Complete! Updated chapters for ${updatedCount} manga.`;

    showToast(`Synced language chapters for ${updatedCount} manga!`, "success");
    filterAndSort(true);
  });
}

document.addEventListener("DOMContentLoaded", init);
