import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function lookupExecutableOnPath(executableName, platform = process.platform) {
  const command = platform === "win32" ? "where.exe" : "which";

  try {
    const output = execFileSync(command, [executableName], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return output
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function buildMacBrowserCandidates(env) {
  const home = env.HOME || os.homedir();
  return [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    path.join(home, "Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome"),
    path.join(home, "Applications", "Chromium.app", "Contents", "MacOS", "Chromium"),
    path.join(home, "Applications", "Brave Browser.app", "Contents", "MacOS", "Brave Browser"),
    path.join(home, "Applications", "Microsoft Edge.app", "Contents", "MacOS", "Microsoft Edge"),
  ];
}

function buildLinuxBrowserCandidates() {
  return [
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/usr/bin/microsoft-edge-stable",
    "/usr/bin/brave-browser",
    "/snap/bin/chromium",
    "/opt/google/chrome/chrome",
  ];
}

function buildWindowsBrowserCandidates(env) {
  const home = env.USERPROFILE || os.homedir();
  const localAppData = env.LOCALAPPDATA || path.join(home, "AppData", "Local");
  const programFiles = env.ProgramFiles || "C:\\Program Files";
  const programFilesX86 = env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";

  return [
    path.join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(programFiles, "Chromium", "Application", "chrome.exe"),
    path.join(programFilesX86, "Chromium", "Application", "chrome.exe"),
    path.join(localAppData, "Chromium", "Application", "chrome.exe"),
    path.join(programFiles, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    path.join(programFilesX86, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    path.join(localAppData, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    path.join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(localAppData, "Microsoft", "Edge", "Application", "msedge.exe"),
  ];
}

export function getDefaultBrowserCandidates(platform = process.platform, env = process.env) {
  const commandCandidates =
    platform === "win32"
      ? ["chrome.exe", "msedge.exe", "brave.exe"]
      : [
          "google-chrome-stable",
          "google-chrome",
          "chromium-browser",
          "chromium",
          "microsoft-edge-stable",
          "brave-browser",
        ];

  const pathHits = commandCandidates.flatMap((commandName) =>
    lookupExecutableOnPath(commandName, platform),
  );

  if (platform === "darwin") {
    return unique([...pathHits, ...buildMacBrowserCandidates(env)]);
  }

  if (platform === "win32") {
    return unique([...pathHits, ...buildWindowsBrowserCandidates(env)]);
  }

  return unique([...pathHits, ...buildLinuxBrowserCandidates()]);
}

export function resolveBrowserExecutablePath(options = {}) {
  const platform = options.platform || process.platform;
  const env = options.env || process.env;
  const existsSync = options.existsSync || fs.existsSync;
  const explicitPath = options.explicitPath?.trim();

  const resolveExplicitPath = (value) => {
    if (!value) {
      return null;
    }

    if (path.isAbsolute(value)) {
      return existsSync(value) ? value : null;
    }

    const cwdCandidate = path.resolve(value);
    if (existsSync(cwdCandidate)) {
      return cwdCandidate;
    }

    const pathLookup = lookupExecutableOnPath(value, platform)[0];
    return pathLookup || null;
  };

  if (explicitPath) {
    const resolvedPath = resolveExplicitPath(explicitPath);
    return {
      path: resolvedPath,
      source: "explicit",
      searchedPaths: [explicitPath],
    };
  }

  const searchedPaths = getDefaultBrowserCandidates(platform, env);
  const resolvedPath = searchedPaths.find((candidate) => existsSync(candidate)) || null;

  return {
    path: resolvedPath,
    source: "auto",
    searchedPaths,
  };
}
