import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CliError } from "./errors.js";
import {
  buildImageFilename,
  extensionForContentType,
  writeBase64File,
  writeBufferFile,
} from "./files.js";

async function isLocatorVisible(locator) {
  try {
    return await locator.isVisible();
  } catch {
    return false;
  }
}

export async function findOptionalVisible(page, selectors, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (const selector of selectors) {
      const locator = page.locator(selector).first();
      if (await isLocatorVisible(locator)) {
        return locator;
      }
    }
    await page.waitForTimeout(250);
  }
  return null;
}

export async function findRequiredVisible(page, selectors, label, timeoutMs = 10000) {
  const locator = await findOptionalVisible(page, selectors, timeoutMs);
  if (!locator) {
    throw new CliError("ELEMENT_NOT_FOUND", `Unable to find ${label} on the Gemini page`, {
      exitCode: 3,
    });
  }
  return locator;
}

export async function gotoImagePage(page, siteProfile) {
  await page.goto(siteProfile.url, { waitUntil: "domcontentloaded" });
}

export async function detectLoginState(page, siteProfile) {
  if (page.url().includes("accounts.google.com")) {
    return false;
  }

  const bodyText = await page.locator("body").innerText().catch(() => "");
  if (/^\s*登录\s*$/.test(bodyText.trim())) {
    return false;
  }

  const signIn = await findOptionalVisible(page, siteProfile.signInSelectors, 1500);
  if (signIn) {
    return false;
  }

  const promptInput = await findOptionalVisible(page, siteProfile.promptInputSelectors, 2000);
  if (promptInput) {
    const disabled = await promptInput.isDisabled().catch(() => false);
    const placeholder = await promptInput.getAttribute("placeholder").catch(() => "");
    if (!disabled || placeholder) {
      return true;
    }
  }

  return false;
}

export async function dismissOptionalUi(page, siteProfile) {
  for (const selector of siteProfile.dismissSelectors || []) {
    const locator = page.locator(selector).first();
    if (await isLocatorVisible(locator)) {
      await locator.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
  }
}

export async function setPrompt(page, siteProfile, prompt) {
  const input = await findRequiredVisible(
    page,
    siteProfile.promptInputSelectors,
    "prompt input",
    15000,
  );

  const tagName = await input.evaluate((node) => node.tagName.toLowerCase()).catch(() => "div");
  await input.click();

  if (tagName === "textarea" || tagName === "input") {
    await input.fill(prompt);
    return;
  }

  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  await page.keyboard.press(`${modifier}+A`).catch(() => {});
  await page.keyboard.press("Backspace").catch(() => {});
  await page.keyboard.insertText(prompt);
}

export async function snapshotResultImages(page, siteProfile) {
  return page.evaluate(({ selectors, minimumImageSize }) => {
    const items = new Map();
    let counter = 0;

    for (const selector of selectors) {
      for (const img of document.querySelectorAll(selector)) {
        const src = img.currentSrc || img.getAttribute("src") || "";
        const rect = img.getBoundingClientRect();
        const alt = img.getAttribute("alt") || "";
        let captureId = img.getAttribute("data-gemini-web-image-capture-id") || "";
        if (!src) continue;
        if (rect.width < minimumImageSize || rect.height < minimumImageSize) continue;
        if (!captureId) {
          captureId = `gwi-${Date.now()}-${counter}`;
          img.setAttribute("data-gemini-web-image-capture-id", captureId);
          counter += 1;
        }

        items.set(src, {
          src,
          alt,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          naturalWidth: img.naturalWidth || 0,
          naturalHeight: img.naturalHeight || 0,
          captureId,
        });
      }
    }

  return [...items.values()];
  }, {
    selectors: siteProfile.resultImageSelectors,
    minimumImageSize: siteProfile.minimumImageSize || 200,
  });
}

function extensionFromFilename(filename) {
  const ext = path.extname(filename || "").trim();
  return ext || ".png";
}

export function extractIndirectImageUrl(buffer) {
  const bodyText = buffer.toString("utf8").trim();
  return /^https?:\/\/\S+$/i.test(bodyText) ? bodyText : null;
}

export function shouldAttemptFullSizeDownload(imageRef, siteProfile) {
  return Boolean(
    imageRef?.captureId &&
    Array.isArray(siteProfile?.fullSizeDownloadButtonSelectors) &&
    siteProfile.fullSizeDownloadButtonSelectors.length > 0,
  );
}

function getViewerDownloadSelectors(siteProfile) {
  const selectors = siteProfile?.fullSizeDownloadButtonSelectors || [];
  const overlaySelectors = selectors.filter((selector) => selector.includes(".cdk-overlay-container"));
  return overlaySelectors.length > 0 ? overlaySelectors : selectors;
}

function requiresFullSizeDownload(siteProfile) {
  return siteProfile?.requireFullSizeDownload !== false;
}

function inferContentTypeFromExtension(extension) {
  switch ((extension || "").toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}

function parsePngDimensions(buffer) {
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") {
    return null;
  }

  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function parseJpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = buffer[offset + 1];
    offset += 2;

    if (marker === 0xd8 || marker === 0xd9) {
      continue;
    }

    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) {
      break;
    }

    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      return {
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      };
    }

    offset += segmentLength;
  }

  return null;
}

