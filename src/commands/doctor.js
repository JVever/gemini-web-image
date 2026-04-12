import { loadRuntimeConfig } from "../lib/config.js";
import { launchBrowser } from "../lib/browser.js";
import { detectLoginState, gotoImagePage } from "../lib/gemini-site.js";

export function buildDoctorGuidance(loggedIn) {
  const localCommand = "node ./bin/gemini-web-image.js";
  const preferredCommand = localCommand;
  const globalCommand = "gemini-web-image";
  const examples = {
    doctor: `${preferredCommand} doctor --json`,
    login: `${preferredCommand} login`,
    generate: `${preferredCommand} gen --prompt "..." --out ./outputs --json`,
    globalDoctor: `${globalCommand} doctor --json`,
    globalLogin: `${globalCommand} login`,
    globalGenerate: `${globalCommand} gen --prompt "..." --out ./outputs --json`,
  };

  return {
    preferredCommand,
    localCommand,
    globalCommand,
    examples,
    nextSteps: loggedIn
      ? [
          `Run \`${examples.generate}\` to generate an image.`,
          `Optional: run \`npm run install:local\` if you want the global \`${globalCommand}\` alias on this machine.`,
        ]
      : [
          `Run \`${examples.login}\` to create or refresh the dedicated Gemini login.`,
          `After login completes, rerun \`${examples.doctor}\` and continue only when \`readyForGeneration\` is true.`,
          `Optional: run \`npm run install:local\` if you want the global \`${globalCommand}\` alias on this machine.`,
        ],
  };
}

export async function runDoctor(options = {}) {
  const config = await loadRuntimeConfig(options);
  const result = {
    success: true,
    platform: process.platform,
    runtimeRoot: config.runtimeRoot,
    chromePath: config.chromePath,
    chromePathSource: config.chromePathSource,
    profileDir: config.profileDir,
    downloadsDir: config.downloadsDir,
    userDownloadsDir: config.userDownloadsDir,
    siteProfilePath: config.siteProfilePath,
    url: config.siteProfile.url,
    headless: config.headless,
    canLaunchBrowser: false,
    loggedIn: false,
    ...buildDoctorGuidance(false),
  };

  const { context, page } = await launchBrowser(config, { headless: options.headless ?? config.headless });

  try {
    result.canLaunchBrowser = true;
    await gotoImagePage(page, config.siteProfile);
    result.loggedIn = await detectLoginState(page, config.siteProfile);
    result.readyForGeneration = result.loggedIn;
    result.currentUrl = page.url();
    Object.assign(result, buildDoctorGuidance(result.loggedIn));
    if (!result.loggedIn) {
      result.message = "Login not detected in the dedicated Gemini profile. Run `node ./bin/gemini-web-image.js login` first.";
    }
    return result;
  } finally {
    await context.close();
  }
}
