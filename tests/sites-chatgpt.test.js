import test from "node:test";
import assert from "node:assert/strict";
import { chatgptProvider } from "../src/lib/sites/chatgpt.js";

test("chatgptProvider exposes the unified site provider interface", () => {
  assert.equal(chatgptProvider.name, "chatgpt");
  assert.equal(chatgptProvider.displayName, "ChatGPT");
  assert.equal(typeof chatgptProvider.gotoImagePage, "function");
  assert.equal(typeof chatgptProvider.detectLoginState, "function");
  assert.equal(typeof chatgptProvider.submitPrompt, "function");
  assert.equal(typeof chatgptProvider.waitForResults, "function");
  assert.equal(typeof chatgptProvider.persistImages, "function");
});

test("applyPromptTemplate substitutes the {prompt} marker", () => {
  const { applyPromptTemplate } = chatgptProvider.__internal;
  assert.equal(
    applyPromptTemplate("Please generate a single image: {prompt}", "a cat"),
    "Please generate a single image: a cat",
  );
});

test("applyPromptTemplate appends the prefix when no marker is present", () => {
  const { applyPromptTemplate } = chatgptProvider.__internal;
  assert.equal(applyPromptTemplate("Generate an image: ", "a cat"), "Generate an image: a cat");
});

test("applyPromptTemplate returns the raw prompt when template is empty", () => {
  const { applyPromptTemplate } = chatgptProvider.__internal;
  assert.equal(applyPromptTemplate("", "a cat"), "a cat");
  assert.equal(applyPromptTemplate(null, "a cat"), "a cat");
});

test("pickPromptTemplate picks one of the configured templates", () => {
  const { pickPromptTemplate } = chatgptProvider.__internal;
  const templates = [
    "Please generate a single image: {prompt}",
    "Create one image based on the following description: {prompt}",
    "Render an image showing: {prompt}",
  ];
  const profile = { promptTemplates: templates };

  for (let i = 0; i < templates.length; i += 1) {
    const fixedRng = () => i / templates.length;
    const picked = pickPromptTemplate(profile, fixedRng);
    assert.equal(picked, templates[i]);
  }
});

test("pickPromptTemplate falls back to legacy promptTemplate string", () => {
  const { pickPromptTemplate } = chatgptProvider.__internal;
  assert.equal(
    pickPromptTemplate({ promptTemplate: "Generate: {prompt}" }),
    "Generate: {prompt}",
  );
});

test("pickPromptTemplate returns null when nothing is configured", () => {
  const { pickPromptTemplate } = chatgptProvider.__internal;
  assert.equal(pickPromptTemplate({}), null);
  assert.equal(pickPromptTemplate({ promptTemplates: [] }), null);
});

test("pickPromptTemplate ignores non-string entries", () => {
  const { pickPromptTemplate } = chatgptProvider.__internal;
  const picked = pickPromptTemplate(
    { promptTemplates: [null, "", 123, "Render: {prompt}"] },
    () => 0,
  );
  assert.equal(picked, "Render: {prompt}");
});

test("default chatgpt site profile ships at least 5 templates and all contain {prompt}", async () => {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const url = await import("node:url");
  const here = path.dirname(url.fileURLToPath(import.meta.url));
  const profilePath = path.resolve(here, "..", "config", "sites", "chatgpt.json");
  const profile = JSON.parse(await fs.readFile(profilePath, "utf8"));

  assert.ok(Array.isArray(profile.promptTemplates), "promptTemplates must be an array");
  assert.ok(profile.promptTemplates.length >= 5, "expected at least 5 templates");
  for (const template of profile.promptTemplates) {
    assert.equal(typeof template, "string");
    assert.ok(template.includes("{prompt}"), `template missing {prompt}: ${template}`);
  }
});
