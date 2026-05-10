import test from "node:test";
import assert from "node:assert/strict";
import { waitForUserLogin } from "../src/lib/login-flow.js";

function makeFakePage() {
  let url = "https://example.com/login";
  return {
    url: () => url,
    setUrl: (next) => { url = next; },
    waitForTimeout: async (ms) => {
      // Speed tests up — but still yield once so the polling loop can iterate.
      await new Promise((resolve) => setImmediate(resolve));
      void ms;
    },
  };
}

function makeFakeProvider(detectQueue, options = {}) {
  let gotoCalls = 0;
  const detectCalls = [];
  return {
    name: options.name || "fake",
    displayName: options.displayName || "Fake",
    gotoImagePage: async () => {
      gotoCalls += 1;
    },
    detectLoginState: async () => {
      const next = detectQueue.shift();
      detectCalls.push(next);
      return next ?? false;
    },
    _gotoCalls: () => gotoCalls,
    _detectCalls: () => detectCalls,
  };
}

test("waitForUserLogin returns true once detectLoginState becomes true", async () => {
  const page = makeFakePage();
  // detectLoginState returns false twice, then true (then a confirm-true after gotoImagePage).
  const provider = makeFakeProvider([false, false, true, true]);

  const result = await waitForUserLogin(provider, page, {}, {
    pollIntervalMs: 1,
    timeoutMs: 5000,
    announce: false,
  });

  assert.equal(result, true);
  // Provider should have been re-navigated exactly once (after login confirmed),
  // never during the false-polling loop — that's the bug-fix invariant.
  assert.equal(provider._gotoCalls(), 1);
});

test("waitForUserLogin throws LOGIN_TIMEOUT when detectLoginState never returns true", async () => {
  const page = makeFakePage();
  const provider = makeFakeProvider([false, false, false, false, false, false]);

  await assert.rejects(
    () => waitForUserLogin(provider, page, {}, {
      pollIntervalMs: 1,
      timeoutMs: 30,
      announce: false,
    }),
    (error) => error.code === "LOGIN_TIMEOUT" && error.exitCode === 2,
  );
  // Should not navigate at all if login never succeeds.
  assert.equal(provider._gotoCalls(), 0);
});

test("waitForUserLogin keeps polling if confirm-after-goto flips back to false", async () => {
  const page = makeFakePage();
  // First a false (poll), then true (initial detect), then false on the confirm-after-goto
  // (simulating a redirect that kicked the user out). Then false → false → true → true (real login).
  const provider = makeFakeProvider([false, true, false, false, false, true, true]);

  const result = await waitForUserLogin(provider, page, {}, {
    pollIntervalMs: 1,
    timeoutMs: 5000,
    announce: false,
  });

  assert.equal(result, true);
  // Two navigations: one when first detected loggedIn (which then flipped back),
  // one when the second detection both polled true and confirm-true.
  assert.equal(provider._gotoCalls(), 2);
});
