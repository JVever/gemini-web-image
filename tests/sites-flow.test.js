import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FLOW_ASPECT_RATIOS,
  extractFlowAssetId,
  flowProvider,
  resolveFlowAspectRatio,
  resolveFlowCount,
  resolveFlowModel,
  resolveFlowResolution,
  toOriginalFlowImageUrl,
  validateOptions,
} from "../src/lib/sites/flow.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const flowSiteProfilePath = path.resolve(__dirname, "..", "config", "sites", "flow.json");

test("flowProvider exposes the unified site provider interface", () => {
  assert.equal(flowProvider.name, "flow");
  assert.equal(flowProvider.displayName, "Google Flow");
  assert.equal(flowProvider.defaultUrl, "https://flow.google.com/");
  for (const method of [
    "loadSiteProfile",
    "gotoImagePage",
    "detectLoginState",
    "prepareForGeneration",
    "submitPrompt",
    "waitForResults",
    "persistImages",
    "captureFailureScreenshot",
    "validateOptions",
  ]) {
    assert.equal(typeof flowProvider[method], "function", `missing ${method}`);
  }
});

test("default flow site profile ships expected defaults and selectors", async () => {
  const profile = await flowProvider.loadSiteProfile(flowSiteProfilePath);
  assert.equal(profile.url, "https://flow.google.com/");
  assert.equal(profile.defaultModel, "nano-banana-pro");
  assert.equal(profile.defaultCount, 4);
  assert.equal(profile.defaultResolution, "1k");
  assert.ok(Array.isArray(profile.settingsTriggerSelectors) && profile.settingsTriggerSelectors.length > 0);
  assert.ok(Array.isArray(profile.downloadMenuButtonSelectors) && profile.downloadMenuButtonSelectors.length > 0);
});

test("resolveFlowModel maps aliases and rejects unknown models", () => {
  assert.equal(resolveFlowModel("").canonical, "nano-banana-pro");
  assert.equal(resolveFlowModel("pro").canonical, "nano-banana-pro");
  assert.equal(resolveFlowModel("Nano Banana 2.1").canonical, "nano-banana-2.1");
  assert.equal(resolveFlowModel("lite").canonical, "nano-banana-2-lite");
  assert.throws(
    () => resolveFlowModel("veo-3"),
    (err) => err.code === "INVALID_OPTION",
  );
});

test("resolveFlowAspectRatio normalizes separators and validates against all 14 Flow ratios", () => {
  assert.equal(resolveFlowAspectRatio(undefined), null);
  assert.equal(resolveFlowAspectRatio("3:4"), "3:4");
  assert.equal(resolveFlowAspectRatio("16x9"), "16:9");
  assert.equal(resolveFlowAspectRatio("9/16"), "9:16");
  assert.equal(FLOW_ASPECT_RATIOS.length, 14);
  assert.throws(
    () => resolveFlowAspectRatio("7:13"),
    (err) => err.code === "INVALID_OPTION",
  );
});

test("resolveFlowCount defaults to 4 and enforces 1..4 integer range", () => {
  assert.equal(resolveFlowCount(undefined), 4);
  assert.equal(resolveFlowCount("1"), 1);
  assert.equal(resolveFlowCount(4), 4);
  assert.throws(() => resolveFlowCount(0), (err) => err.code === "INVALID_OPTION");
  assert.throws(() => resolveFlowCount(5), (err) => err.code === "INVALID_OPTION");
  assert.throws(() => resolveFlowCount("2.5"), (err) => err.code === "INVALID_OPTION");
});

test("resolveFlowResolution accepts 1k/2k/4k case-insensitively", () => {
  assert.equal(resolveFlowResolution(undefined), "1k");
  assert.equal(resolveFlowResolution("4K"), "4k");
  assert.equal(resolveFlowResolution("2k"), "2k");
  assert.throws(() => resolveFlowResolution("8k"), (err) => err.code === "INVALID_OPTION");
});

test("extractFlowAssetId and toOriginalFlowImageUrl handle Flow /asb/ URLs", () => {
  const thumb = "https://flow.google.com/asb/ANqvLOabc123_XYZ=s512-rw?authuser=0";
  assert.equal(extractFlowAssetId(thumb), "ANqvLOabc123_XYZ");
  assert.equal(
    toOriginalFlowImageUrl(thumb),
    "https://flow.google.com/asb/ANqvLOabc123_XYZ=s0?authuser=0",
  );
  assert.equal(
    toOriginalFlowImageUrl("https://flow.google.com/asb/ANqvLOabc123_XYZ=s0?authuser=0"),
    "https://flow.google.com/asb/ANqvLOabc123_XYZ=s0?authuser=0",
  );
  assert.equal(
    toOriginalFlowImageUrl("https://flow.google.com/asb/ANqvLOabc123_XYZ?authuser=0"),
    "https://flow.google.com/asb/ANqvLOabc123_XYZ=s0?authuser=0",
  );
});

test("validateOptions returns normalized defaults and verifies reference file existence", async () => {
  const profile = await flowProvider.loadSiteProfile(flowSiteProfilePath);
  const resolved = validateOptions({ project: "Onboarding Hero Assets", aspectRatio: "3:4", resolution: "4k" }, profile);
  assert.equal(resolved.projectName, "Onboarding Hero Assets");
  assert.equal(resolved.model, "nano-banana-pro");
  assert.equal(resolved.count, 4);
  assert.equal(resolved.aspectRatio, "3:4");
  assert.equal(resolved.resolution, "4k");
  assert.deepEqual(resolved.refs, []);

  assert.throws(
    () => validateOptions({ refs: ["/does/not/exist.png"] }, profile),
    (err) => err.code === "REF_NOT_FOUND",
  );
});
