import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROVIDER,
  getProvider,
  listProviders,
  resolveDefaultProviderName,
} from "../src/lib/sites/registry.js";

test("DEFAULT_PROVIDER is chatgpt", () => {
  assert.equal(DEFAULT_PROVIDER, "chatgpt");
});

test("listProviders includes chatgpt and gemini", () => {
  const names = listProviders().map((item) => item.name);
  assert.deepEqual(names.sort(), ["chatgpt", "gemini"]);
});

test("getProvider returns the matching provider object", () => {
  const chatgpt = getProvider("chatgpt");
  assert.equal(chatgpt.name, "chatgpt");
  assert.equal(chatgpt.displayName, "ChatGPT");
  assert.equal(typeof chatgpt.detectLoginState, "function");
  assert.equal(typeof chatgpt.persistImages, "function");

  const gemini = getProvider("gemini");
  assert.equal(gemini.name, "gemini");
  assert.equal(gemini.displayName, "Gemini");
});

test("getProvider falls back to default when name is empty", () => {
  const provider = getProvider("");
  assert.equal(provider.name, DEFAULT_PROVIDER);
});

test("getProvider throws UNKNOWN_PROVIDER for an unregistered name", () => {
  assert.throws(
    () => getProvider("not-a-real-provider"),
    (error) => error.code === "UNKNOWN_PROVIDER",
  );
});

test("resolveDefaultProviderName respects valid env values, falls back otherwise", () => {
  assert.equal(resolveDefaultProviderName(""), DEFAULT_PROVIDER);
  assert.equal(resolveDefaultProviderName("not-a-real-provider"), DEFAULT_PROVIDER);
  assert.equal(resolveDefaultProviderName("gemini"), "gemini");
  assert.equal(resolveDefaultProviderName("CHATGPT"), "chatgpt");
});
