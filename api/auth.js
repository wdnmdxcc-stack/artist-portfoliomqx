import { isServerConfigured, jsonResponse, verifySecretKey } from "./_lib/auth.js";

export async function GET() {
  try {
    return jsonResponse({
      mode: "server",
      configured: isServerConfigured(),
      hasKey: Boolean(process.env.ATELIER_EDIT_KEY),
      hasBlob: Boolean(process.env.BLOB_READ_WRITE_TOKEN)
    });
  } catch (err) {
    console.error("GET /api/auth error:", err);
    return jsonResponse({ error: "服务状态检查失败" }, 500);
  }
}

export async function POST(request) {
  try {
    if (!process.env.ATELIER_EDIT_KEY) {
      return jsonResponse({ error: "服务端尚未设置 ATELIER_EDIT_KEY 编辑密钥" }, 503);
    }
    const body = await request.json().catch(() => ({}));
    const key = body && typeof body.key === "string" ? body.key : "";
    if (!verifySecretKey(key)) {
      return jsonResponse({ ok: false, error: "编辑密钥不正确，请重新输入" }, 401);
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("POST /api/auth error:", err);
    return jsonResponse({ error: "密钥校验出错" }, 500);
  }
}
