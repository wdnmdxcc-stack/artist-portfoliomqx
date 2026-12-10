/**
 * Atelier PWA — Main Application Controller
 * Secret-Key Server Mode (Vercel Functions + Blob) with PWA Install & Interview PDF Catalog.
 */
(function () {
  const Storage = window.AtelierStorage;
  const Server = window.AtelierServer;
  const Gallery = window.AtelierGallery;
  const Studio = window.AtelierStudio;

  const state = {
    data: null,
    route: "home", // home | works | about | studio
    studioTab: "artworks", // artworks | series | profile | share
    serverStatus: { available: false, configured: false },
    editKey: "",
    isEditorUnlocked: false,
    cloudSyncing: false,
    deferredInstallPrompt: null,
    mobileMenuOpen: false,
    filters: {
      series: "all",
      status: "all",
      query: "",
      sort: "curated",
      viewMode: "grid"
    },
    studioFilters: {
      visibility: "all",
      status: "all",
      query: ""
    },
    lightbox: {
      open: false,
      artworkId: null,
      listIds: [],
      mode: "inspect",
      darkroom: false,
      zoomed: false,
      imageIndex: 0
    },
    modal: null
  };

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function suggestCatalogNo() {
    const year = new Date().getFullYear();
    const count = (state.data.artworks || []).filter((a) => String(a.year) === String(year)).length + 1;
    return `NO. ${year}-${String(count).padStart(2, "0")}`;
  }

  function toast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        toast("已复制到剪贴板");
        return;
      }
    } catch (err) {
      // fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast("已复制到剪贴板");
    } catch (err) {
      toast("复制失败，请手动长按复制");
    }
    document.body.removeChild(ta);
  }

  async function persist(silent = false) {
    await Storage.savePortfolio(state.data);
    if (state.serverStatus.available && state.isEditorUnlocked && state.editKey) {
      state.cloudSyncing = true;
      if (state.route === "studio") renderMain();
      try {
        await Server.savePortfolioToServer(state.editKey, state.data);
        await Storage.savePortfolio(state.data);
        if (!silent) toast("已保存并实时同步至线上作品集");
      } catch (err) {
        toast(err.message || "云端保存失败，请检查网络或重新输入密钥");
      } finally {
        state.cloudSyncing = false;
        if (state.route === "studio") renderMain();
      }
    }
  }

  function syncProfileFormToState() {
    const profileForm = document.getElementById("studio-profile-form");
    if (!profileForm || !state.data || !state.data.profile) return false;
    const fd = new FormData(profileForm);
    const p = state.data.profile;
    p.nameZh = String(fd.get("nameZh") || "").trim() || "艺术家";
    p.nameEn = String(fd.get("nameEn") || "").trim();
    p.tagline = String(fd.get("tagline") || "").trim();
    p.studioCity = String(fd.get("studioCity") || "").trim();
    p.birthYear = String(fd.get("birthYear") || "").trim();
    p.heroEyebrow = String(fd.get("heroEyebrow") || "").trim();
    p.heroQuote = String(fd.get("heroQuote") || "").trim();
    p.bio = String(fd.get("bio") || "")
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    p.statement = String(fd.get("statement") || "")
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    p.contact = {
      email: String(fd.get("email") || "").trim(),
      wechat: String(fd.get("wechat") || "").trim(),
      xiaohongshu: String(fd.get("xiaohongshu") || "").trim(),
      instagram: String(fd.get("instagram") || "").trim(),
      website: String(fd.get("website") || "").trim(),
      studioNote: String(fd.get("studioNote") || "").trim()
    };
    return true;
  }

  function navigate(route, options = {}) {
    if (!state.data && window.ATELIER_DEFAULT_DATA) {
      state.data = JSON.parse(JSON.stringify(window.ATELIER_DEFAULT_DATA));
    }
    state.route = route;
    state.mobileMenuOpen = false;
    renderAll();

    try {
      if (window.location.hash !== `#${route}`) {
        window.location.hash = route;
      }
    } catch (err) {
      // ignore hash restrictions
    }

    if (!options.keepScroll) {
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        window.scrollTo(0, 0);
      }
    }
  }

  function renderHeader() {
    const { profile } = state.data;
    document.title = `${profile.nameZh}${profile.nameEn ? ` · ${profile.nameEn}` : ""} — 作品集与个人艺术档案`;

    const zhEl = document.getElementById("header-brand-zh");
    const enEl = document.getElementById("header-brand-en");
    if (zhEl) zhEl.textContent = profile.nameZh || "艺术家";
    if (enEl) enEl.textContent = profile.nameEn || "";

    document.querySelectorAll(".nav-link[data-route]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.route === state.route);
    });

    // Show top Studio button ONLY when unlocked (interviewers see 100% clean header!)
    const studioBtn = document.getElementById("header-studio-btn");
    if (studioBtn) {
      if (state.isEditorUnlocked || !state.serverStatus.available) {
        studioBtn.classList.remove("hidden");
        const inStudio = state.route === "studio";
        studioBtn.classList.toggle("in-studio", inStudio);
        studioBtn.textContent = inStudio ? "← 返回展厅" : "工作室 · Studio";
      } else {
        studioBtn.classList.add("hidden");
      }
    }

    const installBtn = document.getElementById("header-pwa-install");
    if (installBtn) {
      installBtn.classList.toggle("hidden", !state.deferredInstallPrompt);
    }

    const mobileDrawer = document.getElementById("mobile-nav-drawer");
    if (mobileDrawer) {
      mobileDrawer.classList.toggle("open", state.mobileMenuOpen);
    }

    const footerCopy = document.getElementById("footer-copyright");
    if (footerCopy) {
      footerCopy.textContent = `© ${new Date().getFullYear()} ${profile.nameZh}${profile.nameEn ? ` · ${profile.nameEn}` : ""}. All Rights Reserved.`;
    }
  }

  function renderMain() {
    const main = document.getElementById("app-main");
    if (!main || !state.data) return;

    const activeEl = document.activeElement;
    const preserveId =
      activeEl && (activeEl.id === "works-search-input" || activeEl.id === "studio-search-input")
        ? activeEl.id
        : null;
    const caretPos = preserveId ? activeEl.selectionStart : null;

    if (state.route === "works") {
      main.innerHTML = Gallery.renderWorks(state);
    } else if (state.route === "about") {
      main.innerHTML = Gallery.renderAbout(state);
    } else if (state.route === "studio") {
      main.innerHTML = Studio.renderStudio(state);
    } else {
      main.innerHTML = Gallery.renderHome(state);
    }

    if (preserveId) {
      const nextInput = document.getElementById(preserveId);
      if (nextInput) {
        nextInput.focus();
        if (caretPos != null) nextInput.setSelectionRange(caretPos, caretPos);
      }
    }

    bindDynamicHandlers();
  }

  function renderOverlays() {
    const lbRoot = document.getElementById("lightbox-root");
    const modalRoot = document.getElementById("modal-root");
    if (lbRoot) lbRoot.innerHTML = Gallery.renderLightbox(state);
    if (modalRoot) modalRoot.innerHTML = Studio.renderModal(state);

    const locked = state.lightbox.open || Boolean(state.modal);
    document.body.style.overflow = locked ? "hidden" : "";
    bindOverlayHandlers();
  }

  function renderAll() {
    renderHeader();
    renderMain();
    renderOverlays();
  }

  function syncArtworkDraftFromForm() {
    const form = document.getElementById("artwork-editor-form");
    if (!form || !state.modal || state.modal.type !== "artwork") return;
    const fd = new FormData(form);
    const d = state.modal.draft;
    d.title = String(fd.get("title") || "");
    d.titleEn = String(fd.get("titleEn") || "");
    d.seriesId = String(fd.get("seriesId") || "");
    d.year = String(fd.get("year") || "");
    d.medium = String(fd.get("medium") || "");
    d.widthCm = fd.get("widthCm") ? Number(fd.get("widthCm")) : "";
    d.heightCm = fd.get("heightCm") ? Number(fd.get("heightCm")) : "";
    d.edition = String(fd.get("edition") || "");
    d.status = String(fd.get("status") || "available");
    d.note = String(fd.get("note") || "");
    d.featured = form.querySelector('input[name="featured"]').checked;
    d.isPublic = form.querySelector('input[name="isPublic"]').checked;
    d.catalogNo = String(fd.get("catalogNo") || "");
    d.privateArchive = {
      location: String(fd.get("privLocation") || ""),
      collector: String(fd.get("privCollector") || ""),
      valuation: String(fd.get("privValuation") || ""),
      notes: String(fd.get("privNotes") || "")
    };
  }

  function bindDynamicHandlers() {
    const worksSearch = document.getElementById("works-search-input");
    if (worksSearch) {
      worksSearch.addEventListener("input", (e) => {
        state.filters.query = e.target.value;
        renderMain();
      });
    }
    const worksStatus = document.getElementById("works-status-select");
    if (worksStatus) {
      worksStatus.addEventListener("change", (e) => {
        state.filters.status = e.target.value;
        renderMain();
      });
    }
    const worksSort = document.getElementById("works-sort-select");
    if (worksSort) {
      worksSort.addEventListener("change", (e) => {
        state.filters.sort = e.target.value;
        renderMain();
      });
    }

    const studioSearch = document.getElementById("studio-search-input");
    if (studioSearch) {
      studioSearch.addEventListener("input", (e) => {
        state.studioFilters.query = e.target.value;
        renderMain();
      });
    }
    const studioVis = document.getElementById("studio-visibility-select");
    if (studioVis) {
      studioVis.addEventListener("change", (e) => {
        state.studioFilters.visibility = e.target.value;
        renderMain();
      });
    }
    const studioStatus = document.getElementById("studio-status-select");
    if (studioStatus) {
      studioStatus.addEventListener("change", (e) => {
        state.studioFilters.status = e.target.value;
        renderMain();
      });
    }

    // Secret-Key Unlock Form
    const secretForm = document.getElementById("secret-key-form");
    if (secretForm) {
      secretForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(secretForm);
        const key = String(fd.get("secretKey") || "").trim();
        const remember = secretForm.querySelector('input[name="rememberKey"]').checked;
        const btn = secretForm.querySelector('button[type="submit"]');
        if (btn) {
          btn.disabled = true;
          btn.textContent = "正在校验密钥…";
        }
        try {
          await Server.verifyKey(key);
          state.editKey = key;
          state.isEditorUnlocked = true;
          Server.storeKey(key, remember);

          // Load private archive (or keep current default works ready for initial sync)
          const remotePrivate = await Server.fetchPrivatePortfolio(key);
          if (remotePrivate && remotePrivate.profile && Array.isArray(remotePrivate.artworks)) {
            state.data = remotePrivate;
          }
          renderAll();
          toast("密钥验证通过，欢迎进入工作室");
        } catch (err) {
          toast(err.message || "密钥验证失败");
          if (btn) {
            btn.disabled = false;
            btn.textContent = "解锁进入工作室";
          }
        }
      });
    }

    document.querySelectorAll('select[data-action="quick-status"]').forEach((sel) => {
      sel.addEventListener("change", async (e) => {
        const art = state.data.artworks.find((a) => a.id === sel.dataset.id);
        if (!art) return;
        art.status = e.target.value;
        await persist();
        renderMain();
      });
    });

    const profileForm = document.getElementById("studio-profile-form");
    if (profileForm) {
      profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        syncProfileFormToState();
        await persist();
        renderHeader();
        const st = document.getElementById("profile-autosave-status");
        if (st) st.textContent = "✓ 已同步发布";
      });
    }

    const avatarBtn = document.getElementById("btn-upload-avatar");
    const avatarInput = document.getElementById("profile-avatar-input");
    if (avatarBtn && avatarInput) {
      avatarBtn.addEventListener("click", () => avatarInput.click());
      avatarInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          toast("正在上传肖像…");
          const result = await Storage.processImageFile(file, 900, 0.88);
          state.data.profile.avatar = result.dataUrl;
          await persist();
          renderMain();
        } catch (err) {
          toast(err.message || "肖像上传失败");
        }
      });
    }

    document.querySelectorAll(".cv-add-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const cat = form.dataset.category;
        const fd = new FormData(form);
        const year = String(fd.get("year") || "").trim();
        const title = String(fd.get("title") || "").trim();
        const venue = String(fd.get("venue") || "").trim();
        if (!year || !title) return;
        if (!state.data.profile.cv) state.data.profile.cv = {};
        if (!Array.isArray(state.data.profile.cv[cat])) state.data.profile.cv[cat] = [];
        state.data.profile.cv[cat].unshift({ id: uid("cv"), year, title, venue });
        await persist();
        renderMain();
      });
    });

    const settingsForm = document.getElementById("studio-settings-form");
    if (settingsForm) {
      settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        state.data.settings = Object.assign({}, state.data.settings || {}, {
          showCatalogNumbers: settingsForm.querySelector('input[name="showCatalogNumbers"]').checked
        });
        await persist();
        renderMain();
      });
    }

    const importInput = document.getElementById("import-json-input");
    if (importInput) {
      importInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (!parsed || !parsed.profile || !Array.isArray(parsed.artworks)) {
            throw new Error("备份文件格式不正确");
          }
          if (!window.confirm(`确认导入备份？（将覆盖当前数据，共 ${parsed.artworks.length} 件作品）`)) return;
          state.data = parsed;
          await persist();
          renderAll();
        } catch (err) {
          toast(err.message || "导入失败");
        } finally {
          importInput.value = "";
        }
      });
    }
  }

  function bindOverlayHandlers() {
    const zoomContainer = document.getElementById("lightbox-zoom-container");
    const zoomImg = document.getElementById("lightbox-main-img");
    if (zoomContainer && zoomImg && state.lightbox.zoomed) {
      zoomContainer.addEventListener("mousemove", (e) => {
        const rect = zoomContainer.getBoundingClientRect();
        const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        zoomImg.style.transformOrigin = `${xPct}% ${yPct}%`;
      });
    }

    const artForm = document.getElementById("artwork-editor-form");
    if (artForm) {
      const dropzone = document.getElementById("artwork-main-dropzone");
      const fileInput = document.getElementById("artwork-main-file");
      const detailInput = document.getElementById("artwork-detail-files");

      async function handleMainFile(file) {
        if (!file) return;
        syncArtworkDraftFromForm();
        try {
          const result = await Storage.processImageFile(file, 1900, 0.87);
          state.modal.draft.image = result.dataUrl;
          renderOverlays();
          toast(`主图已载入（${result.width}×${result.height}px，约 ${result.sizeKB} KB）`);
        } catch (err) {
          toast(err.message || "主图读取失败");
        }
      }

      if (dropzone && fileInput) {
        dropzone.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", (e) => handleMainFile(e.target.files && e.target.files[0]));
        dropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
          dropzone.classList.add("dragover");
        });
        dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
        dropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          dropzone.classList.remove("dragover");
          const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          handleMainFile(file);
        });
      }

      if (detailInput) {
        detailInput.addEventListener("change", async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          syncArtworkDraftFromForm();
          if (!Array.isArray(state.modal.draft.detailImages)) state.modal.draft.detailImages = [];
          for (const f of files.slice(0, 6)) {
            try {
              const res = await Storage.processImageFile(f, 1400, 0.85);
              state.modal.draft.detailImages.push({ src: res.dataUrl, caption: f.name.replace(/\.[^.]+$/, "") });
            } catch (err) {
              // skip invalid image
            }
          }
          renderOverlays();
          toast("已添加细节图");
        });
      }

      artForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        syncArtworkDraftFromForm();
        const d = state.modal.draft;
        if (!d.image) {
          toast("请先上传作品主图");
          return;
        }
        if (!d.title.trim()) {
          toast("请填写作品名称");
          return;
        }
        const submitBtn = artForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "正在上传与发布…";
        }
        if (state.modal.artworkId) {
          const idx = state.data.artworks.findIndex((a) => a.id === state.modal.artworkId);
          if (idx >= 0) state.data.artworks[idx] = Object.assign({}, state.data.artworks[idx], d);
        } else {
          state.data.artworks.unshift(Object.assign({ id: uid("art") }, d));
        }
        state.modal = null;
        renderOverlays();
        await persist();
        renderAll();
      });
    }

    const seriesForm = document.getElementById("series-editor-form");
    if (seriesForm) {
      seriesForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(seriesForm);
        const payload = {
          nameZh: String(fd.get("nameZh") || "").trim(),
          nameEn: String(fd.get("nameEn") || "").trim(),
          years: String(fd.get("years") || "").trim(),
          description: String(fd.get("description") || "").trim()
        };
        if (!payload.nameZh) return;
        if (state.modal.seriesId) {
          const existing = state.data.series.find((s) => s.id === state.modal.seriesId);
          if (existing) Object.assign(existing, payload);
        } else {
          state.data.series.push(Object.assign({ id: uid("series") }, payload));
        }
        state.modal = null;
        await persist();
        renderAll();
      });
    }
  }

  document.addEventListener("click", async (e) => {
    const target = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!target) return;

    if (!state.data && window.ATELIER_DEFAULT_DATA) {
      state.data = JSON.parse(JSON.stringify(window.ATELIER_DEFAULT_DATA));
    }

    const action = target.dataset.action;
    try {
      if (action === "close-modal-backdrop") {
        if (e.target === target) {
          state.modal = null;
          renderOverlays();
        }
        return;
      }

      if (action === "navigate") {
        navigate(target.dataset.route);
        return;
      }

      if (action === "toggle-studio") {
        navigate(state.route === "studio" ? "home" : "studio");
        return;
      }

      if (action === "toggle-mobile-menu") {
        state.mobileMenuOpen = !state.mobileMenuOpen;
        renderHeader();
        return;
      }

      if (action === "install-pwa") {
        if (state.deferredInstallPrompt) {
          state.deferredInstallPrompt.prompt();
          await state.deferredInstallPrompt.userChoice;
          state.deferredInstallPrompt = null;
          renderHeader();
        }
        return;
      }

      if (action === "lock-studio") {
        Server.clearKey();
        state.editKey = "";
        state.isEditorUnlocked = false;
        const pub = await Server.fetchPublicPortfolio().catch(() => null);
        if (pub) state.data = pub;
        navigate("home");
        toast("已锁定退出工作室，当前为纯净访客视图");
        return;
      }

      if (action === "filter-series") {
        state.filters.series = target.dataset.series;
        navigate("works");
        return;
      }

      if (action === "set-filter-series") {
        state.filters.series = target.dataset.value;
        renderMain();
        return;
      }

      if (action === "set-view-mode") {
        state.filters.viewMode = target.dataset.value;
        renderMain();
        return;
      }

      if (action === "reset-works-filters") {
        state.filters = { series: "all", status: "all", query: "", sort: "curated", viewMode: state.filters.viewMode };
        renderMain();
        return;
      }

      if (action === "open-lightbox") {
        const id = target.dataset.id;
        const list =
          state.route === "works"
            ? Gallery.getFilteredPublicWorks(state)
            : state.route === "studio"
            ? state.data.artworks
            : Gallery.publicArtworks(state.data);
        state.lightbox = {
          open: true,
          artworkId: id,
          listIds: list.map((a) => a.id),
          mode: "inspect",
          darkroom: false,
          zoomed: false,
          imageIndex: 0
        };
        renderOverlays();
        return;
      }

      if (action === "close-lightbox") {
        state.lightbox.open = false;
        state.lightbox.zoomed = false;
        renderOverlays();
        return;
      }

      if (action === "lightbox-mode") {
        state.lightbox.mode = target.dataset.mode;
        state.lightbox.zoomed = false;
        renderOverlays();
        return;
      }

      if (action === "lightbox-darkroom") {
        state.lightbox.darkroom = !state.lightbox.darkroom;
        renderOverlays();
        return;
      }

      if (action === "toggle-zoom") {
        state.lightbox.zoomed = !state.lightbox.zoomed;
        renderOverlays();
        return;
      }

      if (action === "lightbox-select-img") {
        state.lightbox.imageIndex = Number(target.dataset.index) || 0;
        state.lightbox.zoomed = false;
        renderOverlays();
        return;
      }

      if (action === "lightbox-step") {
        stepLightbox(Number(target.dataset.dir) || 1);
        return;
      }

      if (action === "edit-artwork-from-lightbox") {
        const id = target.dataset.id;
        state.lightbox.open = false;
        openArtworkModal(id);
        return;
      }

      if (action === "open-inquiry") {
        state.modal = { type: "inquiry", artworkId: target.dataset.artworkId || null };
        renderOverlays();
        return;
      }

      if (action === "copy-text") {
        copyToClipboard(target.dataset.text || "");
        return;
      }

      if (action === "print-page") {
        document.body.classList.remove("printing-catalog");
        window.print();
        return;
      }

      if (action === "print-interview-catalog") {
        const printRoot = document.getElementById("print-catalog-root");
        if (printRoot) {
          printRoot.innerHTML = Studio.renderPrintCatalog(state.data);
          document.body.classList.add("printing-catalog");
          setTimeout(() => {
            window.print();
            setTimeout(() => document.body.classList.remove("printing-catalog"), 500);
          }, 180);
        }
        return;
      }

      if (action === "studio-tab") {
        state.studioTab = target.dataset.tab;
        renderMain();
        return;
      }

      if (action === "open-artwork-modal") {
        openArtworkModal(target.dataset.id || null);
        return;
      }

      if (action === "remove-detail-img") {
        syncArtworkDraftFromForm();
        const idx = Number(target.dataset.index);
        if (state.modal && state.modal.draft && Array.isArray(state.modal.draft.detailImages)) {
          state.modal.draft.detailImages.splice(idx, 1);
          renderOverlays();
        }
        return;
      }

      if (action === "toggle-featured") {
        const art = state.data.artworks.find((a) => a.id === target.dataset.id);
        if (!art) return;
        art.featured = !art.featured;
        await persist();
        renderMain();
        return;
      }

      if (action === "toggle-public") {
        const art = state.data.artworks.find((a) => a.id === target.dataset.id);
        if (!art) return;
        art.isPublic = art.isPublic === false ? true : false;
        await persist();
        renderMain();
        return;
      }

      if (action === "move-artwork") {
        const id = target.dataset.id;
        const dir = Number(target.dataset.dir);
        const list = state.data.artworks;
        const idx = list.findIndex((a) => a.id === id);
        const nextIdx = idx + dir;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < list.length) {
          const temp = list[idx];
          list[idx] = list[nextIdx];
          list[nextIdx] = temp;
          await persist();
          renderMain();
        }
        return;
      }

      if (action === "delete-artwork") {
        const art = state.data.artworks.find((a) => a.id === target.dataset.id);
        if (!art) return;
        if (!window.confirm(`确定要从档案库中删除《${art.title}》吗？`)) return;
        state.data.artworks = state.data.artworks.filter((a) => a.id !== art.id);
        await persist();
        renderMain();
        return;
      }

      if (action === "open-series-modal") {
        state.modal = { type: "series", seriesId: target.dataset.id || null };
        renderOverlays();
        return;
      }

      if (action === "delete-series") {
        const ser = state.data.series.find((s) => s.id === target.dataset.id);
        if (!ser) return;
        if (!window.confirm(`删除系列「${ser.nameZh}」？（系列下的作品将保留为独立作品）`)) return;
        state.data.series = state.data.series.filter((s) => s.id !== ser.id);
        state.data.artworks.forEach((a) => {
          if (a.seriesId === ser.id) a.seriesId = "";
        });
        await persist();
        renderMain();
        return;
      }

      if (action === "remove-avatar") {
        state.data.profile.avatar = "";
        await persist();
        renderMain();
        return;
      }

      if (action === "delete-cv-item") {
        const cat = target.dataset.category;
        const id = target.dataset.id;
        if (state.data.profile.cv && Array.isArray(state.data.profile.cv[cat])) {
          state.data.profile.cv[cat] = state.data.profile.cv[cat].filter((item) => item.id !== id);
          await persist();
          renderMain();
        }
        return;
      }

      if (action === "export-csv") {
        Storage.exportCatalogCsv(state.data);
        toast("已导出 Excel 作品清册 (.csv)");
        return;
      }

      if (action === "export-json") {
        Storage.exportJsonBackup(state.data);
        toast("已导出完整档案备份 (.json)");
        return;
      }

      if (action === "reset-demo-data") {
        if (!window.confirm("确定要恢复为初始示例数据吗？")) return;
        state.data = await Storage.resetPortfolio();
        await persist();
        renderAll();
        return;
      }

      if (action === "close-modal") {
        state.modal = null;
        renderOverlays();
      }
    } catch (err) {
      console.error("Action error:", action, err);
      toast("操作失败：" + (err && err.message ? err.message : "请重试"));
    }
  });

  function openArtworkModal(artworkId) {
    if (artworkId) {
      const existing = state.data.artworks.find((a) => a.id === artworkId);
      if (!existing) return;
      state.modal = {
        type: "artwork",
        artworkId,
        draft: JSON.parse(JSON.stringify(existing))
      };
    } else {
      state.modal = {
        type: "artwork",
        artworkId: null,
        draft: {
          catalogNo: suggestCatalogNo(),
          title: "",
          titleEn: "",
          seriesId: (state.data.series[0] && state.data.series[0].id) || "",
          year: String(new Date().getFullYear()),
          medium: "",
          widthCm: "",
          heightCm: "",
          edition: "独版 (Unique)",
          status: "available",
          featured: true,
          isPublic: true,
          image: "",
          detailImages: [],
          note: "",
          privateArchive: { location: "", collector: "", valuation: "", notes: "" }
        }
      };
    }
    renderOverlays();
  }

  function stepLightbox(dir) {
    const ids = state.lightbox.listIds || [];
    if (ids.length < 2) return;
    const idx = ids.indexOf(state.lightbox.artworkId);
    const next = (idx + dir + ids.length) % ids.length;
    state.lightbox.artworkId = ids[next];
    state.lightbox.imageIndex = 0;
    state.lightbox.zoomed = false;
    renderOverlays();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.modal) {
        state.modal = null;
        renderOverlays();
      } else if (state.lightbox.open) {
        state.lightbox.open = false;
        state.lightbox.zoomed = false;
        renderOverlays();
      }
      return;
    }
    if (state.lightbox.open && !state.modal) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      }
    }
  });

  // PWA Install Prompt capture
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    renderHeader();
  });

  async function init() {
    // Immediate first render from embedded defaults
    state.data = JSON.parse(JSON.stringify(window.ATELIER_DEFAULT_DATA));
    const initialHash = (window.location.hash || "#home").replace("#", "");
    if (["home", "works", "about", "studio"].includes(initialHash)) {
      state.route = initialHash;
    }
    renderAll();

    // Register PWA Service Worker
    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Check if running on Vercel server backend
    state.serverStatus = await Server.checkServerStatus();

    if (state.serverStatus.available) {
      const savedKey = Server.getStoredKey();
      if (savedKey) {
        try {
          await Server.verifyKey(savedKey);
          state.editKey = savedKey;
          state.isEditorUnlocked = true;
          const privData = await Server.fetchPrivatePortfolio(savedKey);
          if (privData && privData.profile && Array.isArray(privData.artworks)) {
            state.data = privData;
          }
        } catch (err) {
          Server.clearKey();
          state.editKey = "";
          state.isEditorUnlocked = false;
        }
      }
      if (!state.isEditorUnlocked) {
        const pubData = await Server.fetchPublicPortfolio().catch(() => null);
        if (pubData && pubData.profile && Array.isArray(pubData.artworks)) {
          state.data = pubData;
        }
      }
      renderAll();
    } else {
      // Offline / local fallback
      state.isEditorUnlocked = true;
      const localData = await Storage.loadPortfolio();
      if (localData && localData.profile && Array.isArray(localData.artworks)) {
        state.data = localData;
      }
      renderAll();
    }
  }

  window.addEventListener("hashchange", () => {
    const hash = (window.location.hash || "#home").replace("#", "");
    if (["home", "works", "about", "studio"].includes(hash) && hash !== state.route) {
      navigate(hash);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
