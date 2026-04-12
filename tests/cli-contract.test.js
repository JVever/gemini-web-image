import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

test("doctor --json returns a machine-readable CHROME_NOT_FOUND error", () => {
  const result = spawnSync(
    "node",
    ["./bin/gemini-web-image.js", "doctor", "--json", "--chrome-path", "/definitely/not/a/browser"],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 2);
  assert.equal(result.stderr, "");

  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, "CHROME_NOT_FOUND");
  assert.match(payload.error.message, /Browser executable not found/);
});

test("bootstrap-skill emits JSON without requiring a global install", () => {
  const result = spawnSync(
    "node",
    ["./scripts/bootstrap-skill.js", "--json"],
    {
      cwd: projectRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        GEMINI_WEB_IMAGE_SKIP_NPM_INSTALL: "1",
        GEMINI_WEB_IMAGE_CHROME_PATH: "/definitely/not/a/browser",
      },
    },
  );

  assert.equal(result.status, 1);
  assert.equal(result.stderr, "");

  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.match(
    payload.hint,
    /node \.\/bin\/gemini-web-image\.js doctor --json/,
  );
});
