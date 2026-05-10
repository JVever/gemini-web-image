// @input:    site provider + Playwright Page + siteProfile + optional polling knobs
// @output:   resolves true once detectLoginState returns true; throws LOGIN_TIMEOUT on deadline
// @rule:     headed only — headless 模式没有人能完成登录，调用方必须自行拦截。

import { stderr } from "node:process";
import { CliError } from "./errors.js";

const DEFAULT_POLL_INTERVAL_MS = 3000;
const DEFAULT_TIMEOUT_MS = 300000;

export async function waitForUserLogin(provider, page, siteProfile, options = {}) {
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const announce = options.announce ?? true;

  if (announce) {
    stderr.write(
      `\n[${provider.displayName}] Login required. Please finish login in the dedicated Chrome window that was opened for you.\n`,
    );
    stderr.write(
      `Waiting up to ${Math.round(timeoutMs / 1000)}s for login to complete (press Ctrl+C to cancel).\n\n`,
    );
  }

  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    await page.waitForTimeout(pollIntervalMs);

    try {
      // CRITICAL: do NOT re-navigate during polling — that would interrupt the user's
      // OAuth popup / redirect mid-flow. Just inspect the current page; the provider's
      // detectLoginState already handles auth-domain URLs by returning false.
      const loggedIn = await provider.detectLoginState(page, siteProfile);
      if (!loggedIn) {
        continue;
      }

      // Login succeeded. The user might have landed on a specific conversation or
      // intermediate page; bring them back to the entry URL for a clean new chat.
      // If navigation flips us back to a logged-out state (rare), fall back to polling.
      await provider.gotoImagePage(page, siteProfile).catch(() => {});
      const stillLoggedIn = await provider.detectLoginState(page, siteProfile);
      if (!stillLoggedIn) {
        continue;
      }

      if (announce) {
        stderr.write(`[${provider.displayName}] Login detected. Continuing...\n\n`);
      }
      return true;
    } catch (error) {
      lastError = error;
    }
  }

  throw new CliError(
    "LOGIN_TIMEOUT",
    `Timed out waiting for ${provider.displayName} login after ${Math.round(timeoutMs / 1000)}s.`,
    {
      exitCode: 2,
      details: {
        hint: `Re-run the same command, or run \`node ./bin/web-image.js login --provider ${provider.name}\` to log in explicitly.`,
        lastError: lastError instanceof Error ? lastError.message : undefined,
      },
    },
  );
}
