import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { loadRuntimeConfig } from "../lib/config.js";
import { launchBrowser } from "../lib/browser.js";
import { detectLoginState, gotoImagePage } from "../lib/gemini-site.js";

export async function runLogin(options = {}) {
  const config = await loadRuntimeConfig({ ...options, headless: false });
  const { context, page } = await launchBrowser(config, { headless: false });

  try {
    await gotoImagePage(page, config.siteProfile);
    output.write("\nGemini page opened in a dedicated Chrome profile.\n");
    output.write("Please finish login manually in the browser window, then press Enter here.\n\n");

    const rl = readline.createInterface({ input, output });
    await rl.question("");
    rl.close();

    await gotoImagePage(page, config.siteProfile);
    const loggedIn = await detectLoginState(page, config.siteProfile);

    return {
      success: loggedIn,
      runtimeRoot: config.runtimeRoot,
      profileDir: config.profileDir,
      url: page.url(),
      message: loggedIn
        ? "Login confirmed and persisted in the dedicated Chrome profile."
        : "Login was not detected. Re-run `node ./bin/gemini-web-image.js login` after completing login in the browser.",
    };
  } finally {
    await context.close();
  }
}
