if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}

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

let accounts = [];
let currentAccountKey = "default";
let allManga = [];
let filteredManga = [];
const currentFilter = {
  searchQuery: "",
  status: "all",
  progress: "all",
  lang: "all",
  sort: "updated_desc",
  viewMode: "grid",
  pageSize: 48,
  currentPage: 1
};
let isFetchingCovers = false;
let isSyncingChapters = false;
let pendingImportItems = [];
let hasWarnedMissingDates = false;

const accountSelect = document.getElementById("accountSelect");
const headerCountBadge = document.getElementById("headerCountBadge");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const btnRefresh = document.getElementById("btnRefresh");
const btnSyncChapters = document.getElementById("btnSyncChapters");
const btnFetchCovers = document.getElementById("btnFetchCovers");
const btnOpenExport = document.getElementById("btnOpenExport");
const btnOpenImport = document.getElementById("btnOpenImport");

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

const detailModal = document.getElementById("detailModal");
const btnDetailClose = document.getElementById("btnDetailClose");
const detailCoverWrap = document.getElementById("detailCoverWrap");
const detailStatusBadge = document.getElementById("detailStatusBadge");
const detailTitleEn = document.getElementById("detailTitleEn");
const detailTitleJp = document.getElementById("detailTitleJp");
const detailAltTitles = document.getElementById("detailAltTitles");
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

const exportModal = document.getElementById("exportModal");
const btnExportClose = document.getElementById("btnExportClose");
const exportFilteredCount = document.getElementById("exportFilteredCount");
const exportAllCount = document.getElementById("exportAllCount");
const btnExportTxt = document.getElementById("btnExportTxt");
const btnExportMd = document.getElementById("btnExportMd");
const btnExportCsv = document.getElementById("btnExportCsv");
const btnExportJson = document.getElementById("btnExportJson");

const importModal = document.getElementById("importModal");
const btnImportClose = document.getElementById("btnImportClose");
const importDropzone = document.getElementById("importDropzone");
const fileImportInput = document.getElementById("fileImportInput");
const importPreview = document.getElementById("importPreview");
const importPreviewCount = document.getElementById("importPreviewCount");
const importPreviewName = document.getElementById("importPreviewName");
const btnImportMerge = document.getElementById("btnImportMerge");
const btnImportReplace = document.getElementById("btnImportReplace");

const coverFetchModal = document.getElementById("coverFetchModal");
const coverFetchProgressBar = document.getElementById("coverFetchProgressBar");
const coverFetchStatus = document.getElementById("coverFetchStatus");
const btnStopCoverFetch = document.getElementById("btnStopCoverFetch");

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

const syncFloatingWidget = document.getElementById("syncFloatingWidget");
const syncFloatContent = document.getElementById("syncFloatContent");
const syncFloatStatus = document.getElementById("syncFloatStatus");
const syncFloatBar = document.getElementById("syncFloatBar");
const btnSyncFloatOpen = document.getElementById("btnSyncFloatOpen");
const btnSyncFloatStop = document.getElementById("btnSyncFloatStop");

const toastContainer = document.getElementById("toastContainer");
const btnScrollTop = document.getElementById("btnScrollTop");
const readProgressPopover = document.getElementById("readProgressPopover");

const STATUS_CONFIG = {
  reading: { label: "Reading", cls: "status-reading", kpiId: "kpiReading" },
  completed: { label: "Completed", cls: "status-completed", kpiId: "kpiCompleted" },
  on_hold: { label: "On-Hold", cls: "status-on_hold", kpiId: "kpiOnHold" },
  plan_to_read: { label: "Plan to Read", cls: "status-plan_to_read", kpiId: "kpiPlanToRead" },
  dropped: { label: "Dropped", cls: "status-dropped", kpiId: "kpiDropped" },
  re_reading: { label: "Re-reading", cls: "status-re_reading", kpiId: "kpiReReading" }
};

const EXTERNAL_SITES = [
  { match: l => l.includes("myanimelist.net"), label: "MyAnimeList", cls: "chip-mal", icon: "myanimelist.svg" },
  { match: l => l.includes("anilist.co"), label: "AniList", cls: "chip-al", icon: "anilist.svg" },
  { match: l => l.includes("mangaupdates.com"), label: "MangaUpdates", cls: "chip-mu", icon: "mangaupdates.svg" },
  { match: l => l.includes("anime-planet.com"), label: "Anime-Planet", cls: "chip-ap", icon: "animeplanet.svg" },
  { match: l => l.includes("kitsu.app") || l.includes("kitsu.io"), label: "Kitsu", cls: "chip-kt", icon: "kitsu.svg" }
];

function normalizeAccountKey(user) {
  if (!user) return "default";
  return String(user).trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
}

async function getAccountMangaList(accountKey) {
  const key = `mangaList_${accountKey}`;
  const res = await browser.storage.local.get([key, "mangaList"]);
  if (Array.isArray(res[key])) return res[key];

  if (Array.isArray(res.mangaList) && res.mangaList.length > 0) {
    const { savedUsername } = await browser.storage.local.get("savedUsername");
    if (!savedUsername || normalizeAccountKey(savedUsername) === accountKey) {
      return res.mangaList;
    }
  }
  return [];
}

let isSelfWritingStorage = false;

async function setAccountMangaList(accountKey, list) {
  isSelfWritingStorage = true;
  try {
    await browser.storage.local.set({
      [`mangaList_${accountKey}`]: list,
      mangaList: list
    });
  } finally {
    setTimeout(() => { isSelfWritingStorage = false; }, 120);
  }
}

async function fetchWithRetry(url, options = {}, maxRetries = 3) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.status === 429 && attempt < maxRetries) {
        const retryAfter = parseInt(res.headers?.get?.("Retry-After") || "", 10);
        const waitMs = !isNaN(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2500 * (attempt + 1);
        await new Promise(r => setTimeout(r, waitMs));
        continue;
      }
      return res;
    } catch (err) {
      if (attempt >= maxRetries) throw err;
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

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

function showLibrarySkeleton(count = 16) {
  if (emptyState) emptyState.style.display = "none";
  if (resultsCount) resultsCount.textContent = "Loading library...";

  if (currentFilter.viewMode === "grid") {
    mangaTableWrap.style.display = "none";
    mangaGrid.style.display = "grid";
    mangaGrid.innerHTML = Array.from({ length: count }, (_, i) => `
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
    `).join("");
  } else {
    mangaGrid.style.display = "none";
    mangaTableWrap.style.display = "block";
    mangaTableBody.innerHTML = Array.from({ length: 10 }, (_, i) => `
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
        <td class="td-updated">
          <div class="skeleton-shimmer skeleton-table-line" style="width: 72px; height: 12px;"></div>
          <div class="skeleton-shimmer skeleton-table-line" style="width: 58px; height: 10px;"></div>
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
    `).join("");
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
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  btnThemeToggle.title = isDark ? "Switch to Light theme" : "Switch to Dark theme";
  const iconEl = btnThemeToggle.querySelector(".ui-icon");
  if (iconEl) iconEl.src = `../icons/${isDark ? "sun" : "moon"}.svg`;
}

function renderAccountOptions(selectedUser = "") {
  accountSelect.innerHTML = "";

  const appendOpt = (value, text, isSelected) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = text;
    if (isSelected) opt.selected = true;
    accountSelect.appendChild(opt);
  };

  appendOpt("", "Default Account", false);
  let hasSelected = false;
  accounts.forEach(acc => {
    const match = acc.username === selectedUser;
    if (match) hasSelected = true;
    appendOpt(acc.username, acc.username, match);
  });

  if (!hasSelected && selectedUser) {
    appendOpt(selectedUser, selectedUser, true);
  }
}

async function loadCurrentAccountLibrary() {
  showLibrarySkeleton();
  allManga = await getAccountMangaList(currentAccountKey);
  headerCountBadge.textContent = `${allManga.length} titles`;

  updateKPIDashboard();
  filterAndSort();
}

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
    counts[counts[s] !== undefined ? s : "reading"]++;
  });

  document.getElementById("kpiAll").textContent = counts.all;
  for (const [status, cfg] of Object.entries(STATUS_CONFIG)) {
    document.getElementById(cfg.kpiId).textContent = counts[status];
  }
}

