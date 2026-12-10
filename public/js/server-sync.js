/**
 * Atelier — Secret-Key Server Sync Client (Vercel Functions + Vercel Blob)
 * - Public visitors & interviewers read /api/portfolio (sanitized, zero private notes).
 * - Only requests presenting the valid secret key (x-atelier-key) can unlock Studio,
 *   read encrypted private archive notes, upload images, or publish edits.
 */
(function () {
  const KEY_STORAGE = "atelier_edit_key_v1";
  const SESSION_KEY_STORAGE = "atelier_edit_key_session_v1";

  function getStoredKey() {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || localStorage.getItem(KEY_STORAGE) || "";
    } catch (err) {
      return "";
    }
  }

  function storeKey(key, rememberOnDevice) {
    try {
      if (!key) {
        sessionStorage.removeItem(SESSION_KEY_STORAGE);
        localStorage.removeItem(KEY_STORAGE);
        return;
      }
      sessionStorage.setItem(SESSION_KEY_STORAGE, key);
      if (rememberOnDevice) {
        localStorage.setItem(KEY_STORAGE, key);
      } else {
        localStorage.removeItem(KEY_STORAGE);
      }
    } catch (err) {
      // ignore storage errors
    }
  }

  function clearKey() {
    storeKey("", false);
  }

  async function checkServerStatus() {
    if (window.location.protocol === "file:") {
      return { available: false, configured: false };
    }
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      if (!res.ok) return { available: false, configured: false };
      const data = await res.json();
      return {
        available: true,
        configured: Boolean(data && data.configured),
        hasKey: Boolean(data && data.hasKey),
        hasBlob: Boolean(data && data.hasBlob)
      };
    } catch (err) {
      return { available: false, configured: false };
    }
  }

  async function verifyKey(key) {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: String(key || "").trim() })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) {
      throw new Error(body.error || "编辑密钥不正确");
    }
    return true;
  }

  async function fetchPublicPortfolio() {
    const res = await fetch("/api/portfolio?scope=public", { cache: "no-store" });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body && body.data ? body.data : null;
  }

  async function fetchPrivatePortfolio(key) {
    const res = await fetch("/api/portfolio?scope=private", {
      cache: "no-store",
      headers: { "x-atelier-key": key }
    });
    if (res.status === 401) {
      throw new Error("AUTH_INVALID");
    }
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body && body.data ? body.data : null;
  }

  async function uploadImageDataUrl(key, dataUrl, folder = "artworks") {
    if (!dataUrl || !dataUrl.startsWith("data:image/")) return dataUrl;
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-atelier-key": key
      },
      body: JSON.stringify({ dataUrl, folder })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.url) {
      throw new Error(body.error || "上传图片到云端失败");
    }
    return body.url;
  }

  async function savePortfolioToServer(key, data) {
    // Automatically upload any DataURL images to Vercel Blob CDN first
    if (data.profile && data.profile.avatar && data.profile.avatar.startsWith("data:image/")) {
      data.profile.avatar = await uploadImageDataUrl(key, data.profile.avatar, "profile");
    }
    for (const art of data.artworks || []) {
      if (art.image && art.image.startsWith("data:image/")) {
        art.image = await uploadImageDataUrl(key, art.image, "artworks");
      }
      if (Array.isArray(art.detailImages)) {
        for (let i = 0; i < art.detailImages.length; i++) {
          const item = art.detailImages[i];
          const src = typeof item === "string" ? item : item.src;
          if (src && src.startsWith("data:image/")) {
            const uploadedUrl = await uploadImageDataUrl(key, src, "details");
            if (typeof item === "string") {
              art.detailImages[i] = uploadedUrl;
            } else {
              item.src = uploadedUrl;
            }
          }
        }
      }
    }

    const res = await fetch("/api/portfolio", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-atelier-key": key
      },
      body: JSON.stringify({ data })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) {
      throw new Error(body.error || "保存到云端失败");
    }
    return body;
  }

  function getPublicShareUrl() {
    return `${window.location.origin}/`;
  }

  function getQrImageUrl(targetUrl) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=14&format=png&data=${encodeURIComponent(targetUrl)}`;
  }

  window.AtelierServer = {
    getStoredKey,
    storeKey,
    clearKey,
    checkServerStatus,
    verifyKey,
    fetchPublicPortfolio,
    fetchPrivatePortfolio,
    uploadImageDataUrl,
    savePortfolioToServer,
    getPublicShareUrl,
    getQrImageUrl
  };
})();
