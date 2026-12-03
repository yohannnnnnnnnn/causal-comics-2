import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getConfidencePercent,
  getExtractionNotice,
  normalizeDomain,
  normalizeWarnings,
} from "./questionReview.mjs";

test("maps supported engine hints to the student-facing domains", () => {
  assert.equal(normalizeDomain("physics"), "physics");
  assert.equal(normalizeDomain("Mathematics"), "mathematics");
  assert.equal(normalizeDomain("math"), "mathematics");
  assert.equal(normalizeDomain("coding"), "coding");
  assert.equal(normalizeDomain("programming"), "coding");
  assert.equal(normalizeDomain("biology"), "unknown");
  assert.equal(normalizeDomain(null), "unknown");
});

test("cleans warning strings and safely ignores unsupported entries", () => {
  assert.deepEqual(
    normalizeWarnings(["  Blurry image  ", { message: "Low contrast" }, null, 7, ""]),
    ["Blurry image", "Low contrast"],
  );
  assert.deepEqual(normalizeWarnings(null), []);
});

test("formats valid confidence values and ignores invalid values", () => {
  assert.equal(getConfidencePercent(0.82), 82);
  assert.equal(getConfidencePercent(82), 82);
  assert.equal(getConfidencePercent(0), 0);
  assert.equal(getConfidencePercent(null), null);
  assert.equal(getConfidencePercent(-0.1), null);
  assert.equal(getConfidencePercent(101), null);
});

test("provides graceful notices for failed and empty extraction", () => {
  assert.equal(
    getExtractionNotice({ status: "failed" }, "").kind,
    "error",
  );
  assert.equal(
    getExtractionNotice({ status: "needs_review" }, "   ").kind,
    "empty",
  );
  assert.equal(
    getExtractionNotice({ status: "needs_review" }, "Solve for x").kind,
    "review",
  );
});
