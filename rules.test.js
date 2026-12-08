import test from "node:test";
import assert from "node:assert/strict";
import { assessResult, approvalProblem } from "./rules.js";

test("cohort metrics cannot qualify for an individual distinction", () => {
  assert.equal(assessResult({ metric: "pass", passes: "18", eligible: "24" }).text, "75% (18 of 24 eligible learners)");
  assert.equal(assessResult({ metric: "average", result: "82" }).distinction, false);
  for (const eligible of ["0", "17", "2.5"]) assert.ok(assessResult({ metric: "pass", passes: "18", eligible }).error);
});
test("distinction requires both verifications and a named policy", () => {
  const data = { metric: "individual", result: "81", threshold: "80", body: "Example Board", policy: "Demo rule", markVerified: true, ruleVerified: true };
  assert.equal(assessResult(data).distinction, true);
  for (const change of [{ policy: "" }, { markVerified: false }, { ruleVerified: false }, { result: "79" }]) {
    assert.equal(assessResult({ ...data, ...change }).distinction, false);
  }
});
test("approval requires explicit decision and chronological evidence", () => {
  const data = { subject: "Example", semester: "1", role: "Facilitated", finding: "Observed practice", evidence: "DEMO-01", evidenceDate: "2026-02-01", reviewer: "Example Reviewer", reviewDate: "2026-02-02", endorsement: "No endorsement", allocation: true };
  assert.equal(approvalProblem(data, {}), "");
  assert.ok(approvalProblem({ ...data, endorsement: "" }, {}));
  assert.ok(approvalProblem({ ...data, evidenceDate: "2026-02-03" }, {}));
});
