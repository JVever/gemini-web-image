// @input:    provider name string; site provider modules under ./
// @output:   { listProviders, getProvider, DEFAULT_PROVIDER }
// @rule:     新增/移除 provider 时同步更新 PROVIDERS map 和 ../sites/_INDEX.md。

import { CliError } from "../errors.js";
import { geminiProvider } from "./gemini.js";
import { chatgptProvider } from "./chatgpt.js";
import { flowProvider } from "./flow.js";

export const DEFAULT_PROVIDER = "chatgpt";

const PROVIDERS = new Map([
  [chatgptProvider.name, chatgptProvider],
  [geminiProvider.name, geminiProvider],
  [flowProvider.name, flowProvider],
]);

export function listProviders() {
  return [...PROVIDERS.values()].map((provider) => ({
    name: provider.name,
    displayName: provider.displayName,
    defaultUrl: provider.defaultUrl,
  }));
}

export function getProvider(name) {
  const resolved = (name || DEFAULT_PROVIDER).toLowerCase();
  const provider = PROVIDERS.get(resolved);
  if (!provider) {
    throw new CliError(
      "UNKNOWN_PROVIDER",
      `Unknown provider: ${name}. Available: ${[...PROVIDERS.keys()].join(", ")}`,
      { exitCode: 1 },
    );
  }
  return provider;
}

export function resolveDefaultProviderName(envValue) {
  const fromEnv = (envValue || "").trim().toLowerCase();
  if (fromEnv && PROVIDERS.has(fromEnv)) {
    return fromEnv;
  }
  return DEFAULT_PROVIDER;
}
