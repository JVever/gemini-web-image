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

test("buildImageFilename includes timestamp serial and prompt fragment", () => {
  const timestamp = new Date("2026-04-07T10:00:00.000Z");
  const filename = buildImageFilename("Hello World", 2, ".png", timestamp);
  assert.match(filename, /^gemini-2026-04-07T10-00-00-000Z-02-hello-world\.png$/);
});