function parseDateMs(val) {
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? 0 : ms;
}

function getMangaUpdatedAt(item) {
  return item.latestChapterUpdatedAt || item.updatedAt || "";
}

function getMangaCreatedAt(item) {
  return item.createdAt || item.addedAt || "";
}

function compareDates(valA, valB, desc = true) {
  const a = parseDateMs(valA);
  const b = parseDateMs(valB);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return desc ? b - a : a - b;
}

function formatShortDate(val) {
  const ms = parseDateMs(val);
  if (!ms) return "";
  return new Date(ms).toISOString().slice(0, 10);
}

function warnIfMissingDates() {
  if (hasWarnedMissingDates || !allManga.length) return;
  const hasAnyDate = allManga.some(m => parseDateMs(m.updatedAt || m.createdAt || m.latestChapterUpdatedAt || m.addedAt) > 0);
  if (!hasAnyDate) {
    hasWarnedMissingDates = true;
    showToast("No date metadata cached yet. Click 'Sync Chapters' or re-scrape on MangaDex to fetch created & chapter update dates.", "info");
  }
}

function filterAndSort(keepPage = false) {
  const query = currentFilter.searchQuery.trim().toLowerCase();
  const { status, progress, lang } = currentFilter;

  filteredManga = allManga.filter(item => {
    if (status !== "all" && (item.status || "reading") !== status) return false;

    if (lang !== "all") {
      const langData = item.latestChaptersByLanguage || {};
      const availLangs = item.availableLanguages || [];
      if (!langData[lang] && !availLangs.includes(lang)) return false;
    }

    if (progress !== "all") {
      const lastRead = String(item.lastReadChapter || "Unread").toLowerCase();
      const total = String(item.totalChapters || "Unknown").toLowerCase();

      if (progress === "unread" && lastRead !== "unread") return false;
      if (progress === "reading" && (lastRead === "unread" || (total !== "unknown" && lastRead === total))) return false;
      if (progress === "completed" && (total === "unknown" || lastRead !== total)) return false;
    }

    if (query) {
      const normQuery = query.replace(/[-_:\s]+/g, " ");
      const titles = [
        item.titleEn,
        item.titleJp,
        ...(Array.isArray(item.altTitles) ? item.altTitles : []),
        item.id,
        item.url
      ];
      const matched = titles.some(val => {
        const low = String(val || "").toLowerCase();
        return low.includes(query) || low.replace(/[-_:\s]+/g, " ").includes(normQuery);
      });
      if (!matched) return false;
    }

    return true;
  });

  applySorting();
  updateResultsHeader();

  if (!keepPage) currentFilter.currentPage = 1;
  renderCurrentView();
}

function parseChapterNumber(val) {
  if (!val || val === "Unknown" || val === "Unread") return -1;
  const match = String(val).match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : -1;
}