function parseImageDimensions(buffer, contentType, extension) {
  if ((contentType || "").includes("png") || extension === ".png") {
    return parsePngDimensions(buffer);
  }

  if ((contentType || "").includes("jpeg") || extension === ".jpg" || extension === ".jpeg") {
    return parseJpegDimensions(buffer);
  }

  return null;
}

async function snapshotDownloadedFiles(downloadsDirOrDirs) {
  const downloadDirs = Array.isArray(downloadsDirOrDirs)
    ? downloadsDirOrDirs
    : [downloadsDirOrDirs];
  const files = [];

  for (const downloadsDir of downloadDirs) {
    try {
      const names = await fs.readdir(downloadsDir);

      for (const name of names) {
        if (name.endsWith(".crdownload")) {
          continue;
        }

        const fullPath = path.join(downloadsDir, name);
        const stat = await fs.stat(fullPath).catch(() => null);
        if (!stat?.isFile()) {
          continue;
        }

        files.push({
          name,
          fullPath,
          size: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      }
    } catch {
      // Ignore unreadable download directories and keep scanning the rest.
    }
  }

  return files;
}

async function snapshotPlaywrightArtifactFiles() {
  const tempRoot = os.tmpdir();
  const files = [];

  try {
    const entries = await fs.readdir(tempRoot, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith("playwright-artifacts-")) {
        continue;
      }

      const artifactDir = path.join(tempRoot, entry.name);
      const names = await fs.readdir(artifactDir).catch(() => []);
      for (const name of names) {
        const fullPath = path.join(artifactDir, name);
        const stat = await fs.stat(fullPath).catch(() => null);
        if (!stat?.isFile()) {
          continue;
        }

        files.push({
          name,
          fullPath,
          size: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      }
    }
  } catch {
    return [];
  }

  return files;
}

async function waitForDownloadedFile(downloadsDirOrDirs, beforeFiles, timeoutMs, pollIntervalMs = 500) {
  const before = new Set(
    beforeFiles.map((item) => `${item.fullPath}:${item.mtimeMs}:${item.size}`),
  );
  const deadline = Date.now() + timeoutMs;
  let lastCandidateKey = "";
  let stablePolls = 0;

  while (Date.now() < deadline) {
    const currentFiles = await snapshotDownloadedFiles(downloadsDirOrDirs);
    const candidates = currentFiles
      .filter((item) => !before.has(`${item.fullPath}:${item.mtimeMs}:${item.size}`))
      .sort((left, right) => {
        const leftPriority = left.name.startsWith("Gemini_Generated_Image_") ? 1 : 0;
        const rightPriority = right.name.startsWith("Gemini_Generated_Image_") ? 1 : 0;
        if (leftPriority !== rightPriority) {
          return rightPriority - leftPriority;
        }
        return right.mtimeMs - left.mtimeMs;
      });

    const candidate = candidates[0];
    if (candidate?.size > 0) {
      const key = `${candidate.fullPath}:${candidate.size}`;
      stablePolls = key === lastCandidateKey ? stablePolls + 1 : 1;
      lastCandidateKey = key;

      if (stablePolls >= 2) {
        return candidate;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  return null;
}

async function waitForPlaywrightArtifactFile(beforeFiles, timeoutMs, pollIntervalMs = 200) {
  const before = new Set(
    beforeFiles.map((item) => `${item.fullPath}:${item.mtimeMs}:${item.size}`),
  );
  const deadline = Date.now() + timeoutMs;
  let lastCandidateKey = "";
  let stablePolls = 0;

  while (Date.now() < deadline) {
    const currentFiles = await snapshotPlaywrightArtifactFiles();
    const candidates = currentFiles
      .filter((item) => !before.has(`${item.fullPath}:${item.mtimeMs}:${item.size}`))
      .sort((left, right) => right.mtimeMs - left.mtimeMs);

    const candidate = candidates[0];
    if (candidate?.size > 0) {
      const key = `${candidate.fullPath}:${candidate.size}`;
      stablePolls = key === lastCandidateKey ? stablePolls + 1 : 1;
      lastCandidateKey = key;

      if (stablePolls >= 2) {
        return candidate;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  return null;
}

async function resolveImageDownloadBuffer(page, response) {
  const initialBuffer = await response.body();
  const indirectUrl = extractIndirectImageUrl(initialBuffer);

  if (!indirectUrl) {
    return {
      buffer: initialBuffer,
      contentType: response.headers()["content-type"] || "image/png",
    };
  }

  const payload = await page.evaluate(async (url) => {
    const isIndirectUrl = (value) => /^https?:\/\/\S+$/i.test(value);
    let currentUrl = url;

    for (let hop = 0; hop < 5; hop += 1) {
      const redirectedResponse = await fetch(currentUrl);
      if (!redirectedResponse.ok) {
        throw new Error(`Failed to follow Gemini image download URL ${currentUrl}`);
      }

      const contentType = redirectedResponse.headers.get("content-type") || "";
      const textCandidate = (await redirectedResponse.clone().text()).trim();
      if (isIndirectUrl(textCandidate)) {
        currentUrl = textCandidate;
        continue;
      }

      if (contentType.startsWith("text/") || contentType.includes("json")) {
        throw new Error(`Gemini image download returned ${contentType || "text"} instead of image data`);
      }

      const blob = await redirectedResponse.blob();
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("Failed to read image blob"));
        reader.readAsDataURL(blob);
      });
      const [, base64 = ""] = String(dataUrl || "").split(",", 2);

      return {
        base64,
        contentType: blob.type || contentType || "image/png",
      };
    }

    throw new Error(`Too many Gemini image download indirections for ${url}`);
  }, indirectUrl).catch((error) => {
    throw new CliError(
      "DOWNLOAD_FAILED",
      error instanceof Error ? error.message : `Failed to follow Gemini image download URL ${indirectUrl}`,
      { exitCode: 5 },
    );
  });

  return {
    buffer: Buffer.from(payload.base64, "base64"),
    contentType: payload.contentType || "image/png",
  };
}

export async function triggerGeneration(page, siteProfile) {
  const button = await findOptionalVisible(page, siteProfile.generateButtonSelectors, 5000);
  if (button) {
    await button.click();
    return;
  }

  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  await page.keyboard.press(`${modifier}+Enter`).catch(() => {});
}

export async function maybeSelectImageStyle(page) {
  const styleTargetId = await page.evaluate(() => {
    const bodyText = document.body.innerText || "";
    if (!/为图片选择风格|选择风格|Choose a style/i.test(bodyText)) {
      return null;
    }

    const candidates = Array.from(document.querySelectorAll("button, [role='button'], a"))
      .filter((node) => {
        if (!(node instanceof HTMLElement)) {
          return false;
        }

        const rect = node.getBoundingClientRect();
        return (
          Boolean(node.offsetWidth || node.offsetHeight || node.getClientRects().length) &&
          rect.width >= 100 &&
          rect.height >= 100 &&
          node.querySelector("img")
        );
      });

    const target = candidates[0];
    if (!(target instanceof HTMLElement)) {
      return null;
    }

    document
      .querySelectorAll("[data-gemini-web-image-style-target]")
      .forEach((node) => node.removeAttribute("data-gemini-web-image-style-target"));

    const captureId = `gwi-style-${Date.now()}`;
    target.setAttribute("data-gemini-web-image-style-target", captureId);
    return captureId;
  });

  if (!styleTargetId) {
    return false;
  }

  const target = page.locator(`[data-gemini-web-image-style-target="${styleTargetId}"]`).first();
  await target.click().catch(async () => {
    await target.evaluate((element) => {
      element.click();
    });
  });
  await page.waitForTimeout(500);
  return true;
}

export async function waitForNewImages(page, siteProfile, beforeImages, timeoutMs, pollIntervalMs) {
  const before = new Set(beforeImages.map((item) => item.src));
  const deadline = Date.now() + timeoutMs;
  let lastSignature = "";
  let stablePolls = 0;

  while (Date.now() < deadline) {
    await dismissOptionalUi(page, siteProfile);
    const selectedStyle = await maybeSelectImageStyle(page);
    if (selectedStyle) {
      await page.waitForTimeout(Math.max(pollIntervalMs, 1000));
    }
    const current = await snapshotResultImages(page, siteProfile);
    const newImages = current.filter((item) => !before.has(item.src));

    if (newImages.length > 0) {
      const signature = newImages.map((item) => item.src).sort().join("|");
      stablePolls = signature === lastSignature ? stablePolls + 1 : 1;
      lastSignature = signature;

      if (stablePolls >= 2) {
        return newImages;
      }
    }

    await page.waitForTimeout(pollIntervalMs);
  }

  throw new CliError("GENERATION_TIMEOUT", "Timed out waiting for Gemini image generation", {
    exitCode: 4,
  });
}

async function fetchImagePayload(page, imageRef) {
  if (imageRef.src.startsWith("data:image/")) {
    const [meta, base64] = imageRef.src.split(",", 2);
    const match = /data:(.+?);base64/.exec(meta);
    return {
      contentType: match?.[1] || "image/png",
      base64,
    };
  }

  if (imageRef.src.startsWith("blob:")) {
    if (imageRef.captureId) {
      return page.evaluate(async ({ captureId }) => {
        const img = document.querySelector(`[data-gemini-web-image-capture-id="${captureId}"]`);
        if (!(img instanceof HTMLImageElement)) {
          throw new Error("Generated image element not found for blob extraction");
        }

        if (!img.complete) {
          await img.decode().catch(() => {});
        }

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          throw new Error("Generated image has no measurable natural size");
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Unable to create canvas context for blob extraction");
        }

        context.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/png");
        const [, base64 = ""] = dataUrl.split(",", 2);
        return {
          contentType: "image/png",
          base64,
          width,
          height,
        };
      }, { captureId: imageRef.captureId });
    }

    return page.evaluate(async (src) => {
      const response = await fetch(src);
      const blob = await response.blob();
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (const byte of bytes) {
        binary += String.fromCharCode(byte);
      }
      return {
        contentType: blob.type || "image/png",
        base64: btoa(binary),
      };
    }, imageRef.src);
  }

  const response = await fetch(imageRef.src);
  if (!response.ok) {
    throw new CliError("DOWNLOAD_FAILED", `Failed to download image from ${imageRef.src}`, {
      exitCode: 5,
    });
  }
  const arrayBuffer = await response.arrayBuffer();
  return {
    contentType: response.headers.get("content-type") || "image/png",
    base64: Buffer.from(arrayBuffer).toString("base64"),
  };
}

async function screenshotImageFromPage(page, prompt, imageRef, outputDir, index) {
  if (!imageRef.captureId) {
    throw new CliError("DOWNLOAD_FAILED", "Missing capture id for locator screenshot fallback", {
      exitCode: 5,
    });
  }

  const locator = page.locator(`[data-gemini-web-image-capture-id="${imageRef.captureId}"]`).first();
  if (!(await isLocatorVisible(locator))) {
    throw new CliError("DOWNLOAD_FAILED", "Unable to locate generated image for screenshot fallback", {
      exitCode: 5,
    });
  }

  const filename = buildImageFilename(prompt, index, ".png");
  const buffer = await locator.screenshot();
  const filePath = await writeBufferFile(outputDir, filename, buffer);
  return {
    path: filePath,
    contentType: "image/png",
    source: imageRef.src,
    width: imageRef.width,
    height: imageRef.height,
    captureMethod: "locator-screenshot",
  };
}

async function closeFullSizeViewer(page, siteProfile) {
  for (const selector of siteProfile.fullSizeCloseSelectors || []) {
    const locator = page.locator(selector).first();
    if (await isLocatorVisible(locator)) {
      await locator.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
      return;
    }
  }

  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(300);
}

async function downloadFullSizeImage(page, siteProfile, downloadsDir, prompt, imageRef, outputDir, index) {
  if (!imageRef.captureId) {
    throw new CliError("DOWNLOAD_FAILED", "Missing capture id for full-size Gemini download", {
      exitCode: 5,
    });
  }

  const imageLocator = page.locator(`[data-gemini-web-image-capture-id="${imageRef.captureId}"]`).first();
  if (!(await isLocatorVisible(imageLocator))) {
    throw new CliError("DOWNLOAD_FAILED", "Unable to locate generated image for full-size download", {
      exitCode: 5,
    });
  }

  let viewerOpened = false;

  try {
    await imageLocator.click();
    viewerOpened = true;

    const fullSizeWaitTimeoutMs = Math.max(siteProfile?.fullSizeDownloadTimeoutMs || 60000, 15000);
    const beforeDownloadedFiles = await snapshotDownloadedFiles(downloadsDir);
    const beforeArtifactFiles = await snapshotPlaywrightArtifactFiles();
    const viewerDownloadSelectors = getViewerDownloadSelectors(siteProfile);
    const downloadButton = await findRequiredVisible(
      page,
      viewerDownloadSelectors,
      "full-size viewer download button",
      10000,
    );

    const responsePromise = page.waitForResponse((response) => {
      const url = response.url();
      return (
        response.status() === 200 &&
        /(gg-dl|rd-gg-dl|usercontent\.google\.com)/i.test(url)
      );
    }, { timeout: fullSizeWaitTimeoutMs }).catch(() => null);

    const pageDownloadPromise = page.waitForEvent("download", { timeout: fullSizeWaitTimeoutMs }).catch(() => null);
    const contextDownloadPromise = page.context()
      .waitForEvent("download", { timeout: fullSizeWaitTimeoutMs })
      .catch(() => null);
    const downloadedFilePromise = waitForDownloadedFile(
      downloadsDir,
      beforeDownloadedFiles,
      fullSizeWaitTimeoutMs,
    );
    const artifactFilePromise = waitForPlaywrightArtifactFile(
      beforeArtifactFiles,
      fullSizeWaitTimeoutMs,
    );

    await downloadButton.click().catch(async () => {
      await downloadButton.evaluate((element) => {
        element.click();
      });
    });

    const [downloadedFile, artifactFile, response, contextDownload, pageDownload] = await Promise.all([
      downloadedFilePromise,
      artifactFilePromise,
      responsePromise,
      contextDownloadPromise,
      pageDownloadPromise,
    ]);
    const download = contextDownload || pageDownload;

    let filePath;
    let contentType = "image/png";
    let dimensions = {
      width: imageRef.naturalWidth || imageRef.width,
      height: imageRef.naturalHeight || imageRef.height,
    };

    if (downloadedFile) {
      const extension = extensionFromFilename(downloadedFile.name);
      const filename = buildImageFilename(prompt, index, extension);
      const buffer = await fs.readFile(downloadedFile.fullPath);
      filePath = await writeBufferFile(outputDir, filename, buffer);
      contentType = inferContentTypeFromExtension(extension);
      dimensions = parseImageDimensions(buffer, contentType, extension) || dimensions;
    } else if (artifactFile) {
      const extension = extensionFromFilename(artifactFile.name);
      const filename = buildImageFilename(prompt, index, extension);
      const buffer = await fs.readFile(artifactFile.fullPath);
      filePath = await writeBufferFile(outputDir, filename, buffer);
      contentType = inferContentTypeFromExtension(extension);
      dimensions = parseImageDimensions(buffer, contentType, extension) || dimensions;
    } else if (download) {
      const extension = extensionFromFilename(download.suggestedFilename());
      const filename = buildImageFilename(prompt, index, extension);
      filePath = path.resolve(outputDir, filename);
      await fs.mkdir(outputDir, { recursive: true });
      await download.saveAs(filePath);
      contentType = extension === ".jpg" || extension === ".jpeg" ? "image/jpeg" : "image/png";
      const buffer = await fs.readFile(filePath).catch(() => null);
      if (buffer) {
        dimensions = parseImageDimensions(buffer, contentType, extension) || dimensions;
      }
    } else if (response) {
      const payload = await resolveImageDownloadBuffer(page, response);
      contentType = payload.contentType || contentType;
      const extension = extensionForContentType(contentType);
      const filename = buildImageFilename(prompt, index, extension);
      filePath = await writeBufferFile(outputDir, filename, payload.buffer);
      dimensions = parseImageDimensions(payload.buffer, contentType, extension) || dimensions;
    } else {
      throw new CliError("DOWNLOAD_FAILED", "Gemini full-size image download did not produce a response", {
        exitCode: 5,
      });
    }

    try {
      const viewerImage = await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll("img")).map((img) => {
          const rect = img.getBoundingClientRect();
          return {
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            naturalWidth: img.naturalWidth || 0,
            naturalHeight: img.naturalHeight || 0,
            src: img.currentSrc || img.getAttribute("src") || "",
          };
        }).filter((item) => item.width >= 200 && item.height >= 200);

        items.sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight));
        return items[0] || null;
      });

      if (
        viewerImage?.naturalWidth &&
        viewerImage?.naturalHeight &&
        (viewerImage.naturalWidth > dimensions.width || viewerImage.naturalHeight > dimensions.height)
      ) {
        dimensions = {
          width: viewerImage.naturalWidth,
          height: viewerImage.naturalHeight,
        };
      }
    } catch {
      // Keep the best-known dimensions from the original image reference.
    }

    return {
      path: filePath,
      contentType,
      source: imageRef.src,
      width: dimensions.width,
      height: dimensions.height,
      captureMethod: "page-download",
    };
  } finally {
    if (viewerOpened) {
      await closeFullSizeViewer(page, siteProfile).catch(() => {});
    }
  }
}

