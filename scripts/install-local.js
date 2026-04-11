#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    stdio: options.capture ? ["ignore", "pipe", "pipe"] : "inherit",
    encoding: "utf8",
    shell: false,
  });

  if (result.status !== 0) {
    const stderr = result.stderr?.trim();
    throw new Error(stderr || `Command failed: ${command} ${args.join(" ")}`);
  }

  return result.stdout?.trim() || "";
}

function getGlobalCommandPath() {
  const prefix = run("npm", ["prefix", "-g"], { capture: true });
  return process.platform === "win32"
    ? path.join(prefix, "gemini-web-image.cmd")
    : path.join(prefix, "bin", "gemini-web-image");
}

try {
  run("npm", ["uninstall", "-g", "gemini-web-image-cli"]);
} catch {
  // Ignore the first install case.
}

run("npm", ["install", "-g", projectRoot]);

console.log("");
console.log(`Installed gemini-web-image globally from ${projectRoot}.`);
console.log(`Expected command path: ${getGlobalCommandPath()}`);
