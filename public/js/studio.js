/**
 * Atelier PWA — Secret-Key Studio CMS, Interview QR Share Card & PDF Catalog Generator
 */
(function () {
  const { esc, formatDimensions, getSeriesName, publicArtworks } = window.AtelierGallery;

  const CV_CATEGORIES = [
    { key: "soloExhibitions", label: "个展 (Solo Exhibitions)" },
    { key: "groupExhibitions", label: "群展与艺博会 (Group Exhibitions)" },
    { key: "education", label: "教育背景 (Education)" },
    { key: "awards", label: "获奖与驻留 (Awards & Residencies)" },
    { key: "collections", label: "机构与私人收藏 (Collections)" }
  ];

  function renderStudio(state) {
    // Require secret key unlock whenever server backend is active
    if (state.serverStatus.available && !state.isEditorUnlocked) {
      return renderSecretKeyGate(state);
    }

    const { studioTab } = state;
    const statusPill = state.serverStatus.available
      ? `<div class="cloud-pill online">密钥已验证 · 云端实时同步${state.cloudSyncing ? "（同步中…）" : ""}</div>`
      : `<div class="cloud-pill local">本地预览模式（部署到 Vercel 后自动开启密钥保护与云端同步）</div>`;

    return `
      <div class="container studio-shell">
        <div class="studio-banner">
          <div>
            ${statusPill}
            <h1 class="page-title" style="font-size:28px;margin-bottom:4px;">艺术家工作室后台</h1>
            <p class="page-desc">${
              state.serverStatus.available
                ? "你的每次上传和编辑都会立即同步到线上作品集；无密钥的访客和面试官只能看到纯净展厅。"
                : "上传作品、编辑个人简介与展览履历，支持一键生成面试 PDF 作品集。"
            }</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-primary" data-action="open-artwork-modal">+ 上传新作品</button>
            <button type="button" class="btn btn-secondary" data-action="studio-tab" data-tab="share">面试分享 / 二维码</button>
            <button type="button" class="btn btn-secondary" data-action="print-interview-catalog">导出面试 PDF 画册</button>
            ${
              state.serverStatus.available
                ? `<button type="button" class="btn btn-ghost btn-sm" data-action="lock-studio">锁定退出</button>`
                : ""
            }
          </div>
        </div>

        <div class="studio-tabs" role="tablist">
          <button type="button" class="studio-tab ${studioTab === "artworks" ? "active" : ""}" data-action="studio-tab" data-tab="artworks">作品档案库</button>
          <button type="button" class="studio-tab ${studioTab === "series" ? "active" : ""}" data-action="studio-tab" data-tab="series">作品系列</button>
          <button type="button" class="studio-tab ${studioTab === "profile" ? "active" : ""}" data-action="studio-tab" data-tab="profile">个人简介与履历</button>
          <button type="button" class="studio-tab ${studioTab === "share" ? "active" : ""}" data-action="studio-tab" data-tab="share">面试分享、PWA 安装与备份</button>
        </div>

        ${studioTab === "artworks" ? renderArtworksTab(state) : ""}
        ${studioTab === "series" ? renderSeriesTab(state) : ""}
        ${studioTab === "profile" ? renderProfileTab(state) : ""}
        ${studioTab === "share" ? renderShareTab(state) : ""}
      </div>
    `;
  }

  function renderSecretKeyGate(state) {
    const profile = state.data.profile || {};
    const notConfiguredHint = !state.serverStatus.configured
      ? `<div style="padding:12px 14px;background:var(--danger-bg);color:var(--danger-fg);font-size:13px;margin-bottom:16px;">服务端尚未完成 <code>ATELIER_EDIT_KEY</code> 或云存储环境变量配置。</div>`
      : "";

    return `
      <div class="container">
        <div class="cloud-login-card">
          <span class="section-eyebrow">PRIVATE STUDIO ACCESS</span>
          <h1 class="page-title" style="font-size:26px;margin-bottom:8px;">输入编辑密钥</h1>
          <p class="page-desc" style="margin-bottom:22px;">此区域仅限持有专属密钥的艺术家本人编辑 ${esc(profile.nameZh || "")} 的作品与简介。访客与面试官无需密钥即可浏览展厅。</p>
          ${notConfiguredHint}
          <form id="secret-key-form" style="display:flex;flex-direction:column;gap:16px;">
            <div class="form-field">
              <label class="form-label" for="studio-secret-key">专属编辑密钥</label>
              <input id="studio-secret-key" name="secretKey" type="password" class="form-input" required placeholder="输入你的编辑密钥" autocomplete="current-password" autofocus />
            </div>
            <label class="checkbox-row">
              <input type="checkbox" name="rememberKey" checked />
              <span>在这台设备上记住密钥（下次进入免输）</span>
            </label>
            <button type="submit" class="btn btn-primary" style="width:100%;margin-top:4px;">解锁进入工作室</button>
          </form>
          <div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--border-hairline);">
            <button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-route="home">← 返回作品展厅</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     Tab 1: Artwork Archive Manager
     ======================================================================== */
  function renderArtworksTab(state) {
    const { data, studioFilters } = state;
    const all = data.artworks || [];
    const publicCount = all.filter((a) => a.isPublic !== false).length;
    const privateOnlyCount = all.length - publicCount;
    const availableCount = all.filter((a) => a.status === "available").length;
    const collectedCount = all.filter((a) => a.status === "collected").length;

    let list = all.slice();
    if (studioFilters.visibility === "public") {
      list = list.filter((a) => a.isPublic !== false);
    } else if (studioFilters.visibility === "private") {
      list = list.filter((a) => a.isPublic === false);
    }
    if (studioFilters.status && studioFilters.status !== "all") {
      list = list.filter((a) => a.status === studioFilters.status);
    }
    if (studioFilters.query && studioFilters.query.trim()) {
      const q = studioFilters.query.trim().toLowerCase();
      list = list.filter((a) => {
        const priv = a.privateArchive || {};
        const hay = [
          a.title, a.titleEn, a.catalogNo, a.year, a.medium,
          priv.location, priv.collector, priv.notes, getSeriesName(data, a.seriesId)
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    const rowsHtml = list
      .map((art) => {
        const realIdx = all.findIndex((x) => x.id === art.id);
        const priv = art.privateArchive || {};
        const privSummary = [
          priv.location ? `存放：${priv.location}` : "",
          priv.collector ? `藏家/去向：${priv.collector}` : "",
          priv.valuation ? `记录：${priv.valuation}` : ""
        ]
          .filter(Boolean)
          .join(" · ");

        return `
          <tr class="${art.isPublic === false ? "archive-row-private" : ""}">
            <td>
              <div class="catalogue-thumb" style="cursor:pointer;" data-action="open-lightbox" data-id="${esc(art.id)}" title="预览作品">
                <img src="${esc(art.image)}" alt="${esc(art.title)}" />
              </div>
            </td>
            <td>
              <div style="font-family:var(--font-serif);font-size:15.5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>${esc(art.title)}</span>
                ${art.isPublic === false ? `<span class="private-tag">仅私人归档</span>` : ""}
              </div>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">
                ${esc(art.catalogNo || "无编号")} · ${esc(art.year)} · ${esc(getSeriesName(data, art.seriesId))} · ${esc(formatDimensions(art))}
              </div>
              ${privSummary ? `<div class="archive-private-note">加密档案记录：${esc(privSummary)}</div>` : ""}
            </td>
            <td>
              <select class="select-minimal" style="height:32px;font-size:12.5px;" data-action="quick-status" data-id="${esc(art.id)}">
                <option value="available" ${art.status === "available" ? "selected" : ""}>可收藏</option>
                <option value="onview" ${art.status === "onview" ? "selected" : ""}>展出中</option>
                <option value="collected" ${art.status === "collected" ? "selected" : ""}>已藏</option>
                <option value="private" ${art.status === "private" ? "selected" : ""}>艺术家自藏</option>
              </select>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:4px;">
                <button type="button" class="btn-icon" data-action="toggle-featured" data-id="${esc(art.id)}" title="${art.featured ? "取消精选" : "设为展厅精选"}">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="${art.featured ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
                <button type="button" class="btn-icon" data-action="toggle-public" data-id="${esc(art.id)}" title="${art.isPublic === false ? "设为公开展示" : "转为仅私人归档"}">
                  ${
                    art.isPublic === false
                      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M1 1l22 22"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/></svg>`
                      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
                  }
                </button>
                <button type="button" class="btn-icon" data-action="move-artwork" data-id="${esc(art.id)}" data-dir="-1" ${realIdx <= 0 ? "disabled style='opacity:0.3;cursor:default;'" : ""} title="向前调整顺序">↑</button>
                <button type="button" class="btn-icon" data-action="move-artwork" data-id="${esc(art.id)}" data-dir="1" ${realIdx >= all.length - 1 ? "disabled style='opacity:0.3;cursor:default;'" : ""} title="向后调整顺序">↓</button>
              </div>
            </td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-action="open-artwork-modal" data-id="${esc(art.id)}">编辑</button>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-fg);" data-action="delete-artwork" data-id="${esc(art.id)}">删除</button>
            </td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="stats-row">
        <div class="stat-card">
          <span class="stat-card-num">${all.length}</span>
          <span class="stat-card-label">归档作品总数</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-num">${publicCount}</span>
          <span class="stat-card-label">面试官/访客可见</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-num">${privateOnlyCount}</span>
          <span class="stat-card-label">仅私人归档</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-num">${availableCount}</span>
          <span class="stat-card-label">可收藏</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-num">${collectedCount}</span>
          <span class="stat-card-label">已被收藏</span>
        </div>
      </div>

      <div class="studio-card" style="padding:20px 24px;">
        <div class="toolbar-controls" style="margin-bottom:18px;">
          <div class="toolbar-left">
            <div class="search-input-wrap">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="text" class="input-minimal" id="studio-search-input" placeholder="搜索作品名、编号、存放位置、藏家…" value="${esc(studioFilters.query || "")}" />
            </div>
            <select class="select-minimal" id="studio-visibility-select">
              <option value="all" ${studioFilters.visibility === "all" ? "selected" : ""}>全部可见性</option>
              <option value="public" ${studioFilters.visibility === "public" ? "selected" : ""}>仅对外公开</option>
              <option value="private" ${studioFilters.visibility === "private" ? "selected" : ""}>仅私人归档</option>
            </select>
            <select class="select-minimal" id="studio-status-select">
              <option value="all" ${studioFilters.status === "all" ? "selected" : ""}>全部状态</option>
              <option value="available" ${studioFilters.status === "available" ? "selected" : ""}>可收藏</option>
              <option value="onview" ${studioFilters.status === "onview" ? "selected" : ""}>展出中</option>
              <option value="collected" ${studioFilters.status === "collected" ? "selected" : ""}>已藏</option>
              <option value="private" ${studioFilters.status === "private" ? "selected" : ""}>艺术家自藏</option>
            </select>
          </div>
          <div class="toolbar-right">
            <button type="button" class="btn btn-primary btn-sm" data-action="open-artwork-modal">+ 上传新作品</button>
          </div>
        </div>

        ${
          list.length
            ? `
          <div class="catalogue-table-wrap">
            <table class="catalogue-table">
              <thead>
                <tr>
                  <th>作品</th>
                  <th>档案信息与加密私人记录</th>
                  <th>状态</th>
                  <th>精选 / 可见 / 排序</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `
            : `
          <div class="empty-state">
            <h3>暂无符合条件的作品</h3>
            <p>点击上方「+ 上传新作品」从手机相册或电脑中选图上传。</p>
          </div>
        `
        }
      </div>
    `;
  }

  /* ========================================================================
     Tab 2: Series / Collections Manager
     ======================================================================== */
  function renderSeriesTab(state) {
    const { series, artworks } = state.data;
    const listHtml = (series || [])
      .map((s) => {
        const count = (artworks || []).filter((a) => a.seriesId === s.id).length;
        return `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding:20px 0;border-bottom:1px solid var(--border-hairline);">
            <div>
              <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;">
                <strong style="font-family:var(--font-serif);font-size:18px;font-weight:500;">${esc(s.nameZh)}</strong>
                ${s.nameEn ? `<span style="font-family:var(--font-serif);font-style:italic;color:var(--ink-muted);">${esc(s.nameEn)}</span>` : ""}
                ${s.years ? `<span class="private-tag">${esc(s.years)}</span>` : ""}
                <span style="font-size:12.5px;color:var(--ink-muted);">${count} 件作品</span>
              </div>
              ${s.description ? `<p style="margin:6px 0 0;color:var(--ink-secondary);font-size:14px;">${esc(s.description)}</p>` : ""}
            </div>
            <div style="display:flex;gap:8px;flex-shrink:0;">
              <button type="button" class="btn btn-secondary btn-sm" data-action="open-series-modal" data-id="${esc(s.id)}">编辑</button>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-fg);" data-action="delete-series" data-id="${esc(s.id)}">删除</button>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="studio-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:14px;">
          <div>
            <h2 class="studio-card-title">作品系列管理</h2>
            <p class="studio-card-sub" style="margin-bottom:0;">按主题、媒介或创作阶段划分系列，面试官可在画廊中按系列筛选。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-series-modal">+ 新建系列</button>
        </div>
        ${listHtml || `<div class="empty-state" style="margin-top:20px;"><h3>尚未创建系列</h3><p>点击右上角新建第一个创作系列。</p></div>`}
      </div>
    `;
  }

  /* ========================================================================
     Tab 3: Artist Profile, Statement & CV Editor
     ======================================================================== */
  function renderProfileTab(state) {
    const { profile } = state.data;
    const contact = profile.contact || {};
    const cv = profile.cv || {};

    const cvEditorHtml = CV_CATEGORIES.map((cat) => {
      const items = cv[cat.key] || [];
      return `
        <div style="padding:22px 0;border-bottom:1px solid var(--border-hairline);">
          <div style="font-family:var(--font-serif);font-size:16px;margin-bottom:12px;">${cat.label}</div>
          ${
            items.length
              ? `
            <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
              ${items
                .map(
                  (item) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;background:var(--bg-wall);border:1px solid var(--border-hairline);">
                  <div style="font-size:13.5px;">
                    <span style="font-family:var(--font-mono);color:var(--ink-muted);margin-right:12px;">${esc(item.year)}</span>
                    <strong>${esc(item.title)}</strong>
                    ${item.venue ? `<span style="color:var(--ink-secondary);margin-left:8px;">· ${esc(item.venue)}</span>` : ""}
                  </div>
                  <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-fg);" data-action="delete-cv-item" data-category="${cat.key}" data-id="${esc(item.id)}">移除</button>
                </div>
              `
                )
                .join("")}
            </div>
          `
              : `<div style="font-size:13px;color:var(--ink-muted);margin-bottom:12px;">暂无条目</div>`
          }
          <form class="cv-add-form" data-category="${cat.key}">
            <input type="text" name="year" class="form-input" placeholder="年份 (如 2026)" required />
            <input type="text" name="title" class="form-input" placeholder="展览名称 / 学位 / 奖项" required />
            <input type="text" name="venue" class="form-input" placeholder="画廊 / 机构 / 城市（可选）" />
            <button type="submit" class="btn btn-secondary btn-sm">添加</button>
          </form>
        </div>
      `;
    }).join("");

    return `
      <form id="studio-profile-form" class="studio-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;">
          <h2 class="studio-card-title">艺术家基本信息与自述</h2>
          <span id="profile-autosave-status" style="font-size:12px;color:var(--status-available-fg);">修改后点击底部按钮同步到线上</span>
        </div>
        <p class="studio-card-sub">完善的个人简介、艺术自述与履历会自动呈现在「关于与履历」页及导出的面试 PDF 画册中。</p>

        <div class="form-grid">
          <div class="form-field full">
            <label class="form-label">艺术家肖像 / 工作室照片（可选）</label>
            <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">
              <div style="width:92px;height:116px;background:var(--bg-subtle);border:1px solid var(--border-hairline);overflow:hidden;display:flex;align-items:center;justify-content:center;">
                ${
                  profile.avatar
                    ? `<img id="profile-avatar-preview" src="${esc(profile.avatar)}" style="width:100%;height:100%;object-fit:cover;" />`
                    : `<span id="profile-avatar-placeholder" style="font-family:var(--font-serif);font-size:30px;color:var(--ink-muted);">${esc((profile.nameZh || "艺").slice(0, 1))}</span>`
                }
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <input type="file" id="profile-avatar-input" accept="image/*" style="display:none;" />
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-avatar">上传肖像照片</button>
                  ${profile.avatar ? `<button type="button" class="btn btn-ghost btn-sm" data-action="remove-avatar">恢复文字印章</button>` : ""}
                </div>
                <span class="form-hint">建议 3:4 竖图，手机相册或电脑均可直接选择。</span>
              </div>
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="prof-nameZh">艺术家姓名（中文）*</label>
            <input id="prof-nameZh" name="nameZh" class="form-input" value="${esc(profile.nameZh)}" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-nameEn">英文名 / 拼音</label>
            <input id="prof-nameEn" name="nameEn" class="form-input" value="${esc(profile.nameEn || "")}" placeholder="如 LIN YU" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-tagline">艺术媒介标签</label>
            <input id="prof-tagline" name="tagline" class="form-input" value="${esc(profile.tagline || "")}" placeholder="如 油画 · 插画 · 综合材料" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-studioCity">工作与生活城市</label>
            <input id="prof-studioCity" name="studioCity" class="form-input" value="${esc(profile.studioCity || "")}" placeholder="如 北京 / 杭州" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-birthYear">出生年份（可选）</label>
            <input id="prof-birthYear" name="birthYear" class="form-input" value="${esc(profile.birthYear || "")}" placeholder="如 1998" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-heroEyebrow">首页顶部英文眉题</label>
            <input id="prof-heroEyebrow" name="heroEyebrow" class="form-input" value="${esc(profile.heroEyebrow || "")}" />
          </div>

          <div class="form-field full">
            <label class="form-label" for="prof-heroQuote">首页策展引言（一句话介绍创作气质）</label>
            <input id="prof-heroQuote" name="heroQuote" class="form-input" value="${esc(profile.heroQuote || "")}" />
          </div>

          <div class="form-field full">
            <label class="form-label" for="prof-bio">个人简介（空行分隔段落）</label>
            <textarea id="prof-bio" name="bio" class="form-textarea" style="min-height:120px;">${esc((profile.bio || []).join("\n\n"))}</textarea>
          </div>

          <div class="form-field full">
            <label class="form-label" for="prof-statement">艺术自述 / 创作理念（空行分隔段落）</label>
            <textarea id="prof-statement" name="statement" class="form-textarea" style="min-height:130px;">${esc((profile.statement || []).join("\n\n"))}</textarea>
          </div>

          <div class="form-section-divider"><span>联系方式与社交主页</span></div>

          <div class="form-field">
            <label class="form-label" for="prof-email">联系邮箱</label>
            <input id="prof-email" name="email" type="email" class="form-input" value="${esc(contact.email || "")}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-wechat">微信号</label>
            <input id="prof-wechat" name="wechat" class="form-input" value="${esc(contact.wechat || "")}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-xiaohongshu">小红书</label>
            <input id="prof-xiaohongshu" name="xiaohongshu" class="form-input" value="${esc(contact.xiaohongshu || "")}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="prof-instagram">Instagram</label>
            <input id="prof-instagram" name="instagram" class="form-input" value="${esc(contact.instagram || "")}" />
          </div>
          <div class="form-field full">
            <label class="form-label" for="prof-website">其他个人主页链接（可选）</label>
            <input id="prof-website" name="website" class="form-input" value="${esc(contact.website || "")}" placeholder="https://..." />
          </div>
          <div class="form-field full">
            <label class="form-label" for="prof-studioNote">面试 / 合作联系说明</label>
            <input id="prof-studioNote" name="studioNote" class="form-input" value="${esc(contact.studioNote || "")}" />
          </div>
        </div>

        <div style="margin-top:24px;display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">保存并同步个人资料</button>
        </div>
      </form>

      <div class="studio-card">
        <h2 class="studio-card-title">展览与艺术履历 (CV)</h2>
        <p class="studio-card-sub">每条添加后立即保存，自动排版到「关于与履历」与面试 PDF 作品集中。</p>
        ${cvEditorHtml}
      </div>
    `;
  }

  /* ========================================================================
     Tab 4: Interview Share Card, QR Code, PWA Install & Archive Backup
     ======================================================================== */
  function renderShareTab(state) {
    const { data } = state;
    const Server = window.AtelierServer;
    const shareUrl = Server ? Server.getPublicShareUrl() : window.location.href.split("#")[0];
    const studioUrl = `${shareUrl}#studio`;
    const qrUrl = Server ? Server.getQrImageUrl(shareUrl) : "";
    const pubCount = publicArtworks(data).length;

    return `
      <div class="studio-card">
        <span class="section-eyebrow">FOR INTERVIEWS & GALLERIES</span>
        <h2 class="studio-card-title">发给面试官 / 策展人的专属分享卡</h2>
        <p class="studio-card-sub">面试官打开此链接看到的是 <strong>100% 纯净美术馆展厅</strong>（共 ${pubCount} 件公开作品），看不到任何私人备注，也无法修改任何内容。</p>

        <div class="interview-share-grid">
          <div class="qr-card-frame">
            ${qrUrl ? `<img src="${esc(qrUrl)}" alt="作品集二维码" />` : `<div style="padding:36px 12px;color:var(--ink-muted);font-size:12px;">上线后自动生成二维码</div>`}
            <span style="font-size:11.5px;color:var(--ink-muted);letter-spacing:0.08em;">微信扫码 1 秒打开作品集</span>
            ${qrUrl ? `<a class="btn btn-secondary btn-sm" style="width:100%;" href="${esc(qrUrl)}" target="_blank" rel="noopener">打开 / 保存高清二维码</a>` : ""}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="form-field">
              <label class="form-label">面试官浏览链接（直接发微信或印在简历上）</label>
              <div style="display:flex;gap:8px;">
                <input class="form-input" value="${esc(shareUrl)}" readonly />
                <button type="button" class="btn btn-primary btn-sm" data-action="copy-text" data-text="${esc(shareUrl)}">复制链接</button>
              </div>
            </div>

            <div class="form-field">
              <label class="form-label">艺术家本人专属编辑入口（需输入密钥）</label>
              <div style="display:flex;gap:8px;">
                <input class="form-input" value="${esc(studioUrl)}" readonly />
                <button type="button" class="btn btn-secondary btn-sm" data-action="copy-text" data-text="${esc(studioUrl)}">复制编辑地址</button>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;padding-top:6px;">
              <button type="button" class="btn btn-primary btn-sm" data-action="print-interview-catalog">一键导出面试 PDF 作品集</button>
              ${state.deferredInstallPrompt ? `<button type="button" class="btn btn-secondary btn-sm" data-action="install-pwa">安装为手机/桌面 App</button>` : ""}
            </div>
          </div>
        </div>
      </div>

      <div class="studio-card">
        <span class="section-eyebrow">INSTALL AS PHONE APP (PWA)</span>
        <h2 class="studio-card-title">如何安装成弟弟手机桌面的独立 App？</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;font-size:13.5px;color:var(--ink-secondary);line-height:1.8;">
          <div style="padding:16px;background:var(--bg-wall);border:1px solid var(--border-hairline);">
            <strong style="color:var(--ink-primary);display:block;margin-bottom:4px;">iPhone / iPad (Safari)</strong>
            用 Safari 打开上方网址 → 点底部中间的「分享」图标 → 往下滑选择<strong>「添加到主屏幕」</strong>→ 桌面立即出现独立图标，全屏打开就像原生 App！
          </div>
          <div style="padding:16px;background:var(--bg-wall);border:1px solid var(--border-hairline);">
            <strong style="color:var(--ink-primary);display:block;margin-bottom:4px;">安卓手机 (Chrome / Edge / 系统浏览器)</strong>
            用浏览器打开上方网址 → 点右上角菜单选择<strong>「安装应用 / 添加到主屏幕」</strong>→ 桌面立即出现独立图标，支持离线缓存展示！
          </div>
        </div>
      </div>

      <div class="studio-card">
        <span class="section-eyebrow">ARCHIVE BACKUP & PREFERENCES</span>
        <h2 class="studio-card-title">作品档案清册与备份</h2>
        <p class="studio-card-sub">支持导出 Excel 作品清册（含全部私人归档备注）和完整 JSON 档案备份。</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:22px;">
          <button type="button" class="btn btn-secondary" data-action="export-csv">导出 Excel 作品清册 (.csv)</button>
          <button type="button" class="btn btn-secondary" data-action="export-json">导出完整档案备份 (.json)</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            导入恢复备份 (.json)
            <input type="file" id="import-json-input" accept="application/json,.json" style="display:none;" />
          </label>
        </div>

        <form id="studio-settings-form" style="display:flex;flex-direction:column;gap:14px;padding-top:16px;border-top:1px solid var(--border-hairline);">
          <label class="checkbox-row">
            <input type="checkbox" name="showCatalogNumbers" ${data.settings && data.settings.showCatalogNumbers !== false ? "checked" : ""} />
            <span>在公开画廊卡片上显示作品档案编号（如 NO. 2026-01）</span>
          </label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-secondary btn-sm">保存展示偏好</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="reset-demo-data">恢复为初始示例数据</button>
          </div>
        </form>
      </div>
    `;
  }

  /* ========================================================================
     Interview Print / PDF Catalog View (1 Artwork Per Page)
     ======================================================================== */
  function renderPrintCatalog(data) {
    const profile = data.profile || {};
    const contact = profile.contact || {};
    const cv = profile.cv || {};
    const works = publicArtworks(data);
    const shareUrl = window.AtelierServer ? window.AtelierServer.getPublicShareUrl() : "";

    const cvBlocks = CV_CATEGORIES.map((cat) => {
      const items = cv[cat.key] || [];
      if (!items.length) return "";
      return `
        <div style="margin-bottom:18px;">
          <h3 style="font-family:var(--font-serif);font-size:15px;font-weight:500;margin:0 0 8px;border-bottom:1px solid #DDD;padding-bottom:4px;">${cat.label}</h3>
          ${items.map((it) => `<div style="font-size:12.5px;margin-bottom:4px;"><strong>${esc(it.year)}</strong>　${esc(it.title)}${it.venue ? ` · ${esc(it.venue)}` : ""}</div>`).join("")}
        </div>
      `;
    }).join("");

    const workPages = works
      .map(
        (art, idx) => `
        <section class="print-work-page">
          <img src="${esc(art.image)}" alt="${esc(art.title)}" />
          <div class="print-work-caption">
            <div style="font-size:11px;letter-spacing:0.18em;color:#888;margin-bottom:6px;">${String(idx + 1).padStart(2, "0")} / ${String(works.length).padStart(2, "0")}${art.catalogNo ? ` · ${esc(art.catalogNo)}` : ""}</div>
            <h2 style="font-family:var(--font-serif);font-size:22px;font-weight:400;margin:0 0 4px;">${esc(art.title)}</h2>
            ${art.titleEn ? `<div style="font-family:var(--font-serif);font-style:italic;font-size:14px;color:#777;margin-bottom:10px;">${esc(art.titleEn)}</div>` : ""}
            <div style="font-size:13px;color:#555;margin-bottom:12px;">${esc(art.year)} · ${esc(art.medium || "")} · ${esc(formatDimensions(art))}${art.edition ? ` · ${esc(art.edition)}` : ""}</div>
            ${art.note ? `<p style="font-size:12.5px;line-height:1.8;color:#444;margin:0;">${esc(art.note)}</p>` : ""}
          </div>
        </section>
      `
      )
      .join("");

    return `
      <section class="print-cover">
        <div style="font-size:12px;letter-spacing:0.28em;color:#888;margin-bottom:24px;">PORTFOLIO · SELECTED WORKS</div>
        <h1 class="print-cover-name">${esc(profile.nameZh || "")}</h1>
        ${profile.nameEn ? `<div class="print-cover-en">${esc(profile.nameEn)}</div>` : ""}
        <div style="font-size:14px;color:#555;margin-bottom:24px;">${esc(profile.tagline || "")}${profile.studioCity ? ` · ${esc(profile.studioCity)}` : ""}</div>
        ${profile.heroQuote ? `<p class="print-cover-quote">“${esc(profile.heroQuote)}”</p>` : ""}
        <div style="font-size:12.5px;color:#666;line-height:1.9;">
          ${contact.email ? `<div>Email: ${esc(contact.email)}</div>` : ""}
          ${contact.wechat ? `<div>WeChat: ${esc(contact.wechat)}</div>` : ""}
          ${shareUrl && shareUrl.startsWith("http") ? `<div>在线交互画廊: ${esc(shareUrl)}</div>` : ""}
        </div>
      </section>

      <section class="print-bio-page">
        <h2 style="font-family:var(--font-serif);font-size:24px;font-weight:400;margin:0 0 14px;">艺术家简介与履历</h2>
        ${(profile.bio || []).map((p) => `<p style="font-size:13.5px;line-height:1.85;margin:0 0 12px;">${esc(p)}</p>`).join("")}
        ${
          (profile.statement || []).length
            ? `<div style="margin:20px 0 24px;padding:16px 20px;border-left:2px solid #1A1918;background:#FAF9F6;">
                <div style="font-size:11px;letter-spacing:0.16em;color:#777;margin-bottom:8px;">ARTIST STATEMENT</div>
                ${(profile.statement || []).map((p) => `<p style="font-family:var(--font-serif);font-size:14px;line-height:1.85;margin:0 0 8px;">${esc(p)}</p>`).join("")}
              </div>`
            : ""
        }
        ${cvBlocks}
      </section>

      ${workPages}
    `;
  }

  /* ========================================================================
     Modals: Add/Edit Artwork, Add/Edit Series, Inquiry
     ======================================================================== */
  function renderModal(state) {
    const { modal, data } = state;
    if (!modal || !modal.type) return "";

    if (modal.type === "artwork") return renderArtworkModal(modal, data);
    if (modal.type === "series") return renderSeriesModal(modal, data);
    if (modal.type === "inquiry") return renderInquiryModal(modal, data);
    return "";
  }

  function renderArtworkModal(modal, data) {
    const draft = modal.draft;
    const isEdit = Boolean(modal.artworkId);
    const priv = draft.privateArchive || {};

    const seriesOptions = `<option value="">独立作品（不归入系列）</option>` +
      (data.series || [])
        .map((s) => `<option value="${esc(s.id)}" ${draft.seriesId === s.id ? "selected" : ""}>${esc(s.nameZh)}</option>`)
        .join("");

    const detailItems = (draft.detailImages || [])
      .map((img, i) => {
        const src = typeof img === "string" ? img : img.src;
        return `
          <div class="detail-upload-item">
            <img src="${esc(src)}" alt="细节图 ${i + 1}" />
            <button type="button" class="detail-upload-remove" data-action="remove-detail-img" data-index="${i}" title="移除">×</button>
          </div>
        `;
      })
      .join("");

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">${isEdit ? "编辑作品档案" : "上传与收录新作品"}</h2>
            <button type="button" class="btn-icon" data-action="close-modal" title="关闭">✕</button>
          </div>
          <form id="artwork-editor-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
            <div class="modal-body">
              <div class="form-grid">
                <div class="form-field full">
                  <label class="form-label">作品主图 *</label>
                  <div class="upload-dropzone" id="artwork-main-dropzone">
                    ${
                      draft.image
                        ? `<img class="upload-preview-box" src="${esc(draft.image)}" alt="预览" />
                           <span class="form-hint">点击或拖拽新图片到此区域即可替换</span>`
                        : `<div style="font-size:15px;color:var(--ink-primary);">点击选择手机相册/电脑图片，或拖拽到此</div>
                           <span class="form-hint">支持 JPG / PNG / WEBP，自动优化清晰度并保留原始画幅比例</span>`
                    }
                  </div>
                  <input type="file" id="artwork-main-file" accept="image/*" style="display:none;" />
                </div>

                <div class="form-field full">
                  <label class="form-label">细节局部图 / 装裱实拍图（可选）</label>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                      + 添加细节图
                      <input type="file" id="artwork-detail-files" accept="image/*" multiple style="display:none;" />
                    </label>
                    <span class="form-hint">可在看图室中切换赏析局部笔触或装裱效果</span>
                  </div>
                  ${detailItems ? `<div class="detail-uploads-grid">${detailItems}</div>` : ""}
                </div>

                <div class="form-section-divider"><span>公开展示展签信息（面试官/访客可见）</span></div>

                <div class="form-field">
                  <label class="form-label" for="art-title">作品名称 *</label>
                  <input id="art-title" name="title" class="form-input" value="${esc(draft.title || "")}" required placeholder="如：晨雾中的地平线 No.5" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-titleEn">英文名称（可选）</label>
                  <input id="art-titleEn" name="titleEn" class="form-input" value="${esc(draft.titleEn || "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-seriesId">所属系列</label>
                  <select id="art-seriesId" name="seriesId" class="form-select">${seriesOptions}</select>
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-year">创作年份 *</label>
                  <input id="art-year" name="year" class="form-input" value="${esc(draft.year || new Date().getFullYear())}" required />
                </div>
                <div class="form-field full">
                  <label class="form-label" for="art-medium">媒介与材质 *</label>
                  <input id="art-medium" name="medium" class="form-input" value="${esc(draft.medium || "")}" required placeholder="如：布面油画 / 纸本丙烯 / 数字插画 / 艺术微喷" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-widthCm">宽度 (cm)</label>
                  <input id="art-widthCm" name="widthCm" type="number" step="0.5" min="1" class="form-input" value="${esc(draft.widthCm || "")}" placeholder="用于等比例展墙预览" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-heightCm">高度 (cm)</label>
                  <input id="art-heightCm" name="heightCm" type="number" step="0.5" min="1" class="form-input" value="${esc(draft.heightCm || "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-edition">版数说明</label>
                  <input id="art-edition" name="edition" class="form-input" value="${esc(draft.edition || "独版 (Unique)")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-status">收藏状态</label>
                  <select id="art-status" name="status" class="form-select">
                    <option value="available" ${draft.status === "available" ? "selected" : ""}>可收藏 (Available)</option>
                    <option value="onview" ${draft.status === "onview" ? "selected" : ""}>展出中 (On View)</option>
                    <option value="collected" ${draft.status === "collected" ? "selected" : ""}>已藏 (Collected)</option>
                    <option value="private" ${draft.status === "private" ? "selected" : ""}>艺术家自藏 / 非卖品</option>
                  </select>
                </div>
                <div class="form-field full">
                  <label class="form-label" for="art-note">公开创作手记 / 作品阐述</label>
                  <textarea id="art-note" name="note" class="form-textarea" placeholder="介绍创作灵感、技法与理念，帮助面试官或策展人理解作品…">${esc(draft.note || "")}</textarea>
                </div>
                <div class="form-field">
                  <label class="checkbox-row">
                    <input type="checkbox" name="featured" ${draft.featured ? "checked" : ""} />
                    <span>设为「精选陈列」作品（显示在首页）</span>
                  </label>
                </div>
                <div class="form-field">
                  <label class="checkbox-row">
                    <input type="checkbox" name="isPublic" ${draft.isPublic !== false ? "checked" : ""} />
                    <span>对外公开展示（取消勾选则仅加密存为私人档案）</span>
                  </label>
                </div>

                <div class="form-section-divider">
                  <span>私人加密档案记录</span>
                  <span class="private-tag">服务端加密存储，访客与面试官绝不可见</span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="art-catalogNo">档案编号</label>
                  <input id="art-catalogNo" name="catalogNo" class="form-input" value="${esc(draft.catalogNo || "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-location">当前存放位置</label>
                  <input id="art-location" name="privLocation" class="form-input" value="${esc(priv.location || "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-collector">藏家 / 去向记录</label>
                  <input id="art-collector" name="privCollector" class="form-input" value="${esc(priv.collector || "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="art-valuation">估价 / 成交价记录</label>
                  <input id="art-valuation" name="privValuation" class="form-input" value="${esc(priv.valuation || "")}" />
                </div>
                <div class="form-field full">
                  <label class="form-label" for="art-privNotes">私人备注（装裱、颜料配方、证书编号等）</label>
                  <textarea id="art-privNotes" name="privNotes" class="form-textarea" style="min-height:76px;">${esc(priv.notes || "")}</textarea>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-action="close-modal">取消</button>
              <button type="submit" class="btn btn-primary">${isEdit ? "保存并发布修改" : "收录并发布作品"}</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderSeriesModal(modal, data) {
    const existing = modal.seriesId ? (data.series || []).find((s) => s.id === modal.seriesId) : null;
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-panel modal-sm" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">${existing ? "编辑作品系列" : "新建作品系列"}</h2>
            <button type="button" class="btn-icon" data-action="close-modal">✕</button>
          </div>
          <form id="series-editor-form">
            <div class="modal-body">
              <div class="form-grid" style="grid-template-columns:1fr;">
                <div class="form-field">
                  <label class="form-label" for="ser-nameZh">系列名称（中文）*</label>
                  <input id="ser-nameZh" name="nameZh" class="form-input" value="${esc(existing ? existing.nameZh : "")}" required />
                </div>
                <div class="form-field">
                  <label class="form-label" for="ser-nameEn">英文名称（可选）</label>
                  <input id="ser-nameEn" name="nameEn" class="form-input" value="${esc(existing ? existing.nameEn : "")}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="ser-years">创作年份跨度</label>
                  <input id="ser-years" name="years" class="form-input" value="${esc(existing ? existing.years : new Date().getFullYear())}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="ser-desc">系列简述</label>
                  <textarea id="ser-desc" name="description" class="form-textarea">${esc(existing ? existing.description : "")}</textarea>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-action="close-modal">取消</button>
              <button type="submit" class="btn btn-primary">保存系列</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderInquiryModal(modal, data) {
    const contact = (data.profile && data.profile.contact) || {};
    const art = modal.artworkId ? data.artworks.find((a) => a.id === modal.artworkId) : null;
    const inquiryText = art
      ? `您好，我对艺术家 ${data.profile.nameZh} 的作品《${art.title}》（${art.catalogNo || art.year}，${formatDimensions(art)}）很感兴趣，希望能进一步交流。`
      : `您好，希望与艺术家 ${data.profile.nameZh} 联系面试、展览合作或作品收藏事宜。`;

    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-panel modal-sm" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">联系与合作咨询</h2>
            <button type="button" class="btn-icon" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:18px;">
            ${
              art
                ? `
              <div style="display:flex;gap:14px;align-items:center;padding:12px;background:var(--bg-wall);border:1px solid var(--border-hairline);">
                <img src="${esc(art.image)}" style="width:52px;height:52px;object-fit:contain;background:var(--bg-subtle);padding:3px;" />
                <div>
                  <div style="font-family:var(--font-serif);font-size:15.5px;">${esc(art.title)}</div>
                  <div style="font-size:12px;color:var(--ink-muted);">${esc(art.catalogNo || "")} · ${esc(formatDimensions(art))}</div>
                </div>
              </div>
            `
                : ""
            }
            <p style="margin:0;font-size:14px;color:var(--ink-secondary);">${esc(contact.studioNote || "欢迎通过以下方式联系艺术家。")}</p>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${
                contact.wechat
                  ? `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border:1px solid var(--border-hairline);">
                  <div><span class="contact-label">微信</span><div>${esc(contact.wechat)}</div></div>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="copy-text" data-text="${esc(contact.wechat)}">复制微信</button>
                </div>
              `
                  : ""
              }
              ${
                contact.email
                  ? `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border:1px solid var(--border-hairline);">
                  <div><span class="contact-label">邮箱</span><div>${esc(contact.email)}</div></div>
                  <a class="btn btn-secondary btn-sm" href="mailto:${esc(contact.email)}?subject=${encodeURIComponent(art ? `作品咨询：${art.title}` : "艺术家联系")}&body=${encodeURIComponent(inquiryText)}">发送邮件</a>
                </div>
              `
                  : ""
              }
            </div>
            <div>
              <div class="form-label" style="margin-bottom:6px;">一键复制联系话术</div>
              <div style="padding:12px;background:var(--bg-wall);border:1px solid var(--border-hairline);font-size:13px;color:var(--ink-secondary);line-height:1.6;">${esc(inquiryText)}</div>
              <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px;width:100%;" data-action="copy-text" data-text="${esc(inquiryText)}">复制联系信息</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  window.AtelierStudio = {
    renderStudio,
    renderModal,
    renderPrintCatalog
  };
})();
