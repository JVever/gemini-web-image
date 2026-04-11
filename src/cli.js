import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runDoctor } from "./commands/doctor.js";
import { runGenerate } from "./commands/generate.js";
import { runLogin } from "./commands/login.js";
import { normalizeError } from "./lib/errors.js";
import { printHuman, printJson } from "./lib/output.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageJsonPath = path.resolve(__dirname, "..", "package.json");
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
const cliVersion = packageJson.version;

function printHelp() {
  printHuman([
    `gemini-web-image v${cliVersion}`,
    "",
    "A universal CLI wrapper around Gemini web image generation.",
    "For AI/agent usage, prefer `--json` on `doctor`, `status`, and `gen`.",
    "",
    "Commands:",
    "  login                              Open Gemini in a dedicated Chrome profile and persist login",
    "  gen --prompt \"...\" [--out dir]      Generate image(s) from Gemini web UI",
    "  doctor [--json]                    Check Chrome, profile, and login state",
    "  status [--json]                    Alias of doctor",
    "",
    "Options:",
    "  --prompt, -p <text>                Prompt text. If omitted, stdin is used when piped.",
    "  --out, -o <dir>                    Output directory. Default: ./outputs",
    "  --json                             Print JSON to stdout",
    "  --headless                         Run browser in headless mode",
    "  --headed                           Force headed mode",
    "  --timeout-ms <ms>                  Generation timeout in milliseconds",
    "  --url <url>                        Override Gemini image page URL",
    "  --runtime-dir <dir>                Override runtime root (~/.gemini-web-image by default)",
    "  --profile-dir <dir>                Override dedicated Chrome profile directory",
    "  --chrome-path <path>               Override Chrome executable path",
    "  --site-profile <path>              Override site profile JSON",
    "  --version, -v                      Print CLI version",
  ]);
}

async function readStdinIfAvailable() {
  if (process.stdin.isTTY) {
    return "";
  }
  return new Promise((resolve, reject) => {
    let body = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      body += chunk;
    });
    process.stdin.on("end", () => resolve(body.trim()));
    process.stdin.on("error", reject);
  });
}

function parseArgs(argv) {
  const options = {
    json: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const next = argv[index + 1];

    if (!options.command && token && !token.startsWith("-")) {
      options.command = token;
      continue;
    }

    switch (token) {
      case "--json":
        options.json = true;
        break;
      case "--headless":
        options.headless = true;
        break;
      case "--headed":
        options.headless = false;
        break;
      case "--prompt":
      case "-p":
        options.prompt = next;
        index += 1;
        break;
      case "--out":
      case "-o":
        options.out = next;
        index += 1;
        break;
      case "--timeout-ms":
        options.timeoutMs = next;
        index += 1;
        break;
      case "--url":
        options.url = next;
        index += 1;
        break;
      case "--runtime-dir":
        options.runtimeDir = next;
        index += 1;
        break;
      case "--profile-dir":
        options.profileDir = next;
        index += 1;
        break;
      case "--chrome-path":
        options.chromePath = next;
        index += 1;
        break;
      case "--site-profile":
        options.siteProfilePath = next;
        index += 1;
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
      case "--version":
      case "-v":
        options.version = true;
        break;
      default:
        if (!token.startsWith("-") && !options.commandArg && token !== options.command) {
          options.commandArg = token;
        }
        break;
    }
  }

  return options;
}

function printSuccess(result, json) {
  if (json) {
    printJson(result);
    return;
  }

  if (result.images?.length) {
    printHuman([
      "Gemini image generation succeeded.",
      ...result.images.map((image) => `- ${image.path}`),
    ]);
    return;
  }

  printHuman([result.message || "OK"]);
}

function printFailure(error, json) {
  const payload = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      details: error.details || undefined,
    },
  };

  if (json) {
    printJson(payload);
    return;
  }

  const lines = [`[${error.code}] ${error.message}`];
  if (error.details?.hint) {
    lines.push(`Hint: ${error.details.hint}`);
  }
  if (Array.isArray(error.details?.searchedPaths) && error.details.searchedPaths.length) {
    lines.push("Checked browser paths:");
    lines.push(...error.details.searchedPaths.slice(0, 8).map((item) => `- ${item}`));
  }
  if (error.details?.screenshot) {
    lines.push(`Screenshot: ${error.details.screenshot}`);
  }
  printHuman(lines);
}

export async function main(argv = []) {
  const options = parseArgs(argv);

  if (options.version) {
    printHuman([cliVersion]);
    return;
  }

  if (!options.command || options.help || options.command === "help") {
    printHelp();
    return;
  }

  try {
    if (!options.prompt) {
      const promptFromStdin = await readStdinIfAvailable();
      if (promptFromStdin) {
        options.prompt = promptFromStdin;
      }
    }

    let result;
    switch (options.command) {
      case "login":
        result = await runLogin(options);
        break;
      case "gen":
        result = await runGenerate(options);
        break;
      case "doctor":
      case "status":
        result = await runDoctor(options);
        break;
      default:
        throw new Error(`Unknown command: ${options.command}`);
    }

    printSuccess(result, options.json);
  } catch (error) {
    const normalized = normalizeError(error);
    printFailure(normalized, options.json);
    process.exitCode = normalized.exitCode;
  }
}
