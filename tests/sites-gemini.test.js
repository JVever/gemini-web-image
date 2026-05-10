import test from "node:test";
import assert from "node:assert/strict";
import { geminiProvider } from "../src/lib/sites/gemini.js";
import { extractIndirectImageUrl } from "../src/lib/sites/site-utils.js";

const ONE_BY_ONE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=";

test("geminiProvider exposes the unified site provider interface", () => {
  assert.equal(geminiProvider.name, "gemini");
  assert.equal(geminiProvider.displayName, "Gemini");
  assert.equal(typeof geminiProvider.gotoImagePage, "function");
  assert.equal(typeof geminiProvider.detectLoginState, "function");
  assert.equal(typeof geminiProvider.submitPrompt, "function");
  assert.equal(typeof geminiProvider.waitForResults, "function");
  assert.equal(typeof geminiProvider.persistImages, "function");
});

test("extractIndirectImageUrl only accepts plain URL payloads", () => {
  assert.equal(
    extractIndirectImageUrl(Buffer.from("https://example.com/download/image.jpg")),
    "https://example.com/download/image.jpg",
  );
  assert.equal(extractIndirectImageUrl(Buffer.from(ONE_BY_ONE_PNG_BASE64, "base64")), null);
});
