import test from "node:test";
import assert from "node:assert/strict";
import { buildDoctorGuidance } from "../src/commands/doctor.js";

test("buildDoctorGuidance prefers the repo-local command", () => {
  const guidance = buildDoctorGuidance(false);

  assert.equal(guidance.preferredCommand, "node ./bin/gemini-web-image.js");
  assert.equal(guidance.localCommand, "node ./bin/gemini-web-image.js");
  assert.equal(guidance.globalCommand, "gemini-web-image");
  assert.match(guidance.examples.login, /^node \.\/bin\/gemini-web-image\.js login$/);
  assert.ok(
    guidance.nextSteps.some((step) => step.includes("npm run install:local")),
  );
});