function applySorting() {
  const sort = currentFilter.sort;
  const cmpTitle = (a, b) =>
    (a.titleEn || a.titleJp || "").localeCompare(b.titleEn || b.titleJp || "", undefined, { numeric: true, sensitivity: "base" });

  if (sort === "title_asc") {
    filteredManga.sort(cmpTitle);
  } else if (sort === "title_desc") {
    filteredManga.sort((a, b) => cmpTitle(b, a));
  } else if (sort === "title_jp_asc") {
    filteredManga.sort((a, b) =>
      (a.titleJp || a.titleEn || "").localeCompare(b.titleJp || b.titleEn || "", undefined, { numeric: true, sensitivity: "base" })
    );
  } else if (sort === "updated_desc") {
    filteredManga.sort((a, b) => compareDates(getMangaUpdatedAt(a), getMangaUpdatedAt(b), true));
  } else if (sort === "updated_asc") {
    filteredManga.sort((a, b) => compareDates(getMangaUpdatedAt(a), getMangaUpdatedAt(b), false));
  } else if (sort === "created_desc") {
    filteredManga.sort((a, b) => compareDates(getMangaCreatedAt(a), getMangaCreatedAt(b), true));
  } else if (sort === "created_asc") {
    filteredManga.sort((a, b) => compareDates(getMangaCreatedAt(a), getMangaCreatedAt(b), false));
  } else if (sort === "added_desc") {
    filteredManga.sort((a, b) => compareDates(a.addedAt || a.createdAt, b.addedAt || b.createdAt, true));
  } else if (sort === "chapters_desc") {
    filteredManga.sort((a, b) => parseChapterNumber(b.totalChapters) - parseChapterNumber(a.totalChapters));
  } else if (sort === "chapters_asc") {
    filteredManga.sort((a, b) => parseChapterNumber(a.totalChapters) - parseChapterNumber(b.totalChapters));
  } else if (sort === "read_desc") {
    filteredManga.sort((a, b) => parseChapterNumber(b.lastReadChapter) - parseChapterNumber(a.lastReadChapter));
  } else if (sort === "status") {
    const order = ["reading", "completed", "on_hold", "plan_to_read", "dropped", "re_reading"];
    const rank = item => {
      const idx = order.indexOf(item.status || "reading");
      return idx >= 0 ? idx : 99;
    };
    filteredManga.sort((a, b) => rank(a) - rank(b));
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

  const appendTag = (html, delKey) => {
    const tag = document.createElement("span");
    tag.className = "filter-tag";
    tag.innerHTML = `${html} <span class="filter-tag-del" data-del="${delKey}">✕</span>`;
    activeFilterTags.appendChild(tag);
  };

  if (currentFilter.status !== "all") {
    const cfg = STATUS_CONFIG[currentFilter.status];
    appendTag(`Status: ${cfg ? cfg.label : currentFilter.status}`, "status");
  }

  if (currentFilter.lang !== "all") {
    const info = LANG_MAP[currentFilter.lang];
    appendTag(`Language: ${info ? `${info.flag} ${info.name}` : currentFilter.lang}`, "lang");
  }

  if (currentFilter.progress !== "all") {
    const label = progressFilter.options[progressFilter.selectedIndex]?.text || currentFilter.progress;
    appendTag(`Progress: ${label}`, "progress");
  }

  if (currentFilter.searchQuery.trim()) {
    appendTag(`Query: "${escapeHtml(currentFilter.searchQuery)}"`, "query");
  }

  activeFilterTags.querySelectorAll(".filter-tag-del").forEach(el => {
    el.addEventListener("click", () => {
      const del = el.getAttribute("data-del");
      if (del === "status") {
        setStatusFilter("all");
      } else if (del === "lang") {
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
      const missingAltCount = currentFilter.searchQuery.trim()
        ? allManga.filter(m => !Array.isArray(m.altTitles) || m.altTitles.length === 0).length
        : 0;
      emptyDesc.textContent = missingAltCount > 0
        ? `No match found. Note: ${missingAltCount} cached manga have not synced alternative titles (Romaji/ES/VI...) yet — click 'Sync Chapters' or re-scrape to fetch all titles.`
        : "Try adjusting your search keywords, clear filter tags, or choose 'All Manga'.";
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
    updateTableSortHeaders();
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
  return escaped.replace(new RegExp(`(${q})`, "gi"), '<mark class="search-match">$1</mark>');
}

function formatChapterLabel(val) {
  if (!val || val === "Unknown" || val === "Unread") return val || "";
  return /^\d+(\.\d+)?$/.test(String(val).trim()) ? `Ch. ${val}` : String(val);
}

function formatReadBadgeText(val) {
  if (!val || val === "Unread") return "Unread";
  return /^Read\b/i.test(String(val)) ? String(val) : `Read: ${formatChapterLabel(val)}`;
}

function calculateProgress(lastRead, total) {
  if (lastRead && lastRead !== "Unread" && total && total !== "Unknown") {
    if (String(lastRead).trim().toLowerCase() === String(total).trim().toLowerCase()) return 100;
  }
  const readNum = parseChapterNumber(lastRead);
  const totalNum = parseChapterNumber(total);
  if (readNum <= 0 || totalNum <= 0) return 0;
  return Math.min(100, Math.round((readNum / totalNum) * 100));
}

function buildCoverPlaceholderHtml(title, hidden = false) {
  const styleAttr = hidden ? ' style="display: none;"' : "";
  return `
    <div class="card-cover-placeholder"${styleAttr}>
      <div class="placeholder-monogram">${getMonogram(title)}</div>
      <div class="placeholder-title">${escapeHtml(title)}</div>
    </div>
  `;
}

function buildLanguageChaptersHtml(item, selectedLang = "all") {
  const langData = item.latestChaptersByLanguage || {};
  const availLangs = item.availableLanguages || [];
  const pills = [];

  if (Object.keys(langData).length > 0) {
    if (selectedLang !== "all" && langData[selectedLang]) {
      const info = LANG_MAP[selectedLang] || { flag: "", name: selectedLang.toUpperCase() };
      pills.push(`<span class="lang-chap-pill lang-chap-${selectedLang}">${info.flag} ${selectedLang.toUpperCase()}: ${escapeHtml(formatChapterLabel(langData[selectedLang]))}</span>`);
    } else {
      if (langData.en) pills.push(`<span class="lang-chap-pill lang-chap-en" title="English: ${escapeHtml(formatChapterLabel(langData.en))}">🇬🇧 EN: ${escapeHtml(formatChapterLabel(langData.en))}</span>`);
      if (langData.vi) pills.push(`<span class="lang-chap-pill lang-chap-vi" title="Vietnamese: ${escapeHtml(formatChapterLabel(langData.vi))}">🇻🇳 VI: ${escapeHtml(formatChapterLabel(langData.vi))}</span>`);
      if (langData.ja) pills.push(`<span class="lang-chap-pill lang-chap-ja" title="Raw / Japanese: ${escapeHtml(formatChapterLabel(langData.ja))}">🇯🇵 RAW: ${escapeHtml(formatChapterLabel(langData.ja))}</span>`);
    }
  }

  if (pills.length === 0 && availLangs.length > 0) {
    pills.push(`<span class="lang-chap-pill lang-chap-gen"><img class="ui-icon ui-icon-11" src="../icons/zap.svg" alt=""> Available: ${escapeHtml(formatChapterLabel(item.totalChapters || "?"))}</span>`);
    availLangs.slice(0, 3).forEach(code => {
      const flag = LANG_MAP[code]?.flag || "";
      pills.push(`<span class="lang-chap-pill lang-chap-${code}">${flag} ${code.toUpperCase()}</span>`);
    });
    if (availLangs.length > 3) {
      pills.push(`<span class="lang-chap-pill lang-chap-unread">+${availLangs.length - 3}</span>`);
    }
  }

  if (pills.length === 0) {
    const chapText = (item.totalChapters && item.totalChapters !== "Unknown") ? formatChapterLabel(item.totalChapters) : "Unknown";
    pills.push(`<span class="lang-chap-pill lang-chap-gen" title="Latest available chapter"><img class="ui-icon ui-icon-11" src="../icons/zap.svg" alt=""> Latest: ${escapeHtml(chapText)}</span>`);
  }

  return `<div class="card-lang-row">${pills.join("")}</div>`;
}

function renderGridCards(items) {
  mangaGrid.innerHTML = "";
  const query = currentFilter.searchQuery;

  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "manga-card";

    const statusCfg = STATUS_CONFIG[item.status || "reading"] || STATUS_CONFIG.reading;
    const progressPct = calculateProgress(item.lastReadChapter, item.totalChapters);
    const titleEn = item.titleEn || item.titleJp || "Untitled Manga";
    const titleJp = item.titleJp || "";

    const coverHtml = item.coverUrl
      ? `<img class="card-cover-img" src="${escapeHtml(item.coverUrl)}" alt="${escapeHtml(titleEn)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">${buildCoverPlaceholderHtml(titleEn, true)}`
      : buildCoverPlaceholderHtml(titleEn);

    const hasRead = item.lastReadChapter && item.lastReadChapter !== "Unread";
    const readBadgeHtml = hasRead
      ? `<span class="card-read-badge badge-has-read" data-manga-id="${escapeHtml(item.id)}"><img class="ui-icon ui-icon-11" src="../icons/book-open.svg" alt=""> ${escapeHtml(formatReadBadgeText(item.lastReadChapter))}</span>`
      : `<span class="card-read-badge badge-unread" title="No chapters read yet"><img class="ui-icon ui-icon-11" src="../icons/book-open.svg" alt=""> Unread</span>`;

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
        ${buildLanguageChaptersHtml(item, currentFilter.lang)}
        <div class="card-links-row">
          ${buildLinkChipsHtml(item)}
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (!e.target.closest("a")) openDetailModal(item);
    });

    mangaGrid.appendChild(card);
  });
}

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

    const hasRead = item.lastReadChapter && item.lastReadChapter !== "Unread";
    const readNumber = hasRead ? escapeHtml(formatChapterLabel(item.lastReadChapter)) : "Unread";
    const totalChapters = (item.totalChapters && item.totalChapters !== "Unknown") ? escapeHtml(formatChapterLabel(item.totalChapters)) : "Unknown";

    const langs = item.latestChaptersByLanguage;
    let availText;
    if (langs && Object.keys(langs).length > 0) {
      const parts = [];
      if (langs.en) parts.push(`EN ${langs.en}`);
      if (langs.vi) parts.push(`VI ${langs.vi}`);
      if (langs.ja) parts.push(`JA ${langs.ja}`);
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
            <span class="prog-read ${hasRead ? "has-read" : "is-unread"}"${hasRead ? ` data-manga-id="${escapeHtml(item.id)}"` : ""}>${readNumber}</span>
            <span class="prog-pct">${progressPct}%</span>
          </div>
          <div class="table-progress-bar">
            <div class="table-progress-fill" style="width: ${progressPct}%;"></div>
          </div>
          ${availText}
        </div>
      </td>
      <td class="td-updated">
        ${(() => {
          const updatedStr = formatShortDate(getMangaUpdatedAt(item));
          const createdStr = formatShortDate(getMangaCreatedAt(item));
          return `
            <div class="table-date-main" title="${updatedStr ? `Updated: ${updatedStr}` : "No update date"}">${updatedStr || "—"}</div>
            ${createdStr ? `<div class="table-date-sub" title="Created: ${createdStr}">Created ${createdStr}</div>` : ""}
          `;
        })()}
      </td>
      <td class="td-links">
        <div class="table-links-wrap">${buildLinkChipsHtml(item)}</div>
      </td>
      <td class="td-actions">
        <button class="btn-table-action btn-view-detail" type="button" title="View details">
          <span>Details</span>
          <img class="ui-icon ui-icon-12" src="../icons/chevron-right.svg" alt="">
        </button>
      </td>
    `;

    tr.querySelector(".btn-view-detail").addEventListener("click", (e) => {
      e.stopPropagation();
      openDetailModal(item);
    });
    tr.addEventListener("click", (e) => {
      if (!e.target.closest("a") && !e.target.closest("button")) openDetailModal(item);
    });

    mangaTableBody.appendChild(tr);
  });
}

function getMonogram(title) {
  if (!title) return "M";
  const words = title.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

function buildLinkChipsHtml(item) {
  const chips = [];
  const chipHtml = (href, cls, title, icon, alt = title) =>
    `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="chip-link chip-icon-btn ${cls}" title="${title}"><img src="../icons/${icon}" width="13" height="13" alt="${alt}"></a>`;

  if (item.url) {
    chips.push(chipHtml(item.url, "chip-md", "Open on MangaDex", "mangadex.svg", "MangaDex"));
  }

  for (const link of (item.externalLinks || [])) {
    const site = EXTERNAL_SITES.find(s => s.match(link));
    if (site) chips.push(chipHtml(link, site.cls, site.label, site.icon));
  }

  const queryTitle = item.titleEn || item.titleJp || "";
  if (queryTitle) {
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(queryTitle + " manga")}`;
    chips.push(chipHtml(googleUrl, "chip-gg", "Search on Google", "google.svg", "Google"));
  }

  return chips.join("");
}

function renderPagination(total, start, end, totalPages) {
  if (currentFilter.pageSize === "all" || totalPages <= 1) {
    paginationBar.style.display = "none";
    return;
  }

  paginationBar.style.display = "flex";
  paginationInfo.textContent = `Showing ${start}-${end} of ${total} manga (Page ${currentFilter.currentPage} of ${totalPages})`;
  paginationControls.innerHTML = "";

  const goToPage = (page) => {
    currentFilter.currentPage = page;
    renderCurrentView();
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  const btnPrev = document.createElement("button");
  btnPrev.className = "page-btn";
  btnPrev.textContent = "‹ Prev";
  btnPrev.disabled = currentFilter.currentPage <= 1;
  btnPrev.addEventListener("click", () => {
    if (currentFilter.currentPage > 1) goToPage(currentFilter.currentPage - 1);
  });
  paginationControls.appendChild(btnPrev);

  const cur = currentFilter.currentPage;
  const pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (cur > 3) pages.push("...");
    for (let i = Math.max(2, cur - 1); i <= Math.min(totalPages - 1, cur + 1); i++) pages.push(i);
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
      btn.addEventListener("click", () => goToPage(p));
      paginationControls.appendChild(btn);
    }
  });

  const btnNext = document.createElement("button");
  btnNext.className = "page-btn";
  btnNext.textContent = "Next ›";
  btnNext.disabled = currentFilter.currentPage >= totalPages;
  btnNext.addEventListener("click", () => {
    if (currentFilter.currentPage < totalPages) goToPage(currentFilter.currentPage + 1);
  });
  paginationControls.appendChild(btnNext);
}

