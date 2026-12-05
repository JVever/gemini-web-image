import { chromium } from "playwright-core";
import { ensureDir } from "./files.js";

export async function launchBrowser(config, overrides = {}) {
  await ensureDir(config.runtimeRoot);
  await ensureDir(config.profileDir);
  await ensureDir(config.artifactsDir);
  await ensureDir(config.downloadsDir);
  await ensureDir(config.screenshotsDir);

  const cdpUrl = overrides.cdpUrl ?? config.cdpUrl;
  if (cdpUrl) {
    const browser = await chromium.connectOverCDP(cdpUrl);
    const baseContext = browser.contexts()[0] ?? (await browser.newContext({ acceptDownloads: true }));
    const page = await baseContext.newPage();
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(30000);
    // Wrap context.close so we only close the tab we opened and detach cleanly without killing user's Chrome.
    const context = {
      close: async () => {
        await page.close().catch(() => {});
        await browser.close().catch(() => {});
      },
    };
    return { context, page };
  }

  const context = await chromium.launchPersistentContext(config.profileDir, {
    executablePath: config.chromePath,
    headless: overrides.headless ?? config.headless,
    acceptDownloads: true,
    downloadsPath: config.downloadsDir,
    viewport: { width: 1440, height: 1080 },
    args: [
      "--disable-blink-features=AutomationControlled",
      "--disable-features=Translate",
      "--start-maximized",
    ],
  });

  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(30000);

  if (!(overrides.headless ?? config.headless)) {
    await page.bringToFront().catch(() => {});
  }

  return { context, page };
}
