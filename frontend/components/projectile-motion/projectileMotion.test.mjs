import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateProjectileMotion,
  getNiceTicks,
  sampleProjectileMotion,
  validateProjectileConfig,
} from "./projectileMotion.mjs";

const reference = { initial_velocity: 20, angle_degrees: 45, gravity: 9.81 };
function near(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance);
}

test("matches the backend reference case", () => {
  const motion = calculateProjectileMotion(reference);
  assert.equal(motion.valid, true);
  near(motion.results.flight_time, 2.8832, 0.0001);
  near(motion.results.maximum_height, 10.1937, 0.0001);
  near(motion.results.horizontal_range, 40.7747, 0.0001);
});

test("samples apex and landing points deterministically", () => {
  const { results } = calculateProjectileMotion(reference);
  const apex = sampleProjectileMotion(results, results.time_to_apex);
  const landing = sampleProjectileMotion(results, results.flight_time);
  near(apex.x, results.horizontal_range / 2);
  near(apex.y, results.maximum_height);
  near(apex.vy, 0);
  near(landing.x, results.horizontal_range);
  near(landing.y, 0);
  near(landing.vy, -results.initial_vertical_velocity);
  assert.deepEqual(calculateProjectileMotion(reference), calculateProjectileMotion(reference));
});

test("safely handles zero velocity and horizontal launch", () => {
  const stationary = calculateProjectileMotion({ initial_velocity: 0, angle_degrees: 45, gravity: 9.81 });
  const horizontal = calculateProjectileMotion({ initial_velocity: 20, angle_degrees: 0, gravity: 9.81 });
  for (const results of [stationary.results, horizontal.results]) {
    assert.equal(results.flight_time, 0);
    assert.equal(results.maximum_height, 0);
    assert.equal(results.horizontal_range, 0);
    assert.ok(Object.values(results).every(Number.isFinite));
  }
  assert.deepEqual(sampleProjectileMotion(horizontal.results), { time: 0, x: 0, y: 0, vx: 20, vy: 0 });
});

test("handles vertical launch and clamps sample times", () => {
  const vertical = calculateProjectileMotion({ initial_velocity: 20, angle_degrees: 90, gravity: 9.81 });
  assert.equal(vertical.valid, true);
  assert.equal(vertical.results.horizontal_range, 0);
  near(sampleProjectileMotion(vertical.results, -2).time, 0);
  near(sampleProjectileMotion(vertical.results, 100).time, vertical.results.flight_time);
  near(sampleProjectileMotion(vertical.results, vertical.results.time_to_apex).y, vertical.results.maximum_height);
});

test("rejects invalid values without producing a simulation", () => {
  const invalidConfigs = [
    { initial_velocity: -1, angle_degrees: 45, gravity: 9.81 },
    { initial_velocity: 201, angle_degrees: 45, gravity: 9.81 },
    { initial_velocity: 20, angle_degrees: 91, gravity: 9.81 },
    { initial_velocity: 20, angle_degrees: 45, gravity: 0 },
    { initial_velocity: 20, angle_degrees: 45, gravity: Number.NaN },
    { initial_velocity: Number.POSITIVE_INFINITY, angle_degrees: 45, gravity: 9.81 },
  ];
  for (const config of invalidConfigs) {
    assert.ok(validateProjectileConfig(config));
    assert.equal(calculateProjectileMotion(config).valid, false);
  }
  assert.equal(calculateProjectileMotion(null).valid, false);
});

test("generates stable axis ticks for normal and degenerate scales", () => {
  assert.deepEqual(getNiceTicks(0), [0]);
  assert.deepEqual(getNiceTicks(9.8), [0, 2, 4, 6, 8]);
  assert.deepEqual(getNiceTicks(0.9), [0, 0.2, 0.4, 0.6, 0.8]);
  assert.deepEqual(getNiceTicks(Number.NaN), [0]);
});

test("safely handles malformed simulation results", () => {
  const empty = { time: 0, x: 0, y: 0, vx: 0, vy: 0 };

  assert.deepEqual(sampleProjectileMotion(null), empty);
  assert.deepEqual(sampleProjectileMotion({}), empty);

  assert.deepEqual(sampleProjectileMotion({
    flight_time: 2,
    horizontal_velocity: NaN,
    initial_vertical_velocity: 10,
    gravity: 9.81,
  }), empty);

  assert.deepEqual(sampleProjectileMotion({
    flight_time: -2,
    horizontal_velocity: 10,
    initial_vertical_velocity: 10,
    gravity: 9.81,
  }), empty);
});
test("defaults non-finite sample times to the launch state", () => {
  const results = {
    flight_time: 2,
    horizontal_velocity: 10,
    initial_vertical_velocity: 10,
    gravity: 9.81,
  };

  const launchState = {
    time: 0,
    x: 0,
    y: 0,
    vx: 10,
    vy: 10,
  };

  assert.deepEqual(sampleProjectileMotion(results, NaN), launchState);
  assert.deepEqual(sampleProjectileMotion(results, Infinity), launchState);
  assert.deepEqual(sampleProjectileMotion(results, -Infinity), launchState);
});
test("handles invalid axis tick counts safely", () => {
  assert.deepEqual(getNiceTicks(9.8, 0), [0]);
  assert.deepEqual(getNiceTicks(9.8, -5), [0]);
  assert.deepEqual(getNiceTicks(9.8, NaN), [0, 2, 4, 6, 8]);
  assert.deepEqual(getNiceTicks(9.8, Infinity), [0, 2, 4, 6, 8]);
  assert.ok(getNiceTicks(9.8, 100).length <= 11);
});