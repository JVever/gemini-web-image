import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  extractIndirectImageUrl,
  persistImages,
  shouldAttemptFullSizeDownload,
} from "../src/lib/gemini-site.js";

const ONE_BY_ONE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=";

test("shouldAttemptFullSizeDownload prefers viewer download when selectors and capture id exist", () => {
  const siteProfile = {
    fullSizeDownloadButtonSelectors: ["button[data-test-id='download-generated-image-button']"],
  };

  assert.equal(
    shouldAttemptFullSizeDownload(
      { src: "https://lh3.googleusercontent.com/generated-preview", captureId: "gwi-1" },
      siteProfile,
    ),
    true,
  );
  assert.equal(
    shouldAttemptFullSizeDownload(
      { src: "blob:https://gemini.google.com/generated-preview" },
      siteProfile,
    ),
    false,
  );
  assert.equal(
    shouldAttemptFullSizeDownload(
      { src: "https://lh3.googleusercontent.com/generated-preview", captureId: "gwi-1" },
      {},
    ),
    false,
  );
});

test("extractIndirectImageUrl only accepts plain URL payloads", () => {
  assert.equal(
    extractIndirectImageUrl(Buffer.from("https://example.com/download/image.jpg")),
    "https://example.com/download/image.jpg",
  );
  assert.equal(extractIndirectImageUrl(Buffer.from(ONE_BY_ONE_PNG_BASE64, "base64")), null);
});

test("persistImages writes data URLs with the site profile argument in the new position", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "gemini-web-image-"));

  try {
    const images = await persistImages(
      {},
      {},
      outputDir,
      "Tiny PNG",
      [{ src: `data:image/png;base64,${ONE_BY_ONE_PNG_BASE64}` }],
      outputDir,
    );

    assert.equal(images.length, 1);
    assert.equal(images[0].captureMethod, "download");
    assert.equal(images[0].contentType, "image/png");

    const stat = await fs.stat(images[0].path);
    assert.ok(stat.size > 0);
  } finally {
    await fs.rm(outputDir, { recursive: true, force: true });
  }
});
