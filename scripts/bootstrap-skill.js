#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const wantsJson = process.argv.includes("--json");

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
  run("npm", ["install"]);
  run("npm", ["run", "install:local"]);

  const doctorRaw = run("node", ["./bin/gemini-web-image.js", "doctor", "--json"], { capture: true });
  const doctor = JSON.parse(doctorRaw);
  const payload = {
    success: true,
    projectRoot,
    preferredCommand: doctor.preferredCommand || "gemini-web-image",
    doctor,
    steps: doctor.nextSteps || [],
    message: doctor.readyForGeneration
      ? "Skill bootstrap completed. The machine is ready for Gemini image generation."
      : "Skill bootstrap completed, but Gemini login still needs to be finished on this machine.",
  };

  print(payload);
} catch (error) {
  const payload = {
    success: false,
    projectRoot,
    message: error?.message || String(error),
    hint: "Run `npm install` first, then `npm run install:local`, and inspect `gemini-web-image doctor --json`.",
  };
  print(payload);
  process.exitCode = 1;
}
