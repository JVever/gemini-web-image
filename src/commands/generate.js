// @input:    CLI options (prompt, out, provider, ...)
// @output:   { success, provider, prompt, generatedAt, outputDir, images: [...] }
// @rule:     本文件应保持 provider-agnostic；具体抓图/下载逻辑在 lib/sites/<provider>.js。
// @rule:     未登录时不立即报错；headed 模式下交给 login-flow polling 等用户在浏览器里完成登录。

import path from "node:path";
import { loadRuntimeConfig } from "../lib/config.js";
import { launchBrowser } from "../lib/browser.js";
import { CliError } from "../lib/errors.js";
import { waitForUserLogin } from "../lib/login-flow.js";

export async function runGenerate(options = {}) {
  const prompt = options.prompt?.trim();
  if (!prompt) {
    throw new CliError("PROMPT_REQUIRED", "A prompt is required for `gen`.", { exitCode: 1 });
  }

  const config = await loadRuntimeConfig(options);
  const { provider } = config;
  const outputDir = path.resolve(options.out || "outputs");

  const headless = options.headless ?? config.headless;
  const { context, page } = await launchBrowser(config, { headless });

  try {
    await provider.gotoImagePage(page, config.siteProfile);
    let loggedIn = await provider.detectLoginState(page, config.siteProfile);

    if (!loggedIn) {
      if (headless) {
        throw new CliError(
          "LOGIN_REQUIRED",
          `${provider.displayName} login is required and headless mode cannot prompt for it. Run \`node ./bin/web-image.js login --provider ${provider.name}\` once, then retry.`,
          { exitCode: 2 },
        );
      }
      await waitForUserLogin(provider, page, config.siteProfile, {
        timeoutMs: Number(options.loginTimeoutMs) || 300000,
      });
      loggedIn = true;
    }

    await provider.prepareForGeneration(page, config.siteProfile);
    const { beforeImages } = await provider.submitPrompt(page, config.siteProfile, prompt);

    const newImages = await provider.waitForResults(page, config.siteProfile, {
      beforeImages,
      timeoutMs: config.timeoutMs,
      pollIntervalMs: config.pollIntervalMs,
    });

    const images = await provider.persistImages(
      page,
      config.siteProfile,
      {
        downloadDirs: [config.downloadsDir, config.userDownloadsDir],
        downloadsDir: config.downloadsDir,
      },
      prompt,
      newImages,
      outputDir,
    );

    return {
      success: true,
      provider: provider.name,
      prompt,
      generatedAt: new Date().toISOString(),
      outputDir,
      images,
    };
  } catch (error) {
    const screenshot = await provider.captureFailureScreenshot(page, config.screenshotsDir);
    if (error instanceof CliError && screenshot) {
      error.details = { ...(error.details || {}), screenshot };
    }
    throw error;
  } finally {
    await context.close();
  }
}