function openDetailModal(item) {
  const statusCfg = STATUS_CONFIG[item.status || "reading"] || STATUS_CONFIG.reading;
  const progressPct = calculateProgress(item.lastReadChapter, item.totalChapters);
  const titleEn = item.titleEn || item.titleJp || "Untitled Manga";

  detailTitleEn.textContent = titleEn;
  detailTitleJp.textContent = item.titleJp || "No native title available";

  if (detailAltTitles) {
    const extraTitles = (Array.isArray(item.altTitles) ? item.altTitles : [])
      .filter(t => t && t !== titleEn && t !== item.titleJp);
    if (extraTitles.length > 0) {
      detailAltTitles.innerHTML = extraTitles
        .map(t => `<span class="detail-alt-chip">${escapeHtml(t)}</span>`)
        .join("");
      detailAltTitles.style.display = "flex";
    } else {
      detailAltTitles.innerHTML = "";
      detailAltTitles.style.display = "none";
    }
  }

  detailStatusBadge.className = `detail-status-badge ${statusCfg.cls}`;
  detailStatusBadge.textContent = statusCfg.label;

  const lastReadVal = (item.lastReadChapter && item.lastReadChapter !== "Unread") ? item.lastReadChapter : "";
  detailInputReadChap.value = lastReadVal;
  const availLabel = (item.totalChapters && item.totalChapters !== "Unknown") ? formatChapterLabel(item.totalChapters) : "Unknown";
  detailProgressRatio.textContent = lastReadVal
    ? `Read: ${formatChapterLabel(lastReadVal)} / Available: ${availLabel} (${progressPct}%)`
    : `Unread / Available: ${availLabel}`;
  detailProgressBar.style.width = `${progressPct}%`;

  btnSaveReadChap.onclick = async () => {
    const val = detailInputReadChap.value.trim();
    item.lastReadChapter = val || "Unread";
    item.manualRead = Boolean(val);
    await setAccountMangaList(currentAccountKey, allManga);
    showToast(`Reading progress saved: ${formatChapterLabel(item.lastReadChapter)}`, "success");

    const newPct = calculateProgress(item.lastReadChapter, item.totalChapters);
    detailProgressBar.style.width = `${newPct}%`;
    const curAvail = (item.totalChapters && item.totalChapters !== "Unknown") ? formatChapterLabel(item.totalChapters) : "Unknown";
    detailProgressRatio.textContent = `Read: ${formatChapterLabel(item.lastReadChapter)} / Available: ${curAvail} (${newPct}%)`;
    filterAndSort(true);
  };

  detailMangaId.textContent = item.id || "N/A";
  detailLinkMangaDex.href = item.url || `https://mangadex.org/title/${item.id}`;

  detailCoverWrap.innerHTML = "";
  if (item.coverUrl) {
    const img = document.createElement("img");
    img.src = item.coverUrl;
    img.alt = titleEn;
    img.onerror = () => {
      detailCoverWrap.innerHTML = buildCoverPlaceholderHtml(titleEn);
    };
    detailCoverWrap.appendChild(img);
  } else {
    detailCoverWrap.innerHTML = buildCoverPlaceholderHtml(titleEn);
  }

  renderDetailLanguageList(item);

  btnFetchDetailChapters.onclick = async () => {
    btnFetchDetailChapters.disabled = true;
    btnFetchDetailChapters.textContent = "Scanning...";
    try {
      const [langs, mangaRes] = await Promise.all([
        fetchMangaLanguageChapters(item.id, ["en", "vi", "ja"]),
        fetch(`https://api.mangadex.org/manga/${item.id}`).catch(() => null)
      ]);

      let metadataUpdated = false;
      if (mangaRes?.ok) {
        const mangaJson = await mangaRes.json();
        const attr = mangaJson.data?.attributes;
        if (attr) {
          const allTitles = extractAllTitles(attr);
          if (allTitles.length) item.altTitles = allTitles;
          if (attr.createdAt) item.createdAt = attr.createdAt;
          if (attr.updatedAt) item.updatedAt = attr.updatedAt;
          if (attr.lastChapter) item.totalChapters = attr.lastChapter;
          if (!item.availableLanguages && Array.isArray(attr.availableTranslatedLanguages)) {
            item.availableLanguages = attr.availableTranslatedLanguages;
          }
          if (attr.latestUploadedChapter) {
            const chRes = await fetch(`https://api.mangadex.org/chapter/${attr.latestUploadedChapter}`).catch(() => null);
            if (chRes?.ok) {
              const chJson = await chRes.json();
              const chAttr = chJson.data?.attributes;
              const ts = chAttr?.readableAt || chAttr?.publishAt || chAttr?.createdAt;
              if (ts) item.latestChapterUpdatedAt = ts;
              if (!item.totalChapters || item.totalChapters === "Unknown") {
                item.totalChapters = chAttr?.chapter || chAttr?.title || "Oneshot";
              }
            }
          }
          metadataUpdated = true;
        }
      }

      if (Object.keys(langs).length > 0 || metadataUpdated) {
        if (Object.keys(langs).length > 0) {
          item.latestChaptersByLanguage = langs;
          const fallbackTotal = langs.en || Object.values(langs)[0];
          if (fallbackTotal && (!item.totalChapters || item.totalChapters === "Unknown")) {
            item.totalChapters = fallbackTotal;
          }
        }
        await setAccountMangaList(currentAccountKey, allManga);
        showToast("Chapters & metadata updated!", "success");
        renderDetailLanguageList(item);
        filterAndSort(true);
      } else {
        showToast("No language chapters found for this title.", "info");
      }
    } catch {
      showToast("Error connecting to MangaDex API.", "error");
    } finally {
      btnFetchDetailChapters.disabled = false;
      btnFetchDetailChapters.innerHTML = `
        <img class="ui-icon ui-icon-14" src="../icons/rotate-cw.svg" alt="">
        <span>Scan from MangaDex</span>
      `;
    }
  };

  detailLinksGrid.innerHTML = "";
  if (item.url) {
    addDetailLinkButton("MangaDex Page", item.url, "chip-md", "mangadex.svg");
  }

  for (const l of (item.externalLinks || [])) {
    const site = EXTERNAL_SITES.find(s => s.match(l));
    if (site) {
      addDetailLinkButton(site.label, l, site.cls, site.icon);
    } else {
      addDetailLinkButton("Database Link", l, "chip-db", "database.svg");
    }
  }

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(titleEn + " manga")}`;
  addDetailLinkButton("Search Google", googleSearchUrl, "chip-gg", "google.svg");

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

    const chapDisplay = latestChap
      ? formatChapterLabel(latestChap)
      : (availLangs.includes(code) ? "Translated (click scan to fetch)" : "No translation available");
    const chapClass = latestChap ? "detail-lang-chap has-chap" : "detail-lang-chap no-chap";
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
      if (!res.ok) continue;
      const json = await res.json();
      let maxChap = -1;
      let fallbackChap = "";
      for (const vol of Object.values(json.volumes || {})) {
        for (const chapKey of Object.keys(vol.chapters || {})) {
          const num = parseFloat(chapKey);
          if (!isNaN(num) && num > maxChap) {
            maxChap = num;
          } else if (isNaN(num) && !fallbackChap) {
            fallbackChap = chapKey === "none" ? "Oneshot" : chapKey;
          }
        }
      }
      if (maxChap >= 0) result[lang] = String(maxChap);
      else if (fallbackChap) result[lang] = fallbackChap;
    } catch (e) {
      console.warn(`Aggregate error for ${lang}:`, e);
    }
  }
  return result;
}

function addDetailLinkButton(label, url, cls, iconFile = "database.svg") {
  const a = document.createElement("a");
  a.className = `chip-link ${cls}`;
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.innerHTML = `<img src="../icons/${iconFile}" width="14" height="14" alt="${escapeHtml(label)}" class="detail-link-icon"><span>${escapeHtml(label)}</span> <span class="chip-arrow">↗</span>`;
  detailLinksGrid.appendChild(a);
}

function closeDetailModal() {
  detailModal.style.display = "none";
}

function bindModalClose(modal, closeFn) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeFn();
  });
}

function showReadProgressPopover(badgeEl, item) {
  if (!readProgressPopover || !item) return;
  const byLang = item.readChaptersByLanguage || {};
  const priority = { en: 0, vi: 1, ja: 2 };
  const langEntries = Object.entries(byLang).sort((a, b) => {
    const pa = priority[a[0]] ?? 99;
    const pb = priority[b[0]] ?? 99;
    return pa !== pb ? pa - pb : a[0].localeCompare(b[0]);
  });

  const rowsHtml = langEntries.length > 0
    ? langEntries.map(([code, chap]) => {
        const info = LANG_MAP[code] || { name: code.toUpperCase(), flag: "🌐" };
        return `
          <div class="rpp-row">
            <span class="rpp-lang">${info.flag} ${escapeHtml(info.name)}</span>
            <span class="rpp-chap">${escapeHtml(formatChapterLabel(chap))}</span>
          </div>
        `;
      }).join("")
    : `
      <div class="rpp-row">
        <span class="rpp-lang">Last Read</span>
        <span class="rpp-chap">${escapeHtml(formatChapterLabel(item.lastReadChapter))}</span>
      </div>
      <div class="rpp-hint">Run Sync Chapters to see per-language breakdown</div>
    `;

  const countLabel = item.readCount > 0 ? `<span class="rpp-count">${item.readCount} ch. read</span>` : "";
  readProgressPopover.innerHTML = `
    <div class="rpp-header">
      <span class="rpp-title"><img class="ui-icon ui-icon-12" src="../icons/book-open.svg" alt=""> Read Progress</span>
      ${countLabel}
    </div>
    <div class="rpp-rows">${rowsHtml}</div>
  `;

  readProgressPopover.style.visibility = "hidden";
  readProgressPopover.style.display = "block";

  const rect = badgeEl.getBoundingClientRect();
  const popRect = readProgressPopover.getBoundingClientRect();
  const margin = 8;
  let left = rect.right - popRect.width;
  if (left < margin) left = Math.max(margin, rect.left);
  if (left + popRect.width > window.innerWidth - margin) {
    left = window.innerWidth - popRect.width - margin;
  }

  let top = rect.bottom + 6;
  if (top + popRect.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - popRect.height - 6);
  }

  readProgressPopover.style.left = `${Math.round(left)}px`;
  readProgressPopover.style.top = `${Math.round(top)}px`;
  readProgressPopover.style.visibility = "visible";
}

function hideReadProgressPopover() {
  if (readProgressPopover) readProgressPopover.style.display = "none";
}

function setupReadProgressPopover() {
  let activeBadge = null;
  const itemById = () => new Map(allManga.map(m => [m.id, m]));

  const onHover = (e) => {
    const badge = e.target.closest?.(".card-read-badge.badge-has-read, .prog-read.has-read");
    if (!badge) return;
    if (activeBadge === badge) return;
    const id = badge.getAttribute("data-manga-id");
    const item = id ? (itemById().get(id) || allManga.find(m => m.id === id)) : null;
    if (!item) return;
    activeBadge = badge;
    showReadProgressPopover(badge, item);
  };

  const onOut = (e) => {
    if (!activeBadge) return;
    const related = e.relatedTarget;
    if (related && activeBadge.contains(related)) return;
    if (e.target.closest?.(".card-read-badge.badge-has-read, .prog-read.has-read") === activeBadge) {
      activeBadge = null;
      hideReadProgressPopover();
    }
  };

  [mangaGrid, mangaTableBody].forEach(container => {
    if (!container) return;
    container.addEventListener("mouseover", onHover);
    container.addEventListener("mouseout", onOut);
    container.addEventListener("mousedown", () => {
      activeBadge = null;
      hideReadProgressPopover();
    });
  });

  window.addEventListener("scroll", () => {
    if (activeBadge) {
      activeBadge = null;
      hideReadProgressPopover();
    }
  }, { passive: true });
}

function setupEventListeners() {
  accountSelect.addEventListener("change", async () => {
    currentAccountKey = normalizeAccountKey(accountSelect.value);
    await loadCurrentAccountLibrary();
    showToast(`Switched account: ${accountSelect.value || "Default"}`, "info");
  });

  btnThemeToggle.addEventListener("click", async () => {
    const newTheme = document.body.classList.toggle("dark") ? "dark" : "light";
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
    card.addEventListener("click", () => setStatusFilter(card.getAttribute("data-status")));
  });

  statusPills.querySelectorAll(".pill-btn").forEach(btn => {
    btn.addEventListener("click", () => setStatusFilter(btn.getAttribute("data-status")));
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
    if (/^(updated|created|added)_/.test(currentFilter.sort)) warnIfMissingDates();
    filterAndSort(true);
  });

  document.querySelectorAll(".th-sortable").forEach(th => {
    th.addEventListener("click", () => {
      const key = th.getAttribute("data-sort");
      const cfg = TABLE_SORT_MAP[key];
      if (!cfg) return;
      if (key === "status") {
        currentFilter.sort = "status";
      } else if (currentFilter.sort === cfg.desc) {
        currentFilter.sort = cfg.asc;
      } else if (currentFilter.sort === cfg.asc) {
        currentFilter.sort = cfg.desc;
      } else {
        currentFilter.sort = cfg[cfg.defaultDir];
      }
      sortSelect.value = currentFilter.sort;
      if (key === "updated") warnIfMissingDates();
      filterAndSort(true);
    });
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

  btnResetFilters.addEventListener("click", resetAllFilters);

  btnDetailClose.addEventListener("click", closeDetailModal);
  bindModalClose(detailModal, closeDetailModal);

  btnExportClose.addEventListener("click", () => { exportModal.style.display = "none"; });
  bindModalClose(exportModal, () => { exportModal.style.display = "none"; });

  btnImportClose.addEventListener("click", () => { importModal.style.display = "none"; });
  bindModalClose(importModal, () => { importModal.style.display = "none"; });

  bindModalClose(coverFetchModal, () => { coverFetchModal.style.display = "none"; });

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
    btnScrollTop.classList.toggle("show", window.scrollY > 300);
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
      (currentFilter.viewMode === "grid" ? btnViewList : btnViewGrid).click();
    } else if (e.key.toLowerCase() === "t") {
      btnThemeToggle.click();
    }
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    const key = `mangaList_${currentAccountKey}`;
    if ((changes[key] || changes.mangaList) && !isSelfWritingStorage && !isSyncingChapters && !isFetchingCovers) {
      loadCurrentAccountLibrary();
    }
    if (changes.theme) applyTheme(changes.theme.newValue);
  });

  setupReadProgressPopover();
}

const TABLE_SORT_MAP = {
  title: { asc: "title_asc", desc: "title_desc", defaultDir: "asc" },
  status: { asc: "status", desc: "status", defaultDir: "asc" },
  chapters: { asc: "chapters_asc", desc: "chapters_desc", defaultDir: "desc" },
  updated: { asc: "updated_asc", desc: "updated_desc", defaultDir: "desc" }
};

function updateTableSortHeaders() {
  document.querySelectorAll(".th-sortable").forEach(th => {
    const cfg = TABLE_SORT_MAP[th.getAttribute("data-sort")];
    const indicator = th.querySelector(".sort-indicator");
    if (!cfg || !indicator) return;
    const isAsc = currentFilter.sort === cfg.asc;
    const isDesc = currentFilter.sort === cfg.desc;
    th.classList.toggle("sort-active", isAsc || isDesc);
    indicator.textContent = isAsc ? "▲" : (isDesc ? "▼" : "");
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
  currentFilter.sort = "updated_desc";
  sortSelect.value = "updated_desc";
  progressFilter.value = "all";
  langFilter.value = "all";

  setStatusFilter("all");
}

function setupExportHandlers() {
  const getExportList = () => {
    const scope = document.querySelector('input[name="exportScope"]:checked')?.value || "filtered";
    return scope === "all" ? allManga : filteredManga;
  };

  const exportWith = (ext, mimeType, label, buildContent) => {
    const list = getExportList();
    if (!list.length) return showToast("No manga to export!", "error");
    downloadBlob(new Blob([buildContent(list)], { type: mimeType }), `manga_library_${currentAccountKey}.${ext}`);
    showToast(`Exported ${list.length} manga to ${label}`, "success");
    exportModal.style.display = "none";
  };

  btnExportTxt.addEventListener("click", () =>
    exportWith("txt", "text/plain;charset=utf-8;", "TXT", buildGroupedText)
  );

  btnExportMd.addEventListener("click", () =>
    exportWith("md", "text/markdown;charset=utf-8;", "Markdown", buildGroupedMarkdown)
  );

  btnExportCsv.addEventListener("click", () =>
    exportWith("csv", "text/csv;charset=utf-8;", "CSV", (list) => {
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
      return "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
    })
  );

  btnExportJson.addEventListener("click", () =>
    exportWith("json", "application/json", "JSON", list => JSON.stringify(list, null, 2))
  );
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

const PREFERRED_STATUS_ORDER = ["Reading", "On-Hold", "Plan to Read", "Completed", "Dropped", "Re-reading"];

function groupMangaByStatus(mangaList) {
  const groups = {};
  for (const item of mangaList) {
    const groupName = STATUS_CONFIG[item.status || "reading"]?.label || "Reading";
    (groups[groupName] ||= []).push(item);
  }
  return groups;
}

function buildGroupedText(mangaList) {
  const groups = groupMangaByStatus(mangaList);
  const lines = [];

  for (const groupName of PREFERRED_STATUS_ORDER) {
    const items = groups[groupName];
    if (!items?.length) continue;
    lines.push(`### ${groupName}`);
    for (const item of items) {
      lines.push(`# ${item.titleEn || item.titleJp || "Untitled"}`);
      const links = item.externalLinks?.length ? item.externalLinks : [item.url];
      links.forEach(l => lines.push(l));
    }
  }

  return lines.join("\n");
}

