#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(projectRoot, "package.json"), "utf8"));
const packageName = packageJson.name;
const packageNamesToRemove = [
  ...new Set(["gemini-web-image", "gemini-web-image-cli", "web-image-cli", packageName]),
];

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
    ? path.join(prefix, "web-image.cmd")
    : path.join(prefix, "bin", "web-image");
}

for (const removablePackage of packageNamesToRemove) {
  try {
    run("npm", ["uninstall", "-g", removablePackage]);
  } catch {
    // Ignore the first install case.
  }
}

run("npm", ["install", "-g", projectRoot]);

console.log("");
console.log(`Optional global install completed for ${packageName} from ${projectRoot}.`);
console.log(`Expected command path: ${getGlobalCommandPath()}`);
console.log("Repository-local usage remains the default. Use this only when you want the global `web-image` alias.");
