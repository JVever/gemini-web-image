// @input:    CLI options (provider, ...)
// @output:   login result with provider, profileDir, persisted login flag
// @rule:     login 永远 headed；polling detectLoginState 直到 true 或超时，无需用户在终端按 Enter。

import { loadRuntimeConfig } from "../lib/config.js";
import { launchBrowser } from "../lib/browser.js";
import { waitForUserLogin } from "../lib/login-flow.js";

export async function runLogin(options = {}) {
  const config = await loadRuntimeConfig({ ...options, headless: false });
  const { context, page } = await launchBrowser(config, { headless: false });

  try {
    await config.provider.gotoImagePage(page, config.siteProfile);
    const initiallyLoggedIn = await config.provider.detectLoginState(page, config.siteProfile);

    if (!initiallyLoggedIn) {
      await waitForUserLogin(config.provider, page, config.siteProfile, {
        timeoutMs: Number(options.loginTimeoutMs) || 600000,
      });
    }

    return {
      success: true,
      provider: config.providerName,
      runtimeRoot: config.runtimeRoot,
      profileDir: config.profileDir,
      url: page.url(),
      alreadyLoggedIn: initiallyLoggedIn,
      message: initiallyLoggedIn
        ? `Already logged in to ${config.provider.displayName}.`
        : `Login confirmed and persisted in the dedicated ${config.provider.displayName} profile.`,
    };
  } finally {
    await context.close();
  }
}
