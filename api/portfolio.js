import * as blobSdk from "@vercel/blob";
import {
  buildPublicPortfolio,
  decryptPrivateJson,
  encryptPrivateJson,
  getEditKeyFromRequest,
  isServerConfigured,
  jsonResponse,
  verifySecretKey
} from "./_lib/auth.js";

const { put, list } = blobSdk;
const PUBLIC_BLOB_PATH = "atelier/public.json";
const PRIVATE_BLOB_PATH = "atelier/private.enc.json";

async function readBlobText(pathname) {
  try {
    if (typeof blobSdk.get === "function") {
      const result = await blobSdk.get(pathname, { access: "public", useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      return await new Response(result.stream).text();
    }
    const listed = await list({ prefix: pathname, limit: 10 });
    const match = (listed && listed.blobs || []).find((b) => b.pathname === pathname);
    if (!match || !match.url) return null;
    const res = await fetch(`${match.url}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.text();
  } catch (err) {
    if (err && /not\s*found|404/i.test(String(err.message || err.name || ""))) {
      return null;
    }
    throw err;
  }
}

export async function GET(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return jsonResponse({ data: null, initialized: false, configured: false });
    }

    const url = new URL(request.url);
    const scope = url.searchParams.get("scope") || "public";

    if (scope === "private") {
      const providedKey = getEditKeyFromRequest(request);
      if (!verifySecretKey(providedKey)) {
        return jsonResponse({ error: "需要有效编辑密钥才可读取工作室完整档案" }, 401);
      }
      const encText = await readBlobText(PRIVATE_BLOB_PATH);
      if (encText) {
        const data = decryptPrivateJson(encText, process.env.ATELIER_EDIT_KEY);
        return jsonResponse({ data, initialized: true, scope: "private" });
      }
      const pubText = await readBlobText(PUBLIC_BLOB_PATH);
      if (pubText) {
        return jsonResponse({ data: JSON.parse(pubText), initialized: true, scope: "public" });
      }
      return jsonResponse({ data: null, initialized: false, scope: "private" });
    }

    const pubText = await readBlobText(PUBLIC_BLOB_PATH);
    if (!pubText) {
      return jsonResponse({ data: null, initialized: false, scope: "public" });
    }
    return jsonResponse({ data: JSON.parse(pubText), initialized: true, scope: "public" });
  } catch (err) {
    console.error("GET /api/portfolio error:", err);
    return jsonResponse({ error: "读取云端作品数据失败" }, 500);
  }
}

export async function PUT(request) {
  try {
    if (!isServerConfigured()) {
      return jsonResponse({ error: "服务端尚未完成密钥与云存储配置" }, 503);
    }

    const providedKey = getEditKeyFromRequest(request);
    if (!verifySecretKey(providedKey)) {
      return jsonResponse({ error: "编辑密钥无效，无权修改作品集" }, 401);
    }

    const body = await request.json().catch(() => null);
    const fullData = body && body.data ? body.data : body;
    if (!fullData || !fullData.profile || !Array.isArray(fullData.artworks)) {
      return jsonResponse({ error: "提交的作品集数据格式不正确" }, 400);
    }

    const nowIso = new Date().toISOString();
    fullData.updatedAt = nowIso;

    const publicPayload = buildPublicPortfolio(fullData);
    const encryptedPrivate = encryptPrivateJson(fullData, process.env.ATELIER_EDIT_KEY);

    await Promise.all([
      put(PUBLIC_BLOB_PATH, JSON.stringify(publicPayload), {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json; charset=utf-8",
        cacheControlMaxAge: 0
      }),
      put(PRIVATE_BLOB_PATH, encryptedPrivate, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json; charset=utf-8",
        cacheControlMaxAge: 0
      })
    ]);

    return jsonResponse({ ok: true, updatedAt: nowIso });
  } catch (err) {
    console.error("PUT /api/portfolio error:", err);
    return jsonResponse({ error: "保存至云端失败，请稍后重试" }, 500);
  }
}
