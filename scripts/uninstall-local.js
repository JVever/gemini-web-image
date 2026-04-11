#!/usr/bin/env node

import { spawnSync } from "node:child_process";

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

try {
  run("npm", ["uninstall", "-g", "gemini-web-image-cli"]);
} catch {
  // Ignore if the package was not installed globally.
}

console.log("Uninstalled gemini-web-image-cli from the global npm location.");
