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
    ["./bin/web-image.js", "doctor", "--json", "--chrome-path", "/definitely/not/a/browser"],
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

test("doctor accepts --provider gemini and reports the gemini provider on failure", () => {
  const result = spawnSync(
    "node",
    [
      "./bin/web-image.js",
      "doctor",
      "--provider",
      "gemini",
      "--json",
      "--chrome-path",
      "/definitely/not/a/browser",
    ],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 2);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, "CHROME_NOT_FOUND");
});

test("doctor --all-providers exits non-zero when every provider fails", () => {
  const result = spawnSync(
    "node",
    [
      "./bin/web-image.js",
      "doctor",
      "--all-providers",
      "--json",
      "--chrome-path",
      "/definitely/not/a/browser",
    ],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.notEqual(result.status, 0);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.ok(Array.isArray(payload.providers));
  assert.ok(payload.providers.every((item) => item.success === false));
});

test("doctor errors on an unknown provider", () => {
  const result = spawnSync(
    "node",
    ["./bin/web-image.js", "doctor", "--provider", "not-a-real-provider", "--json"],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.notEqual(result.status, 0);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, "UNKNOWN_PROVIDER");
});

test("--help mentions both providers", () => {
  const result = spawnSync(
    "node",
    ["./bin/web-image.js", "--help"],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /chatgpt/);
  assert.match(result.stdout, /gemini/);
  assert.match(result.stdout, /--provider/);
  assert.match(result.stdout, /--login-timeout-ms/);
});

test("gen rejects --login-timeout-ms before launching browser when prompt is missing", () => {
  // Confirms the flag is parsed (does not error as unknown option) and PROMPT_REQUIRED still wins
  // when the user forgets the prompt. Validates parser without spinning up Chrome.
  const result = spawnSync(
    "node",
    ["./bin/web-image.js", "gen", "--login-timeout-ms", "1000", "--json"],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 1);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, "PROMPT_REQUIRED");
});

test("--version prints the package.json version", () => {
  const result = spawnSync(
    "node",
    ["./bin/web-image.js", "--version"],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout.trim(), /^\d+\.\d+\.\d+$/);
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
        WEB_IMAGE_SKIP_NPM_INSTALL: "1",
        WEB_IMAGE_CHROME_PATH: "/definitely/not/a/browser",
      },
    },
  );

  assert.equal(result.status, 1);
  assert.equal(result.stderr, "");

  const payload = JSON.parse(result.stdout);
  assert.equal(payload.success, false);
  assert.match(
    payload.hint,
    /node \.\/bin\/web-image\.js doctor --json/,
  );
});
