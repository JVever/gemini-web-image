#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const wantsJson = process.argv.includes("--json");
const localCommand = "node ./bin/web-image.js";
const optionalGlobalInstallCommand = "npm run install:local";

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

function print(payload) {
  if (wantsJson) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }

  const lines = [
    payload.message,
    `Project root: ${payload.projectRoot}`,
    `Preferred command: ${payload.preferredCommand}`,
    ...payload.steps.map((step) => `- ${step}`),
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}

try {
  const installWasSkipped = process.env.WEB_IMAGE_SKIP_NPM_INSTALL === "1";
  if (!installWasSkipped) {
    run("npm", ["install"]);
  }

  const doctorRaw = run("node", ["./bin/web-image.js", "doctor", "--json"], { capture: true });
  const doctor = JSON.parse(doctorRaw);
  const steps = [
    installWasSkipped
      ? "Skipped `npm install` because `WEB_IMAGE_SKIP_NPM_INSTALL=1` was set."
      : "Installed local dependencies with `npm install`.",
    `Use \`${localCommand}\` as the default command from this repository checkout.`,
    ...(doctor.nextSteps || []),
    `Optional: run \`${optionalGlobalInstallCommand}\` if you want the global \`web-image\` alias on this machine.`,
  ];
  const payload = {
    success: true,
    projectRoot,
    preferredCommand: doctor.preferredCommand || localCommand,
    localCommand,
    optionalGlobalInstallCommand,
    installMode: "repo-local",
    dependenciesInstalled: !installWasSkipped,
    doctor,
    steps: [...new Set(steps)],
    message: doctor.readyForGeneration
      ? `Skill bootstrap completed. The repository checkout is ready for ${doctor.providerDisplayName || "web"} image generation.`
      : `Skill bootstrap completed, but ${doctor.providerDisplayName || "the default provider"} login still needs to be finished on this machine.`,
  };

  print(payload);
} catch (error) {
  const payload = {
    success: false,
    projectRoot,
    message: error?.message || String(error),
    hint: "Run `npm install`, then inspect `node ./bin/web-image.js doctor --json`. Use `npm run install:local` only if you want a global alias.",
  };
  print(payload);
  process.exitCode = 1;
}
