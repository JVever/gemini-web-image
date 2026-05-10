import fs from "node:fs/promises";
import path from "node:path";

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
  return dirPath;
}

export function sanitizePromptFragment(prompt, maxLength = 48) {
  const normalized = prompt
    .trim()
    .toLowerCase()
    .replace(/[`"'“”‘’]/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!normalized) {
    return "image";
  }

  return normalized.slice(0, maxLength).replace(/-$/g, "") || "image";
}

export function extensionForContentType(contentType) {
  if (!contentType) {
    return ".png";
  }

  if (contentType.includes("png")) {
    return ".png";
  }
  if (contentType.includes("jpeg") || contentType.includes("jpg")) {
    return ".jpg";
  }
  if (contentType.includes("webp")) {
    return ".webp";
  }

  return ".bin";
}

export function buildImageFilename(prompt, index, extension, timestamp = new Date(), prefix = "web-image") {
  const stamp = timestamp.toISOString().replace(/[:.]/g, "-");
  const promptFragment = sanitizePromptFragment(prompt);
  const serial = String(index).padStart(2, "0");
  const safePrefix = (prefix || "web-image").toString().replace(/[^a-z0-9-]/gi, "-").toLowerCase() || "web-image";
  return `${safePrefix}-${stamp}-${serial}-${promptFragment}${extension}`;
}

export async function writeBase64File(outputDir, filename, base64Data) {
  await ensureDir(outputDir);
  const filePath = path.resolve(outputDir, filename);
  await fs.writeFile(filePath, Buffer.from(base64Data, "base64"));
  return filePath;
}

export async function writeBufferFile(outputDir, filename, buffer) {
  await ensureDir(outputDir);
  const filePath = path.resolve(outputDir, filename);
  await fs.writeFile(filePath, buffer);
  return filePath;
}
