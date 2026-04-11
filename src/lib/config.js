import fs from "node:fs";
import fsPromises from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveBrowserExecutablePath } from "./browser-discovery.js";
import { CliError } from "./errors.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..", "..");

async function readJson(filePath) {
  return JSON.parse(await fsPromises.readFile(filePath, "utf8"));
}

export async function loadRuntimeConfig(argvOptions = {}) {
  const runtimeRoot =
    argvOptions.runtimeDir ||
    process.env.GEMINI_WEB_IMAGE_RUNTIME_DIR ||
    path.join(os.homedir(), ".gemini-web-image");
  const explicitChromePath =
    argvOptions.chromePath ||
    process.env.GEMINI_WEB_IMAGE_CHROME_PATH ||
    "";
  const chromeResolution = resolveBrowserExecutablePath({
    explicitPath: explicitChromePath,
  });
  const chromePath = chromeResolution.path;
  const profileDir =
    argvOptions.profileDir ||
    process.env.GEMINI_WEB_IMAGE_PROFILE_DIR ||
    path.join(runtimeRoot, "chrome-profile");
  const siteProfilePath =
    argvOptions.siteProfilePath ||
    process.env.GEMINI_WEB_IMAGE_SITE_PROFILE ||
    path.join(projectRoot, "config", "gemini.site.json");

  if (!chromePath || !fs.existsSync(chromePath)) {
    throw new CliError(
      "CHROME_NOT_FOUND",
      explicitChromePath
        ? `Browser executable not found for --chrome-path ${explicitChromePath}`
        : "Could not find a supported Chromium-based browser automatically.",
      {
        exitCode: 2,
        details: {
          searchedPaths: chromeResolution.searchedPaths,
          hint: explicitChromePath
            ? "Pass a valid absolute browser path or a browser command available on PATH."
            : "Install Google Chrome / Chromium / Microsoft Edge / Brave, or pass --chrome-path.",
        },
      },
    );
  }

  const siteProfile = await readJson(siteProfilePath);
  const url =
    argvOptions.url ||
    process.env.GEMINI_WEB_IMAGE_URL ||
    siteProfile.url;

  const headless =
    argvOptions.headless ??
    process.env.GEMINI_WEB_IMAGE_HEADLESS === "1" ??
    false;

  return {
    projectRoot,
    chromePath,
    chromePathSource: chromeResolution.source,
    runtimeRoot,
    profileDir,
    artifactsDir: path.join(runtimeRoot, "artifacts"),
    downloadsDir: path.join(runtimeRoot, "downloads"),
    userDownloadsDir: path.join(os.homedir(), "Downloads"),
    screenshotsDir: path.join(runtimeRoot, "screenshots"),
    siteProfilePath,
    siteProfile: {
      ...siteProfile,
      url,
    },
    timeoutMs: Number(argvOptions.timeoutMs || process.env.GEMINI_WEB_IMAGE_TIMEOUT_MS || 180000),
    pollIntervalMs: 1500,
    headless,
  };
}