function buildGroupedMarkdown(mangaList) {
  const groups = groupMangaByStatus(mangaList);
  const lines = [`# 📚 Manga Library Export (${mangaList.length} titles)`, ""];

  for (const groupName of PREFERRED_STATUS_ORDER) {
    const items = groups[groupName];
    if (!items?.length) continue;
    lines.push(`## ${groupName} (${items.length})`, "");
    for (const item of items) {
      const title = item.titleEn || item.titleJp || "Untitled";
      const chapInfo = `[${item.lastReadChapter || "Unread"}/${item.totalChapters || "Unknown"} ch.]`;
      lines.push(`- **[${title}](${item.url})** ${chapInfo}`);
      if (item.externalLinks?.length) {
        lines.push(`  - Links: ${item.externalLinks.join(" | ")}`);
      }
    }
    lines.push("");
  }

  return lines.join("\n");
}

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
    if (e.dataTransfer.files?.length) handleImportFile(e.dataTransfer.files[0]);
  });

  fileImportInput.addEventListener("change", (e) => {
    if (e.target.files?.length) handleImportFile(e.target.files[0]);
  });

  btnImportMerge.addEventListener("click", async () => {
    if (!pendingImportItems.length) return;
    const existingMap = new Map(allManga.map(m => [m.id, m]));
    let added = 0;
    let updated = 0;

    for (const item of pendingImportItems) {
      if (existingMap.has(item.id)) {
        Object.assign(existingMap.get(item.id), item);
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
      const items = parseImportText(e.target.result, file.name);
      if (!items?.length) {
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
      currentTitle = line.replace(/^[#\s\-*\[]+/, "").replace(/\]\(.*$/, "").trim();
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
    availableLanguages: Array.isArray(item.availableLanguages) ? item.availableLanguages : [],
    ...(Array.isArray(item.altTitles) ? { altTitles: item.altTitles } : {}),
    ...(item.readChaptersByLanguage && typeof item.readChaptersByLanguage === "object"
      ? { readChaptersByLanguage: item.readChaptersByLanguage }
      : {}),
    ...(typeof item.readCount === "number" ? { readCount: item.readCount } : {}),
    ...(item.manualRead ? { manualRead: true } : {}),
    ...(item.createdAt ? { createdAt: item.createdAt } : {}),
    ...(item.updatedAt ? { updatedAt: item.updatedAt } : {}),
    ...(item.latestChapterUpdatedAt ? { latestChapterUpdatedAt: item.latestChapterUpdatedAt } : {}),
    ...(item.addedAt ? { addedAt: item.addedAt } : {})
  };
}

const CONTENT_RATINGS_QUERY = "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic";

function extractAllTitles(attr) {
  if (!attr) return [];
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
}

function setupCoverFetcher() {
  btnFetchCovers.addEventListener("click", async () => {
    if (isFetchingCovers) return;

    const missing = allManga.filter(m => !m.coverUrl && m.id && m.id.length >= 30);
    if (!missing.length) {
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
        const res = await fetch(`https://api.mangadex.org/manga?limit=${chunkSize}&${CONTENT_RATINGS_QUERY}&${idsQuery}&includes[]=cover_art`);
        if (res.ok) {
          const json = await res.json();
          for (const mData of (json.data || [])) {
            const mId = mData.id;
            const coverRel = mData.relationships?.find(r => r.type === "cover_art");
            const target = coverRel?.attributes?.fileName && allManga.find(m => m.id === mId);
            if (target) {
              target.coverUrl = `https://uploads.mangadex.org/covers/${mId}/${coverRel.attributes.fileName}.256.jpg`;
              if (!target.availableLanguages && Array.isArray(mData.attributes?.availableTranslatedLanguages)) {
                target.availableLanguages = mData.attributes.availableTranslatedLanguages;
              }
              if (!target.createdAt && mData.attributes?.createdAt) target.createdAt = mData.attributes.createdAt;
              if (mData.attributes?.updatedAt) target.updatedAt = mData.attributes.updatedAt;
              fetchedCount++;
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

function setSyncUIState(running) {
  btnStartSyncChapters.style.display = running ? "none" : "inline-flex";
  btnStopSyncChapters.style.display = running ? "inline-flex" : "none";
  btnStopSyncChapters.disabled = false;
  if (btnSyncFloatStop) btnSyncFloatStop.disabled = false;
  if (btnMinimizeSyncChapters) btnMinimizeSyncChapters.style.display = running ? "inline-flex" : "none";
  if (syncBgNotice) syncBgNotice.style.display = running ? "flex" : "none";
}

function showSyncChaptersModal() {
  hideSyncFloatingWidget();
  syncTotalMangaCount.textContent = allManga.length;
  syncFilteredMangaCount.textContent = filteredManga.length;
  if (!isSyncingChapters) {
    syncProgressBar.style.width = "0%";
    syncStatus.textContent = "Ready to scan...";
  }
  setSyncUIState(isSyncingChapters);
  syncChaptersModal.style.display = "flex";
}

function hideSyncChaptersModal() {
  syncChaptersModal.style.display = "none";
  if (isSyncingChapters) showSyncFloatingWidget();
}

function showSyncFloatingWidget() {
  if (syncFloatingWidget && isSyncingChapters) {
    syncFloatingWidget.style.display = "flex";
  }
}

function hideSyncFloatingWidget() {
  if (syncFloatingWidget) syncFloatingWidget.style.display = "none";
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

async function syncBatchMangaMetadata(targetList, updateProgress) {
  const validItems = targetList.filter(m => m?.id && m.id.length >= 30);
  if (!validItems.length) return 0;

  const itemById = new Map(validItems.map(m => [m.id, m]));
  const latestChapToMangaIds = new Map();
  let updatedMetaCount = 0;

  for (let i = 0; i < validItems.length; i += 100) {
    if (!isSyncingChapters) break;
    const chunk = validItems.slice(i, i + 100);
    const idsQuery = chunk.map(m => `ids[]=${encodeURIComponent(m.id)}`).join("&");

    try {
      const res = await fetchWithRetry(`https://api.mangadex.org/manga?limit=100&${CONTENT_RATINGS_QUERY}&${idsQuery}`);
      if (res.ok) {
        const json = await res.json();
        for (const mData of (json.data || [])) {
          const target = itemById.get(mData.id);
          const attr = mData.attributes;
          if (!target || !attr) continue;
          const allTitles = extractAllTitles(attr);
          if (allTitles.length) target.altTitles = allTitles;
          if (!target.titleEn) {
            const altArr = Array.isArray(attr.altTitles) ? attr.altTitles : [];
            target.titleEn = attr.title?.en || altArr.find(a => a?.en)?.en || Object.values(attr.title || {})[0] || "";
          }
          if (!target.titleJp) {
            const altArr = Array.isArray(attr.altTitles) ? attr.altTitles : [];
            target.titleJp = attr.title?.ja || altArr.find(a => a?.ja)?.ja || attr.title?.["ja-ro"] || "";
          }
          if (attr.createdAt) target.createdAt = attr.createdAt;
          if (attr.updatedAt) target.updatedAt = attr.updatedAt;
          if (attr.lastChapter) target.totalChapters = attr.lastChapter;
          if (!target.availableLanguages && Array.isArray(attr.availableTranslatedLanguages)) {
            target.availableLanguages = attr.availableTranslatedLanguages;
          }
          if (attr.latestUploadedChapter) {
            const list = latestChapToMangaIds.get(attr.latestUploadedChapter) || [];
            list.push(target);
            latestChapToMangaIds.set(attr.latestUploadedChapter, list);
          }
          updatedMetaCount++;
        }
      }
    } catch (e) {
      console.warn("Metadata batch error:", e);
    }

    const done = Math.min(i + 100, validItems.length);
    updateProgress(Math.round((done / validItems.length) * 50), `Fetching manga dates (${done}/${validItems.length})...`);
    await new Promise(r => setTimeout(r, 230));
  }

  const chapIds = Array.from(latestChapToMangaIds.keys());
  for (let i = 0; i < chapIds.length; i += 100) {
    if (!isSyncingChapters) break;
    const chunk = chapIds.slice(i, i + 100);
    const idsQuery = chunk.map(id => `ids[]=${encodeURIComponent(id)}`).join("&");

    try {
      const res = await fetchWithRetry(`https://api.mangadex.org/chapter?limit=100&${CONTENT_RATINGS_QUERY}&${idsQuery}`);
      if (res.ok) {
        const json = await res.json();
        for (const ch of (json.data || [])) {
          const chAttr = ch.attributes || {};
          const ts = chAttr.readableAt || chAttr.publishAt || chAttr.createdAt;
          const label = chAttr.chapter || chAttr.title || "Oneshot";
          for (const target of (latestChapToMangaIds.get(ch.id) || [])) {
            if (ts) target.latestChapterUpdatedAt = ts;
            if (!target.totalChapters || target.totalChapters === "Unknown") {
              target.totalChapters = label;
            }
          }
        }
      }
    } catch (e) {
      console.warn("Chapter date batch error:", e);
    }

    const done = Math.min(i + 100, chapIds.length);
    updateProgress(50 + Math.round((done / chapIds.length) * 50), `Fetching latest chapter dates (${done}/${chapIds.length})...`);
    await new Promise(r => setTimeout(r, 180));
  }

  return updatedMetaCount;
}

async function getMangaDexToken(forceRefresh = false) {
  if (!forceRefresh && browser.tabs?.query) {
    try {
      const mdTabs = await browser.tabs.query({ url: "*://*.mangadex.org/*" });
      for (const tab of mdTabs) {
        if (!tab?.id) continue;
        const res = await browser.tabs.sendMessage(tab.id, { action: "GET_AUTH_TOKEN" }).catch(() => null);
        if (res?.token) return res.token;
      }
    } catch {}
  }

  try {
    const { mdAuthCache } = await browser.storage.local.get("mdAuthCache");
    if (!mdAuthCache) return null;

    const now = Math.floor(Date.now() / 1000);
    if (!forceRefresh && mdAuthCache.access_token && (!mdAuthCache.expires_at || now < mdAuthCache.expires_at - 60)) {
      return mdAuthCache.access_token;
    }

    if (mdAuthCache.refresh_token) {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: "mangadex-frontend-web",
        refresh_token: mdAuthCache.refresh_token
      });
      const res = await fetch("https://auth.mangadex.org/realms/mangadex/protocol/openid-connect/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });
      if (res.ok) {
        const fresh = await res.json();
        const updated = {
          access_token: fresh.access_token,
          refresh_token: fresh.refresh_token || mdAuthCache.refresh_token,
          expires_at: now + (fresh.expires_in || 900)
        };
        await browser.storage.local.set({ mdAuthCache: updated });
        return updated.access_token;
      }
    }
  } catch (e) {
    console.warn("Token retrieval error:", e);
  }

  return null;
}

async function mdAuthedFetch(url, tokenState, retryCount = 0) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenState.token}`
    }
  });

  if (res.status === 429 && retryCount < 2) {
    await new Promise(r => setTimeout(r, 2500));
    return mdAuthedFetch(url, tokenState, retryCount + 1);
  }

  if ((res.status === 401 || res.status === 403) && retryCount === 0) {
    const freshToken = await getMangaDexToken(true);
    if (freshToken) {
      tokenState.token = freshToken;
      return mdAuthedFetch(url, tokenState, 1);
    }
  }

  return res;
}

function pickHigherChapter(curr, next) {
  if (!curr) return next;
  const currHasNum = !isNaN(curr.num);
  const nextHasNum = !isNaN(next.num);
  if (nextHasNum && currHasNum) {
    if (next.num !== curr.num) return next.num > curr.num ? next : curr;
    return (next.ts || "") > (curr.ts || "") ? next : curr;
  }
  if (nextHasNum !== currHasNum) return nextHasNum ? next : curr;
  return (next.ts || "") > (curr.ts || "") ? next : curr;
}

function summarizeReadChapters(readIds, chapterMetaMap) {
  const bestByLang = {};
  for (const chId of readIds) {
    const meta = chapterMetaMap.get(chId);
    if (!meta) continue;
    const lang = meta.lang || "unknown";
    bestByLang[lang] = pickHigherChapter(bestByLang[lang], meta);
  }

  const readChaptersByLanguage = {};
  let bestOverall = null;
  for (const [lang, entry] of Object.entries(bestByLang)) {
    readChaptersByLanguage[lang] = entry.label;
    bestOverall = pickHigherChapter(bestOverall, entry);
  }

  return {
    readCount: readIds.length,
    readChaptersByLanguage,
    lastReadChapter: readIds.length === 0
      ? "Unread"
      : (bestOverall ? bestOverall.label : `Read (${readIds.length} ch.)`)
  };
}

async function syncBatchReadMarkers(targetList, updateProgress) {
  const validItems = targetList.filter(m => m?.id && m.id.length >= 30);
  if (!validItems.length) return { hasToken: false, syncedCount: 0, readMangaCount: 0 };

  const token = await getMangaDexToken();
  if (!token) return { hasToken: false, syncedCount: 0, readMangaCount: 0 };

  const tokenState = { token };
  const itemById = new Map(validItems.map(m => [m.id, m]));
  const readIdsByManga = new Map();
  const unmappedChapIds = [];
  const mangaChunkSize = 80;
  let authFailed = false;

  for (let i = 0; i < validItems.length; i += mangaChunkSize) {
    if (!isSyncingChapters) break;
    const chunk = validItems.slice(i, i + mangaChunkSize);
    const idsQuery = chunk.map(m => `ids[]=${encodeURIComponent(m.id)}`).join("&");

    try {
      const res = await mdAuthedFetch(`https://api.mangadex.org/manga/read?grouped=true&${idsQuery}`, tokenState);
      if (res.status === 401 || res.status === 403) {
        authFailed = true;
        break;
      }
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.data)) {
          unmappedChapIds.push(...json.data);
        } else if (json.data && typeof json.data === "object") {
          for (const m of chunk) {
            readIdsByManga.set(m.id, Array.isArray(json.data[m.id]) ? json.data[m.id] : []);
          }
        }
      }
    } catch (e) {
      console.warn("Read markers batch error:", e);
    }

    const done = Math.min(i + mangaChunkSize, validItems.length);
    updateProgress(Math.round((done / validItems.length) * 50), `Checking MangaDex read history (${done}/${validItems.length})...`);
    await new Promise(r => setTimeout(r, 180));
  }

  if (authFailed && readIdsByManga.size === 0) {
    return { hasToken: false, syncedCount: 0, readMangaCount: 0 };
  }

  const chapIdsToResolve = new Set(unmappedChapIds);
  let syncedCount = 0;

  for (const [mId, readIds] of readIdsByManga.entries()) {
    const target = itemById.get(mId);
    if (!target) continue;
    if (readIds.length === 0) {
      target.readCount = 0;
      target.readChaptersByLanguage = {};
      if (!target.manualRead) target.lastReadChapter = "Unread";
      syncedCount++;
      continue;
    }

    const hasCachedByLang = target.readChaptersByLanguage && Object.keys(target.readChaptersByLanguage).length > 0;
    const hasExactLabel = target.lastReadChapter && target.lastReadChapter !== "Unread" && !/^Read \(\d+/i.test(target.lastReadChapter);
    if (target.readCount === readIds.length && hasCachedByLang && hasExactLabel) {
      syncedCount++;
      continue;
    }

    readIds.forEach(chId => chapIdsToResolve.add(chId));
  }

  const chapterMetaMap = new Map();
  const resolveList = Array.from(chapIdsToResolve);

  for (let i = 0; i < resolveList.length; i += 100) {
    if (!isSyncingChapters) break;
    const chunk = resolveList.slice(i, i + 100);
    const idsQuery = chunk.map(id => `ids[]=${encodeURIComponent(id)}`).join("&");

    try {
      const res = await fetchWithRetry(`https://api.mangadex.org/chapter?limit=100&${CONTENT_RATINGS_QUERY}&${idsQuery}`);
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
      console.warn("Read chapter batch resolve error:", e);
    }

    const done = Math.min(i + 100, resolveList.length);
    updateProgress(50 + Math.round((done / resolveList.length) * 50), `Resolving read chapter languages (${done}/${resolveList.length})...`);
    await new Promise(r => setTimeout(r, 180));
  }

  let readMangaCount = 0;
  for (const [mId, readIds] of readIdsByManga.entries()) {
    const target = itemById.get(mId);
    if (!target) continue;
    if (readIds.length > 0) {
      // Skip updating if user stopped before resolving any of this manga's chapters
      const hasResolvedOrCached = readIds.some(chId => chapterMetaMap.has(chId))
        || (target.readCount === readIds.length && target.readChaptersByLanguage && Object.keys(target.readChaptersByLanguage).length > 0);
      if (isSyncingChapters || hasResolvedOrCached) {
        const summary = hasResolvedOrCached && readIds.some(chId => chapterMetaMap.has(chId))
          ? summarizeReadChapters(readIds, chapterMetaMap)
          : {
              readCount: readIds.length,
              readChaptersByLanguage: target.readChaptersByLanguage || {},
              lastReadChapter: (target.lastReadChapter && target.lastReadChapter !== "Unread")
                ? target.lastReadChapter
                : `Read (${readIds.length} ch.)`
            };
        target.readCount = summary.readCount;
        target.readChaptersByLanguage = summary.readChaptersByLanguage;
        target.lastReadChapter = summary.lastReadChapter;
        delete target.manualRead;
        syncedCount++;
      }
      readMangaCount++;
    }
  }

  return { hasToken: true, syncedCount, readMangaCount };
}

function setupSyncChapters() {
  btnSyncChapters.addEventListener("click", showSyncChaptersModal);
  btnSyncChaptersClose.addEventListener("click", hideSyncChaptersModal);
  btnMinimizeSyncChapters?.addEventListener("click", hideSyncChaptersModal);
  bindModalClose(syncChaptersModal, hideSyncChaptersModal);

  syncFloatContent?.addEventListener("click", showSyncChaptersModal);
  btnSyncFloatOpen?.addEventListener("click", (e) => {
    e.stopPropagation();
    showSyncChaptersModal();
  });
  btnSyncFloatStop?.addEventListener("click", (e) => {
    e.stopPropagation();
    stopSyncChapters();
  });
  btnStopSyncChapters.addEventListener("click", stopSyncChapters);

  btnStartSyncChapters.addEventListener("click", async () => {
    if (isSyncingChapters) return;

    const scope = document.querySelector('input[name="syncScope"]:checked')?.value || "all";
    const targetList = scope === "all" ? allManga : filteredManga;
    if (!targetList.length) {
      showToast("No manga to scan!", "error");
      return;
    }

    isSyncingChapters = true;
    setSyncUIState(true);
    const setBatchProgress = (pct, msg) => {
      syncProgressBar.style.width = `${pct}%`;
      syncStatus.textContent = msg;
      if (syncFloatBar) syncFloatBar.style.width = `${pct}%`;
      if (syncFloatStatus) syncFloatStatus.textContent = `${pct}% - ${msg}`;
    };

    setBatchProgress(0, `Syncing dates & metadata for ${targetList.length} manga...`);
    const metaCount = await syncBatchMangaMetadata(targetList, setBatchProgress);
    await setAccountMangaList(currentAccountKey, allManga);
    filterAndSort(true);

    let readResult = { hasToken: false, syncedCount: 0, readMangaCount: 0 };
    if (isSyncingChapters) {
      setBatchProgress(0, `Syncing MangaDex reading progress for ${targetList.length} manga...`);
      readResult = await syncBatchReadMarkers(targetList, setBatchProgress);
      if (!readResult.hasToken) {
        showToast("MangaDex session not found — open/log in to mangadex.org to sync Read chapters.", "error");
      } else {
        await setAccountMangaList(currentAccountKey, allManga);
        filterAndSort(true);
      }
    }

    let updatedCount = 0;

    for (let i = 0; i < targetList.length; i++) {
      if (!isSyncingChapters) break;

      const item = targetList[i];
      if (item?.id && item.id.length >= 30) {
        try {
          const langs = await fetchMangaLanguageChapters(item.id, ["en", "vi", "ja"]);
          if (Object.keys(langs).length > 0) {
            item.latestChaptersByLanguage = langs;
            const fallbackTotal = langs.en || Object.values(langs)[0];
            if (fallbackTotal && (!item.totalChapters || item.totalChapters === "Unknown")) {
              item.totalChapters = fallbackTotal;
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
        syncStatus.textContent = `Scanning language chapters: ${i + 1} / ${targetList.length} (${updatedCount} updated)...`;
        if (syncFloatBar) syncFloatBar.style.width = `${pct}%`;
        if (syncFloatStatus) syncFloatStatus.textContent = `${i + 1} / ${targetList.length} (${pct}%)`;
        await setAccountMangaList(currentAccountKey, allManga);
      }

      await new Promise(r => setTimeout(r, 180));
    }

    await setAccountMangaList(currentAccountKey, allManga);
    isSyncingChapters = false;
    hideSyncFloatingWidget();
    setSyncUIState(false);
    const readNote = readResult.hasToken ? `, read history (${readResult.readMangaCount})` : "";
    syncStatus.textContent = `Complete! Synced dates (${metaCount})${readNote} & language chapters (${updatedCount}).`;

    showToast(`Synced dates (${metaCount})${readNote} & chapters (${updatedCount})!`, "success");
    filterAndSort(true);
  });
}

document.addEventListener("DOMContentLoaded", init);
