import test from "node:test";
import assert from "node:assert/strict";
import { buildDoctorGuidance } from "../src/commands/doctor.js";

test("buildDoctorGuidance prefers the repo-local command and embeds the provider name", () => {
  const guidance = buildDoctorGuidance(false, "chatgpt");

  assert.equal(guidance.preferredCommand, "node ./bin/web-image.js");
  assert.equal(guidance.localCommand, "node ./bin/web-image.js");
  assert.equal(guidance.globalCommand, "web-image");
  assert.match(guidance.examples.login, /^node \.\/bin\/web-image\.js login --provider chatgpt$/);
  assert.match(guidance.examples.generate, /--provider chatgpt/);
  assert.ok(
    guidance.nextSteps.some((step) => step.includes("npm run install:local")),
  );
});

test("buildDoctorGuidance switches commands when the provider changes", () => {
  const guidance = buildDoctorGuidance(true, "gemini");

  assert.match(guidance.examples.login, /--provider gemini/);
  assert.match(guidance.examples.generate, /--provider gemini/);
});
