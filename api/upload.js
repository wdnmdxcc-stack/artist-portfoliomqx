import { put } from "@vercel/blob";
import {
  getEditKeyFromRequest,
  isServerConfigured,
  jsonResponse,
  verifySecretKey
} from "./_lib/auth.js";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 3.8 * 1024 * 1024; // Stay safely under Vercel's 4.5MB request body cap

export async function POST(request) {
  try {
    if (!isServerConfigured()) {
      return jsonResponse({ error: "服务端尚未完成云存储配置" }, 503);
    }

    const providedKey = getEditKeyFromRequest(request);
    if (!verifySecretKey(providedKey)) {
      return jsonResponse({ error: "编辑密钥无效，无权上传图片" }, 401);
    }

    const body = await request.json().catch(() => null);
    const dataUrl = body && typeof body.dataUrl === "string" ? body.dataUrl : "";
    const folder = body && typeof body.folder === "string" ? body.folder.replace(/[^a-z0-9_-]/gi, "") : "artworks";

    const match = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      return jsonResponse({ error: "图片数据格式不受支持" }, 400);
    }

    const mime = match[1].toLowerCase();
    if (!ALLOWED_MIMES.has(mime)) {
      return jsonResponse({ error: "仅支持 JPG、PNG、WEBP 图片格式" }, 400);
    }

    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > MAX_IMAGE_BYTES) {
      return jsonResponse({ error: "单张图片过大，请稍作压缩后重试" }, 413);
    }

    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const filename = `atelier/images/${folder || "artworks"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const blob = await put(filename, buffer, {
      access: "public",
      contentType: mime,
      cacheControlMaxAge: 31536000
    });

    return jsonResponse({ ok: true, url: blob.url });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return jsonResponse({ error: "图片上传云端失败" }, 500);
  }
}
