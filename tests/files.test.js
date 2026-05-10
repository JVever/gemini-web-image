import test from "node:test";
import assert from "node:assert/strict";
import {
  buildImageFilename,
  extensionForContentType,
  sanitizePromptFragment,
} from "../src/lib/files.js";

test("sanitizePromptFragment keeps readable slug", () => {
  const result = sanitizePromptFragment("A cinematic poster of 惠山古镇 !!!");
  assert.equal(result, "a-cinematic-poster-of-惠山古镇");
});

test("extensionForContentType maps common image types", () => {
  assert.equal(extensionForContentType("image/png"), ".png");
  assert.equal(extensionForContentType("image/jpeg"), ".jpg");
  assert.equal(extensionForContentType("image/webp"), ".webp");
});

test("buildImageFilename uses the default web-image prefix when none is given", () => {
  const timestamp = new Date("2026-05-10T10:00:00.000Z");
  const filename = buildImageFilename("Hello World", 2, ".png", timestamp);
  assert.match(filename, /^web-image-2026-05-10T10-00-00-000Z-02-hello-world\.png$/);
});

test("buildImageFilename embeds the provider prefix when given", () => {
  const timestamp = new Date("2026-05-10T10:00:00.000Z");
  assert.match(
    buildImageFilename("Hello World", 1, ".png", timestamp, "gemini"),
    /^gemini-2026-05-10T10-00-00-000Z-01-hello-world\.png$/,
  );
  assert.match(
    buildImageFilename("Hello World", 1, ".png", timestamp, "chatgpt"),
    /^chatgpt-2026-05-10T10-00-00-000Z-01-hello-world\.png$/,
  );
});
