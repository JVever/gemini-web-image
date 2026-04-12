import path from "node:path";
import { loadRuntimeConfig } from "../lib/config.js";
import { launchBrowser } from "../lib/browser.js";
import {
  captureFailureScreenshot,
  detectLoginState,
  dismissOptionalUi,
  gotoImagePage,
  persistImages,
  setPrompt,
  snapshotResultImages,
  triggerGeneration,
  waitForNewImages,
} from "../lib/gemini-site.js";
import { CliError } from "../lib/errors.js";

export async function runGenerate(options = {}) {
  const prompt = options.prompt?.trim();
  if (!prompt) {
    throw new CliError("PROMPT_REQUIRED", "A prompt is required for `gen`.", {
      exitCode: 1,
    });
  }

  const config = await loadRuntimeConfig(options);
  const outputDir = path.resolve(options.out || "outputs");
  const { context, page } = await launchBrowser(config, {
    headless: options.headless ?? config.headless,
  });

  try {
    await gotoImagePage(page, config.siteProfile);
    const loggedIn = await detectLoginState(page, config.siteProfile);
    if (!loggedIn) {
      throw new CliError(
        "LOGIN_REQUIRED",
        "Gemini login is required. Run `node ./bin/gemini-web-image.js login` first.",
        { exitCode: 2 },
      );
    }

    await dismissOptionalUi(page, config.siteProfile);
    const beforeImages = await snapshotResultImages(page, config.siteProfile);
    await setPrompt(page, config.siteProfile, prompt);
    await triggerGeneration(page, config.siteProfile);

    const newImages = await waitForNewImages(
      page,
      config.siteProfile,
      beforeImages,
      config.timeoutMs,
      config.pollIntervalMs,
    );
    const images = await persistImages(
      page,
      config.siteProfile,
      [config.downloadsDir, config.userDownloadsDir],
      prompt,
      newImages,
      outputDir,
    );

    return {
      success: true,
      prompt,
      generatedAt: new Date().toISOString(),
      outputDir,
      images,
    };
  } catch (error) {
    const screenshot = await captureFailureScreenshot(page, config.screenshotsDir);
    if (error instanceof CliError && screenshot) {
      error.details = {
        ...(error.details || {}),
        screenshot,
      };
    }
    throw error;
  } finally {
    await context.close();
  }
}
