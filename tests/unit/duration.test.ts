import test from "node:test";
import assert from "node:assert/strict";
import { formatTime, sessionSeconds, toMinutes } from "../../app/utils/duration";

test("countdowns switch formats at the hour", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(3690), "01:01:30");
  assert.equal(formatTime(3599), "59:59");
  assert.equal(formatTime(86400), "24:00:00");
});

test("custom input supports a full day and rejects invalid combinations", () => {
  assert.equal(toMinutes(0, 1), 1);
  assert.equal(toMinutes(24, 0), 1440);
  assert.equal(toMinutes(2, 35), 155);
  for (const [h, m] of [
    [0, 0],
    [24, 1],
    [5, 60],
    [-1, 0],
    [1, -1],
    [1, 2.5],
    ["", 1],
    [1, ""],
  ] as const) {
    assert.equal(toMinutes(h, m), null);
  }
});

test("remaining time is aligned to the deadline even if the browser suspended callbacks", () => {
  assert.equal(sessionSeconds(1000, 61000, 1001), 60);
  assert.equal(sessionSeconds(1000, 61000, 60999), 1);
  assert.equal(sessionSeconds(1000, 61000, 87000), 0);
  assert.equal(sessionSeconds(1000, null, 6999), 5);
});
