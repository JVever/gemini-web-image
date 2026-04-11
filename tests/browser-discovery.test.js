import test from "node:test";
import assert from "node:assert/strict";
import { getDefaultBrowserCandidates, resolveBrowserExecutablePath } from "../src/lib/browser-discovery.js";

test("getDefaultBrowserCandidates includes known macOS browser locations", () => {
  const candidates = getDefaultBrowserCandidates("darwin", {});
  assert.ok(candidates.includes("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"));
  assert.ok(candidates.includes("/Applications/Chromium.app/Contents/MacOS/Chromium"));
});

test("resolveBrowserExecutablePath prefers an explicit absolute path", () => {
  const result = resolveBrowserExecutablePath({
    explicitPath: "/custom/browser",
    existsSync: (value) => value === "/custom/browser",
  });

  assert.equal(result.path, "/custom/browser");
  assert.equal(result.source, "explicit");
});

test("resolveBrowserExecutablePath falls back to auto-discovered paths", () => {
  const result = resolveBrowserExecutablePath({
    platform: "linux",
    existsSync: (value) => value === "/usr/bin/google-chrome",
  });

  assert.equal(result.path, "/usr/bin/google-chrome");
  assert.equal(result.source, "auto");
});
