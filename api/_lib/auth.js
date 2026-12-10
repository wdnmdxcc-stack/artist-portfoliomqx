import crypto from "node:crypto";

export function hasBlobStore() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function isServerConfigured() {
  return Boolean(process.env.ATELIER_EDIT_KEY && hasBlobStore());
}

export function getEditKeyFromRequest(request) {
  return String(request.headers.get("x-atelier-key") || "").trim();
}

export function verifySecretKey(providedKey) {
  const expected = String(process.env.ATELIER_EDIT_KEY || "").trim();
  const candidate = String(providedKey || "").trim();
  if (!expected || !candidate) return false;

  const hashA = crypto.createHash("sha256").update(expected, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(candidate, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function deriveAesKey(secret) {
  return crypto.createHash("sha256").update(`atelier-aes-v1:${secret}`, "utf8").digest();
}

export function encryptPrivateJson(dataObj, secret) {
  const key = deriveAesKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(dataObj), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return JSON.stringify({
    v: 1,
    alg: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: encrypted.toString("base64")
  });
}

export function decryptPrivateJson(rawText, secret) {
  const env = JSON.parse(rawText);
  if (!env || env.v !== 1 || !env.iv || !env.tag || !env.ct) {
    throw new Error("Invalid encrypted archive envelope");
  }
  const key = deriveAesKey(secret);
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(env.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(env.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(env.ct, "base64")),
    decipher.final()
  ]);
  return JSON.parse(decrypted.toString("utf8"));
}

export function buildPublicPortfolio(fullData) {
  const copy = JSON.parse(JSON.stringify(fullData));
  copy.artworks = (copy.artworks || [])
    .filter((a) => a.isPublic !== false)
    .map((a) => {
      const pub = { ...a };
      delete pub.privateArchive;
      return pub;
    });
  copy.settings = {
    showCatalogNumbers: copy.settings ? copy.settings.showCatalogNumbers !== false : true
  };
  delete copy.cloudConfig;
  return copy;
}

export function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
