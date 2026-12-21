import assert from "node:assert/strict";
import test from "node:test";
import { fishSpecies, pickFish } from "../../app/utils/lake";

test("each fish has a reachable range and the last covers the highest possible roll", () => {
  let lower = 0;
  for (const [index, { limit }] of fishSpecies.entries()) {
    assert.ok(limit > lower);
    assert.equal(pickFish(lower), index);
    assert.equal(pickFish(limit - Number.EPSILON), index);
    lower = limit;
  }
  assert.equal(lower, 1);
});