export async function persistImages(page, siteProfile, downloadsDir, prompt, imageRefs, outputDir) {
  const persisted = [];
  const requireFullSize = requiresFullSizeDownload(siteProfile);

  for (const [index, imageRef] of imageRefs.entries()) {
    let fullSizeError = null;

    try {
      if (shouldAttemptFullSizeDownload(imageRef, siteProfile)) {
        try {
          persisted.push(
            await downloadFullSizeImage(
              page,
              siteProfile,
              downloadsDir,
              prompt,
              imageRef,
              outputDir,
              index + 1,
            ),
          );
          continue;
        } catch (error) {
          fullSizeError = error;
        }
      }

      if (fullSizeError && requireFullSize) {
        throw fullSizeError;
      }

      const payload = await fetchImagePayload(page, imageRef);
      const extension = extensionForContentType(payload.contentType);
      const filename = buildImageFilename(prompt, index + 1, extension);
      const filePath = await writeBase64File(outputDir, filename, payload.base64);
      persisted.push({
        path: filePath,
        contentType: payload.contentType,
        source: imageRef.src,
        width: payload.width || imageRef.naturalWidth || imageRef.width,
        height: payload.height || imageRef.naturalHeight || imageRef.height,
        captureMethod: "download",
      });
    } catch (error) {
      if (!imageRef.src.startsWith("blob:")) {
        throw fullSizeError || error;
      }

      try {
        persisted.push(
          await screenshotImageFromPage(page, prompt, imageRef, outputDir, index + 1),
        );
      } catch {
        throw fullSizeError || error;
      }
    }
  }

  return persisted;
}

export async function captureFailureScreenshot(page, screenshotsDir) {
  try {
    const filePath = path.join(
      screenshotsDir,
      `failure-${new Date().toISOString().replace(/[:.]/g, "-")}.png`,
    );
    await fs.mkdir(screenshotsDir, { recursive: true });
    await page.screenshot({ path: filePath, fullPage: true });
    return filePath;
  } catch {
    return null;
  }
}
