#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(projectRoot, "package.json"), "utf8"));
const packageName = packageJson.name;
const packageNamesToRemove = [
  ...new Set(["gemini-web-image", "gemini-web-image-cli", "web-image-cli", packageName]),
];

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    encoding: "utf8",
    shell: false,
  });

  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(" ")}`);
  }
}

for (const removablePackage of packageNamesToRemove) {
  try {
    run("npm", ["uninstall", "-g", removablePackage]);
  } catch {
    // Ignore if the package was not installed globally.
  }
}

console.log("Removed any optional global `web-image` (or legacy `gemini-web-image`) installation from the npm global location.");
