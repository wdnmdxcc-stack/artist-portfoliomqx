/**
 * Atelier — Local-First Storage & Export Engine
 * Uses IndexedDB for high-capacity artwork image persistence (hundreds of MB),
 * with seamless fallback to default static data when deployed online.
 */
(function () {
  const DB_NAME = "AtelierArtistPortfolioDB";
  const DB_VERSION = 1;
  const STORE_NAME = "portfolio_store";

  // Scope local draft storage per file path / host so opening a newly exported .html
  // never gets overwritten by an older local draft from another .html file!
  function getStateKey() {
    try {
      const path = (window.location && window.location.pathname) || "default";
      const host = (window.location && window.location.host) || "local";
      return `portfolio::${host}::${decodeURIComponent(path)}`;
    } catch (err) {
      return "current_portfolio";
    }
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("IndexedDB open timeout"));
        }
      }, 1200);
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(req.result);
          }
        };
        req.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(req.error || new Error("Failed to open IndexedDB"));
          }
        };
        req.onblocked = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error("IndexedDB blocked"));
          }
        };
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      }
    });
  }

  async function loadPortfolio() {
    const fallback = deepClone(window.ATELIER_DEFAULT_DATA);
    // Pure visitor-exported single-file HTML always shows its embedded snapshot cleanly
    if (fallback.settings && fallback.settings.defaultVisitorMode) {
      return fallback;
    }
    try {
      const db = await openDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(getStateKey());
        req.onsuccess = () => {
          const saved = req.result;
          if (saved && saved.profile && Array.isArray(saved.artworks)) {
            const savedTime = Date.parse(saved.updatedAt || 0) || 0;
            const fallbackTime = Date.parse(fallback.updatedAt || 0) || 0;
            if (fallbackTime > savedTime) {
              resolve(fallback);
            } else {
              resolve(mergeSchemaDefaults(saved, fallback));
            }
          } else {
            resolve(fallback);
          }
        };
        req.onerror = () => resolve(fallback);
      });
    } catch (err) {
      console.warn("IndexedDB fallback to default data:", err);
      return fallback;
    }
  }

  function mergeSchemaDefaults(saved, fallback) {
    const savedCloud = saved.cloudConfig || {};
    const fallbackCloud = fallback.cloudConfig || {};
    return {
      schemaVersion: 1,
      updatedAt: saved.updatedAt || new Date().toISOString(),
      cloudConfig: {
        url: savedCloud.url || fallbackCloud.url || "",
        anonKey: savedCloud.anonKey || fallbackCloud.anonKey || ""
      },
      settings: Object.assign({}, fallback.settings, saved.settings || {}),
      profile: Object.assign({}, fallback.profile, saved.profile || {}, {
        contact: Object.assign({}, fallback.profile.contact, (saved.profile && saved.profile.contact) || {}),
        cv: Object.assign({}, fallback.profile.cv, (saved.profile && saved.profile.cv) || {})
      }),
      series: Array.isArray(saved.series) ? saved.series : fallback.series,
      artworks: Array.isArray(saved.artworks) ? saved.artworks : fallback.artworks
    };
  }

  async function savePortfolio(data) {
    const nowIso = new Date().toISOString();
    data.updatedAt = nowIso;
    const payload = deepClone(data);
    payload.updatedAt = nowIso;
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(payload, getStateKey());
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error("Save failed:", err);
      return false;
    }
  }

  async function resetPortfolio() {
    const fresh = deepClone(window.ATELIER_DEFAULT_DATA);
    await savePortfolio(fresh);
    return fresh;
  }

  /**
   * Optimize & read uploaded image file to museum-quality DataURL
   */
  function processImageFile(file, maxDimension = 2000, quality = 0.88) {
    return new Promise((resolve, reject) => {
      const looksLikeImg = file && (
        (file.type && file.type.startsWith("image/")) ||
        /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || "")
      );
      if (!looksLikeImg) {
        reject(new Error("请选择图片文件（JPG、PNG、WEBP 等）"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error("图片解码失败"));
        img.onload = () => {
          let width = img.naturalWidth;
          let height = img.naturalHeight;
          if (width > maxDimension || height > maxDimension) {
            const ratio = Math.min(maxDimension / width, maxDimension / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FAF9F6";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const isPng = file.type === "image/png" && file.size < 800 * 1024;
          const mime = isPng ? "image/png" : "image/jpeg";
          const dataUrl = canvas.toDataURL(mime, quality);
          resolve({
            dataUrl,
            width,
            height,
            sizeKB: Math.round((dataUrl.length * 3) / 4 / 1024)
          });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function dateStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function exportJsonBackup(data) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, `atelier-backup-${dateStamp()}.json`);
  }

  function exportStaticDataJs(data) {
    const header = [
      "/**",
      " * Atelier — Published Portfolio Data",
      ` * Generated: ${new Date().toLocaleString()}`,
      " * 将此文件替换到项目目录的 js/portfolio-data.js，即可把你的作品与简介发布上线。",
      " */",
      "window.ATELIER_DEFAULT_DATA = "
    ].join("\n");
    const content = header + JSON.stringify(data, null, 2) + ";\n";
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    downloadBlob(blob, "portfolio-data.js");
  }

  function csvEscape(value) {
    const str = String(value == null ? "" : value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportCatalogCsv(data) {
    const statusLabels = {
      available: "可收藏",
      collected: "已藏",
      onview: "展出中",
      private: "艺术家自藏/非卖品"
    };
    const seriesMap = {};
    (data.series || []).forEach((s) => {
      seriesMap[s.id] = s.nameZh;
    });

    const headers = [
      "档案编号", "作品名称", "英文名称", "所属系列", "创作年份",
      "媒介材质", "宽(cm)", "高(cm)", "版数", "状态",
      "对外公开", "精选作品", "创作手记",
      "存放位置(私人)", "藏家/去向(私人)", "估价/成交记录(私人)", "私人档案备注"
    ];

    const rows = (data.artworks || []).map((a) => [
      a.catalogNo || "",
      a.title || "",
      a.titleEn || "",
      seriesMap[a.seriesId] || "",
      a.year || "",
      a.medium || "",
      a.widthCm || "",
      a.heightCm || "",
      a.edition || "",
      statusLabels[a.status] || a.status || "",
      a.isPublic ? "公开" : "仅私人归档",
      a.featured ? "是" : "否",
      a.note || "",
      (a.privateArchive && a.privateArchive.location) || "",
      (a.privateArchive && a.privateArchive.collector) || "",
      (a.privateArchive && a.privateArchive.valuation) || "",
      (a.privateArchive && a.privateArchive.notes) || ""
    ]);

    const csvLines = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
    // UTF-8 BOM so Microsoft Excel opens Chinese cleanly
    const blob = new Blob(["\uFEFF" + csvLines], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, `作品档案清册-${dateStamp()}.csv`);
  }

  function estimateStorageSize(data) {
    try {
      const bytes = new Blob([JSON.stringify(data)]).size;
      if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
      }
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    } catch (err) {
      return "—";
    }
  }

  window.AtelierStorage = {
    loadPortfolio,
    savePortfolio,
    resetPortfolio,
    processImageFile,
    exportJsonBackup,
    exportStaticDataJs,
    exportCatalogCsv,
    estimateStorageSize
  };
})();
