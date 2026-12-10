/**
 * Atelier — Public Museum Gallery, About & CV, and Immersive Viewing Room
 */
(function () {
  const STATUS_META = {
    available: { label: "可收藏", en: "Available", cls: "status-available" },
    collected: { label: "已藏", en: "Collected", cls: "status-collected" },
    onview: { label: "展出中", en: "On View", cls: "status-onview" },
    private: { label: "艺术家自藏", en: "Artist's Collection", cls: "status-private" }
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function statusBadge(status) {
    const info = STATUS_META[status] || STATUS_META.available;
    return `<span class="status-badge ${info.cls}">${esc(info.label)}</span>`;
  }

  function formatDimensions(art) {
    const w = Number(art.widthCm);
    const h = Number(art.heightCm);
    if (w > 0 && h > 0) return `${w} × ${h} cm`;
    if (art.dimensionsText) return art.dimensionsText;
    return "尺寸未标注";
  }

  function getSeriesName(data, seriesId) {
    const found = (data.series || []).find((s) => s.id === seriesId);
    return found ? found.nameZh : "独立作品";
  }

  function publicArtworks(data) {
    return (data.artworks || []).filter((a) => a.isPublic !== false);
  }

  function getYearSpan(artworks) {
    const years = artworks
      .map((a) => parseInt(a.year, 10))
      .filter((y) => !isNaN(y));
    if (!years.length) return "—";
    const min = Math.min(...years);
    const max = Math.max(...years);
    return min === max ? `${max}` : `${min} — ${max}`;
  }

  /* ========================================================================
     1. Exhibition Home (精选展厅)
     ======================================================================== */
  function renderHome(state) {
    const { data } = state;
    const { profile, series } = data;
    const works = publicArtworks(data);
    const featuredWorks = works.filter((w) => w.featured);
    const showcaseList = featuredWorks.length ? featuredWorks : works;
    const heroArt = showcaseList[0] || works[0] || null;
    const selectedGrid = showcaseList.slice(0, 6);

    const heroHtml = heroArt
      ? `
        <div class="hero-artwork-stage" data-action="open-lightbox" data-id="${esc(heroArt.id)}">
          <div class="hero-artwork-frame">
            <img src="${esc(heroArt.image)}" alt="${esc(heroArt.title)}" loading="eager" />
          </div>
          <div class="hero-placard">
            <span class="hero-placard-title">${esc(heroArt.title)}</span>
            <span class="hero-placard-meta">${esc(heroArt.year)} · ${esc(formatDimensions(heroArt))}</span>
          </div>
        </div>
      `
      : `
        <div class="empty-state">
          <h3>展厅尚未收录公开作品</h3>
          <p>进入右上角「工作室」即可上传第一件作品。</p>
        </div>
      `;

    const seriesCardsHtml = (series || [])
      .map((s, idx) => {
        const count = works.filter((w) => w.seriesId === s.id).length;
        return `
          <button type="button" class="series-card" data-action="filter-series" data-series="${esc(s.id)}">
            <div class="series-card-top">
              <span>SERIES ${String(idx + 1).padStart(2, "0")}</span>
              <span>${count} 件作品</span>
            </div>
            <h3 class="series-card-title">${esc(s.nameZh)}</h3>
            ${s.nameEn ? `<div class="series-card-en">${esc(s.nameEn)}</div>` : ""}
            <p class="series-card-desc">${esc(s.description || "")}</p>
          </button>
        `;
      })
      .join("");

    const selectedCardsHtml = selectedGrid.length
      ? `<div class="gallery-masonry">${selectedGrid.map((art) => renderArtworkCard(art, data)).join("")}</div>`
      : `<div class="empty-state"><h3>暂无精选作品</h3><p>在工作室中勾选「设为精选」，作品将陈列于此。</p></div>`;

    const statementExcerpt =
      (profile.statement && profile.statement[0]) ||
      profile.heroQuote ||
      "";

    return `
      <section class="hero-exhibition">
        <div class="container">
          <div class="hero-grid">
            <div class="hero-copy">
              <div class="hero-subtitle">${esc(profile.heroEyebrow || "CONTEMPORARY ART ARCHIVE")}</div>
              <h1 class="hero-title">${esc(profile.nameZh)}<br><span style="font-size:0.54em;letter-spacing:0.18em;color:var(--ink-muted);">${esc(profile.nameEn || "")}</span></h1>
              <p class="hero-quote">${esc(profile.heroQuote || profile.tagline || "")}</p>
              <div class="hero-actions">
                <button type="button" class="btn btn-primary" data-action="navigate" data-route="works">浏览全部作品</button>
                <button type="button" class="btn btn-secondary" data-action="navigate" data-route="about">艺术家自述与履历</button>
              </div>
              <div class="hero-meta-strip">
                <div>
                  <span class="hero-stat-value">${works.length}</span>
                  <span class="hero-stat-label">公开收录作品</span>
                </div>
                <div>
                  <span class="hero-stat-value">${(series || []).length}</span>
                  <span class="hero-stat-label">创作系列</span>
                </div>
                <div>
                  <span class="hero-stat-value">${esc(getYearSpan(works))}</span>
                  <span class="hero-stat-label">创作年份跨度</span>
                </div>
              </div>
            </div>
            ${heroHtml}
          </div>
        </div>
      </section>

      <section class="section-block">
        <div class="container">
          <div class="section-header-row">
            <div>
              <span class="section-eyebrow">SELECTED WORKS</span>
              <h2 class="section-title">精选陈列</h2>
            </div>
            <button type="button" class="text-link" data-action="navigate" data-route="works">
              查看完整目录 (${works.length}) →
            </button>
          </div>
          ${selectedCardsHtml}
        </div>
      </section>

      ${
        series && series.length
          ? `
        <section class="section-block">
          <div class="container">
            <div class="section-header-row">
              <div>
                <span class="section-eyebrow">COLLECTIONS & SERIES</span>
                <h2 class="section-title">创作系列</h2>
              </div>
            </div>
            <div class="series-grid">${seriesCardsHtml}</div>
          </div>
        </section>
      `
          : ""
      }

      ${
        statementExcerpt
          ? `
        <section class="statement-interlude">
          <div class="container-narrow">
            <span class="section-eyebrow">ARTIST STATEMENT</span>
            <p class="statement-excerpt">“${esc(statementExcerpt)}”</p>
            <div class="statement-sig">— ${esc(profile.nameZh)} · ${esc(profile.studioCity || "")}</div>
            <button type="button" class="text-link" data-action="navigate" data-route="about">阅读完整个人简介与参展履历 →</button>
          </div>
        </section>
      `
          : ""
      }
    `;
  }

  function renderArtworkCard(art, data) {
    const showNo = data.settings && data.settings.showCatalogNumbers !== false && art.catalogNo;
    return `
      <article class="artwork-card" data-action="open-lightbox" data-id="${esc(art.id)}">
        <div class="artwork-canvas-wrap">
          <img src="${esc(art.image)}" alt="${esc(art.title)}" loading="lazy" />
          <span class="artwork-hover-cue">进入看图室</span>
        </div>
        <div class="artwork-placard">
          <div class="artwork-placard-head">
            <h3 class="artwork-title">${esc(art.title)}</h3>
            <span class="artwork-year">${esc(art.year)}</span>
          </div>
          <div class="artwork-specs">${esc(art.medium || "")}${art.medium ? " · " : ""}${esc(formatDimensions(art))}</div>
          <div class="artwork-foot">
            ${statusBadge(art.status)}
            ${showNo ? `<span class="artwork-catalog-no">${esc(art.catalogNo)}</span>` : ""}
          </div>
        </div>
      </article>
    `;
  }

  /* ========================================================================
     2. Works Gallery & Catalogue Index (全部作品)
     ======================================================================== */
  function getFilteredPublicWorks(state) {
    const { data, filters } = state;
    let list = publicArtworks(data).slice();

    if (filters.series && filters.series !== "all") {
      list = list.filter((w) => w.seriesId === filters.series);
    }
    if (filters.status && filters.status !== "all") {
      list = list.filter((w) => w.status === filters.status);
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter((w) => {
        const hay = [w.title, w.titleEn, w.medium, w.year, w.catalogNo, w.note, getSeriesName(data, w.seriesId)]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    if (filters.sort === "year-desc") {
      list.sort((a, b) => (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0));
    } else if (filters.sort === "year-asc") {
      list.sort((a, b) => (parseInt(a.year, 10) || 0) - (parseInt(b.year, 10) || 0));
    } else if (filters.sort === "catalog") {
      list.sort((a, b) => String(a.catalogNo || "").localeCompare(String(b.catalogNo || "")));
    }

    return list;
  }

  function renderWorks(state) {
    const { data, filters } = state;
    const allPublic = publicArtworks(data);
    const filtered = getFilteredPublicWorks(state);

    const seriesTabs = [
      `<button type="button" class="filter-pill ${filters.series === "all" ? "active" : ""}" data-action="set-filter-series" data-value="all">全部 (${allPublic.length})</button>`
    ]
      .concat(
        (data.series || []).map((s) => {
          const count = allPublic.filter((w) => w.seriesId === s.id).length;
          return `<button type="button" class="filter-pill ${filters.series === s.id ? "active" : ""}" data-action="set-filter-series" data-value="${esc(s.id)}">${esc(s.nameZh)} (${count})</button>`;
        })
      )
      .join("");

    const activeSeriesObj = (data.series || []).find((s) => s.id === filters.series);

    let contentHtml = "";
    if (!filtered.length) {
      contentHtml = `
        <div class="empty-state">
          <h3>没有符合筛选条件的作品</h3>
          <p>尝试切换系列、清空搜索词，或进入工作室添加新作品。</p>
          <button type="button" class="btn btn-secondary btn-sm" style="margin-top:14px;" data-action="reset-works-filters">重置筛选</button>
        </div>
      `;
    } else if (filters.viewMode === "list") {
      const rows = filtered
        .map(
          (art) => `
          <tr data-action="open-lightbox" data-id="${esc(art.id)}">
            <td>
              <div class="catalogue-thumb">
                <img src="${esc(art.image)}" alt="${esc(art.title)}" loading="lazy" />
              </div>
            </td>
            <td style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);">${esc(art.catalogNo || "—")}</td>
            <td>
              <div style="font-family:var(--font-serif);font-size:15.5px;">${esc(art.title)}</div>
              ${art.titleEn ? `<div style="font-size:12px;color:var(--ink-muted);font-style:italic;">${esc(art.titleEn)}</div>` : ""}
            </td>
            <td>${esc(getSeriesName(data, art.seriesId))}</td>
            <td style="font-variant-numeric:tabular-nums;">${esc(art.year)}</td>
            <td style="color:var(--ink-secondary);">${esc(art.medium || "—")}</td>
            <td style="font-variant-numeric:tabular-nums;white-space:nowrap;">${esc(formatDimensions(art))}</td>
            <td>${statusBadge(art.status)}</td>
          </tr>
        `
        )
        .join("");

      contentHtml = `
        <div class="catalogue-table-wrap">
          <table class="catalogue-table">
            <thead>
              <tr>
                <th>缩略图</th>
                <th>档案编号</th>
                <th>作品名称</th>
                <th>系列</th>
                <th>年份</th>
                <th>媒介材质</th>
                <th>尺寸</th>
                <th>收藏状态</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    } else {
      contentHtml = `<div class="gallery-masonry">${filtered.map((art) => renderArtworkCard(art, data)).join("")}</div>`;
    }

    return `
      <section class="page-header">
        <div class="container">
          <span class="section-eyebrow">CATALOGUE RAISONNÉ · WORKS</span>
          <h1 class="page-title">${activeSeriesObj ? esc(activeSeriesObj.nameZh) : "全部作品"}</h1>
          <p class="page-desc">${
            activeSeriesObj
              ? esc(activeSeriesObj.description || `${activeSeriesObj.nameEn || ""} · ${activeSeriesObj.years || ""}`)
              : "收录各时期绘画、纸本、版画与平面视觉作品。点击任意作品可进入高清单图赏析与展墙比例预览。"
          }</p>
        </div>
      </section>

      <section style="padding-bottom: 88px;">
        <div class="container">
          <div class="works-toolbar">
            <div class="series-tabs">${seriesTabs}</div>
            <div class="toolbar-controls">
              <div class="toolbar-left">
                <div class="search-input-wrap">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                  <input type="text" class="input-minimal" id="works-search-input" placeholder="搜索作品名、媒介、年份、编号…" value="${esc(filters.query || "")}" />
                </div>
                <select class="select-minimal" id="works-status-select" aria-label="按状态筛选">
                  <option value="all" ${filters.status === "all" ? "selected" : ""}>全部状态</option>
                  <option value="available" ${filters.status === "available" ? "selected" : ""}>可收藏</option>
                  <option value="onview" ${filters.status === "onview" ? "selected" : ""}>展出中</option>
                  <option value="collected" ${filters.status === "collected" ? "selected" : ""}>已藏</option>
                  <option value="private" ${filters.status === "private" ? "selected" : ""}>艺术家自藏</option>
                </select>
                <select class="select-minimal" id="works-sort-select" aria-label="排序方式">
                  <option value="curated" ${filters.sort === "curated" ? "selected" : ""}>策展默认顺序</option>
                  <option value="year-desc" ${filters.sort === "year-desc" ? "selected" : ""}>年份从新到旧</option>
                  <option value="year-asc" ${filters.sort === "year-asc" ? "selected" : ""}>年份从旧到新</option>
                  <option value="catalog" ${filters.sort === "catalog" ? "selected" : ""}>按档案编号</option>
                </select>
              </div>
              <div class="toolbar-right">
                <span style="font-size:12.5px;color:var(--ink-muted);">共 ${filtered.length} 件</span>
                <div class="view-switcher">
                  <button type="button" class="view-switch-btn ${filters.viewMode === "grid" ? "active" : ""}" data-action="set-view-mode" data-value="grid">画廊视图</button>
                  <button type="button" class="view-switch-btn ${filters.viewMode === "list" ? "active" : ""}" data-action="set-view-mode" data-value="list">目录索引</button>
                </div>
              </div>
            </div>
          </div>
          ${contentHtml}
        </div>
      </section>
    `;
  }

  /* ========================================================================
     3. About & CV Page (艺术家简介与履历)
     ======================================================================== */
  function renderAbout(state) {
    const { profile } = state.data;
    const cv = profile.cv || {};
    const contact = profile.contact || {};

    const portraitHtml = profile.avatar
      ? `<img src="${esc(profile.avatar)}" alt="${esc(profile.nameZh)}" />`
      : `
        <div class="portrait-monogram">
          <span class="portrait-monogram-glyph">${esc((profile.nameZh || "艺").slice(0, 1))}</span>
          <span style="font-size:11.5px;letter-spacing:0.2em;">${esc(profile.nameEn || "ARTIST")}</span>
        </div>
      `;

    const bioHtml = (profile.bio || [])
      .filter((p) => p && p.trim())
      .map((p) => `<p>${esc(p)}</p>`)
      .join("");

    const statementHtml = (profile.statement || [])
      .filter((p) => p && p.trim())
      .map((p) => `<p>${esc(p)}</p>`)
      .join("");

    const cvSections = [
      { key: "soloExhibitions", zh: "个展", en: "Solo Exhibitions" },
      { key: "groupExhibitions", zh: "群展与艺博会", en: "Group Exhibitions & Fairs" },
      { key: "education", zh: "教育背景", en: "Education" },
      { key: "awards", zh: "获奖与驻留", en: "Awards & Residencies" },
      { key: "collections", zh: "机构与私人收藏", en: "Collections" }
    ];

    const cvHtml = cvSections
      .map((sec) => {
        const items = cv[sec.key] || [];
        if (!items.length) return "";
        return `
          <div class="cv-grid">
            <div>
              <h3 class="cv-category-label">${sec.zh}<span class="cv-category-en">${sec.en}</span></h3>
            </div>
            <ul class="cv-list">
              ${items
                .map(
                  (item) => `
                  <li class="cv-item">
                    <span class="cv-year">${esc(item.year)}</span>
                    <div>
                      <div class="cv-title">${esc(item.title)}</div>
                      ${item.venue ? `<div class="cv-venue">${esc(item.venue)}</div>` : ""}
                    </div>
                  </li>
                `
                )
                .join("")}
            </ul>
          </div>
        `;
      })
      .join("");

    const contactCards = [];
    if (contact.email) {
      contactCards.push(`
        <div class="contact-card">
          <span class="contact-label">Email 邮箱</span>
          <a class="contact-value" href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>
          <button type="button" class="text-link" style="align-self:flex-start;margin-top:8px;font-size:12px;" data-action="copy-text" data-text="${esc(contact.email)}">复制邮箱</button>
        </div>
      `);
    }
    if (contact.wechat) {
      contactCards.push(`
        <div class="contact-card">
          <span class="contact-label">WeChat 微信</span>
          <span class="contact-value">${esc(contact.wechat)}</span>
          <button type="button" class="text-link" style="align-self:flex-start;margin-top:8px;font-size:12px;" data-action="copy-text" data-text="${esc(contact.wechat)}">复制微信号</button>
        </div>
      `);
    }
    if (contact.xiaohongshu) {
      contactCards.push(`
        <div class="contact-card">
          <span class="contact-label">小红书 / RedNote</span>
          <span class="contact-value">${esc(contact.xiaohongshu)}</span>
          <button type="button" class="text-link" style="align-self:flex-start;margin-top:8px;font-size:12px;" data-action="copy-text" data-text="${esc(contact.xiaohongshu)}">复制账号</button>
        </div>
      `);
    }
    if (contact.instagram) {
      contactCards.push(`
        <div class="contact-card">
          <span class="contact-label">Instagram</span>
          <span class="contact-value">${esc(contact.instagram)}</span>
          <button type="button" class="text-link" style="align-self:flex-start;margin-top:8px;font-size:12px;" data-action="copy-text" data-text="${esc(contact.instagram)}">复制账号</button>
        </div>
      `);
    }
    if (contact.website) {
      contactCards.push(`
        <div class="contact-card">
          <span class="contact-label">Website 网站</span>
          <a class="contact-value" href="${esc(contact.website)}" target="_blank" rel="noopener">${esc(contact.website)}</a>
        </div>
      `);
    }

    return `
      <div class="container">
        <section class="about-hero">
          <div>
            <div class="portrait-frame">${portraitHtml}</div>
            <div class="portrait-caption">${esc(profile.nameZh)}${profile.studioCity ? ` · ${esc(profile.studioCity)}` : ""}</div>
          </div>
          <div>
            <span class="section-eyebrow">ARTIST BIOGRAPHY</span>
            <h1 class="about-name-zh">${esc(profile.nameZh)}</h1>
            ${profile.nameEn ? `<div class="about-name-en">${esc(profile.nameEn)}</div>` : ""}
            <div class="about-meta-line">
              ${profile.birthYear ? `<span>生于 ${esc(profile.birthYear)}</span>` : ""}
              ${profile.studioCity ? `<span>工作生活于 ${esc(profile.studioCity)}</span>` : ""}
              ${profile.tagline ? `<span>${esc(profile.tagline)}</span>` : ""}
            </div>
            <div class="about-bio">${bioHtml || "<p>尚未填写个人简介，请在工作室中编辑。</p>"}</div>
            <div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-action="print-page">打印 / 另存为 PDF 简历</button>
              <button type="button" class="btn btn-primary btn-sm" data-action="open-inquiry">联系与收藏咨询</button>
            </div>
          </div>
        </section>

        ${
          statementHtml
            ? `
          <section class="section-block">
            <span class="section-eyebrow">ARTIST STATEMENT</span>
            <h2 class="section-title">艺术自述</h2>
            <div class="statement-box">${statementHtml}</div>
          </section>
        `
            : ""
        }

        <section class="section-block">
          <span class="section-eyebrow">CURRICULUM VITAE</span>
          <h2 class="section-title" style="margin-bottom:12px;">展览与艺术履历</h2>
          ${cvHtml || `<p style="color:var(--ink-muted);">暂无履历记录，可在「工作室 -> 个人资料与履历」中添加。</p>`}
        </section>

        <section class="section-block">
          <span class="section-eyebrow">CONTACT & INQUIRIES</span>
          <h2 class="section-title" style="margin-bottom:10px;">联系艺术家</h2>
          ${contact.studioNote ? `<p style="color:var(--ink-secondary);margin:0 0 28px;max-width:640px;">${esc(contact.studioNote)}</p>` : ""}
          <div class="contact-grid">${contactCards.join("") || `<p style="color:var(--ink-muted);">尚未填写联系方式。</p>`}</div>
        </section>
      </div>
    `;
  }

  /* ========================================================================
     4. Immersive Viewing Room Lightbox (看图室 + 展墙实景预览)
     ======================================================================== */
  function renderLightbox(state) {
    const { lightbox, data, visitorMode } = state;
    if (!lightbox.open || !lightbox.artworkId) return "";

    const list = lightbox.listIds && lightbox.listIds.length
      ? lightbox.listIds.map((id) => data.artworks.find((a) => a.id === id)).filter(Boolean)
      : publicArtworks(data);

    const idx = list.findIndex((a) => a.id === lightbox.artworkId);
    const art = list[idx] || data.artworks.find((a) => a.id === lightbox.artworkId);
    if (!art) return "";

    const images = [{ src: art.image, caption: "原画主图" }].concat(
      (art.detailImages || []).map((d, i) => ({
        src: typeof d === "string" ? d : d.src,
        caption: (typeof d === "object" && d.caption) || `细节图 ${i + 1}`
      }))
    );
    const activeImg = images[lightbox.imageIndex] || images[0];

    // Calculate physical wall proportions relative to a 180cm wide museum bench (45% of wall width => 400cm total wall width)
    const wCm = Math.max(15, Math.min(280, Number(art.widthCm) || 80));
    const hCm = Math.max(15, Math.min(220, Number(art.heightCm) || 100));
    const wallWidthCm = 400; // 4 meter gallery wall
    const wallHeightCm = 250; // 2.5 meter gallery wall
    let widthPct = (wCm / wallWidthCm) * 100;
    let heightPct = (hCm / wallHeightCm) * 100;
    // Clamp nicely inside simulated wall above the bench
    const maxW = 62;
    const maxH = 56;
    if (widthPct > maxW || heightPct > maxH) {
      const scale = Math.min(maxW / widthPct, maxH / heightPct);
      widthPct *= scale;
      heightPct *= scale;
    }

    const stageContent =
      lightbox.mode === "wall"
        ? `
          <div class="wall-simulator">
            <div class="wall-spotlight"></div>
            <div class="wall-mounted-art" style="width:${widthPct.toFixed(1)}%;height:${heightPct.toFixed(1)}%;">
              <img src="${esc(art.image)}" alt="${esc(art.title)}" />
            </div>
            <div class="wall-bench">
              <div class="wall-bench-top"></div>
              <div class="wall-bench-legs">
                <div class="wall-bench-leg"></div>
                <div class="wall-bench-leg"></div>
              </div>
            </div>
            <span class="wall-scale-caption">等比例展墙预览 · 作品 ${esc(formatDimensions(art))} · 参照展凳 180 cm</span>
          </div>
        `
        : `
          <div class="lightbox-image-container ${lightbox.zoomed ? "zoomed" : ""}" id="lightbox-zoom-container" data-action="toggle-zoom">
            <img id="lightbox-main-img" src="${esc(activeImg.src)}" alt="${esc(art.title)}" style="${lightbox.zoomed ? "transform:scale(2);" : ""}" />
          </div>
          ${
            images.length > 1
              ? `
            <div class="lightbox-detail-strip">
              ${images
                .map(
                  (img, i) => `
                  <button type="button" class="detail-thumb-btn ${i === lightbox.imageIndex ? "active" : ""}" data-action="lightbox-select-img" data-index="${i}" title="${esc(img.caption)}">
                    <img src="${esc(img.src)}" alt="${esc(img.caption)}" />
                  </button>
                `
                )
                .join("")}
            </div>
          `
              : `<div style="margin-top:12px;font-size:12px;color:var(--ink-muted);letter-spacing:0.06em;">点击画面可放大检视笔触与材质肌理</div>`
          }
        `;

    return `
      <div class="lightbox-backdrop ${lightbox.darkroom ? "darkroom" : ""}" role="dialog" aria-modal="true">
        <div class="lightbox-topbar">
          <div style="display:flex;align-items:center;gap:14px;">
            <span style="font-family:var(--font-mono);font-size:12px;opacity:0.7;">${idx >= 0 ? `${idx + 1} / ${list.length}` : ""}</span>
            <span style="font-family:var(--font-serif);font-size:15px;">${esc(art.title)}</span>
          </div>
          <div class="lightbox-controls">
            <button type="button" class="lightbox-mode-btn ${lightbox.mode === "inspect" ? "active" : ""}" data-action="lightbox-mode" data-mode="inspect">原画赏析</button>
            <button type="button" class="lightbox-mode-btn ${lightbox.mode === "wall" ? "active" : ""}" data-action="lightbox-mode" data-mode="wall">展墙实景</button>
            <button type="button" class="lightbox-mode-btn ${lightbox.darkroom ? "active" : ""}" data-action="lightbox-darkroom">${lightbox.darkroom ? "浅色展墙" : "暗室看图"}</button>
            <button type="button" class="btn-icon" style="color:inherit;margin-left:6px;" data-action="close-lightbox" title="关闭 (Esc)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>

        <div class="lightbox-body">
          <div class="lightbox-stage">
            ${
              list.length > 1
                ? `
              <button type="button" class="lightbox-nav-arrow lightbox-nav-prev" data-action="lightbox-step" data-dir="-1" title="上一件 (←)">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              <button type="button" class="lightbox-nav-arrow lightbox-nav-next" data-action="lightbox-step" data-dir="1" title="下一件 (→)">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            `
                : ""
            }
            ${stageContent}
          </div>

          <aside class="lightbox-sidebar">
            <div>
              ${art.catalogNo ? `<div style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);margin-bottom:6px;">${esc(art.catalogNo)}</div>` : ""}
              <h2 class="lightbox-title">${esc(art.title)}</h2>
              ${art.titleEn ? `<div class="lightbox-title-en">${esc(art.titleEn)}</div>` : ""}
              <div style="margin-top:14px;">${statusBadge(art.status)}</div>
            </div>

            <div class="placard-meta-grid">
              <span class="placard-label">创作年份</span>
              <span>${esc(art.year || "—")}</span>
              <span class="placard-label">媒介材质</span>
              <span>${esc(art.medium || "—")}</span>
              <span class="placard-label">作品尺寸</span>
              <span>${esc(formatDimensions(art))}</span>
              <span class="placard-label">所属系列</span>
              <span>${esc(getSeriesName(data, art.seriesId))}</span>
              <span class="placard-label">版数说明</span>
              <span>${esc(art.edition || "独版 (Unique)")}</span>
            </div>

            ${
              art.note
                ? `
              <div>
                <div class="placard-label" style="margin-bottom:8px;">创作手记</div>
                <p class="lightbox-note">${esc(art.note)}</p>
              </div>
            `
                : ""
            }

            <div class="lightbox-sidebar-actions">
              <button type="button" class="btn btn-primary" data-action="open-inquiry" data-artwork-id="${esc(art.id)}">
                收藏咨询 / 联系艺术家
              </button>
              ${
                state.isEditorUnlocked
                  ? `<button type="button" class="btn btn-secondary" data-action="edit-artwork-from-lightbox" data-id="${esc(art.id)}">在工作室中编辑此作品</button>`
                  : ""
              }
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  window.AtelierGallery = {
    STATUS_META,
    esc,
    statusBadge,
    formatDimensions,
    getSeriesName,
    publicArtworks,
    getFilteredPublicWorks,
    renderHome,
    renderWorks,
    renderAbout,
    renderLightbox
  };
})();
