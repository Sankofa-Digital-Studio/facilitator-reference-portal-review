import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const patterns = [
  /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{30,}\b/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bAIza[\w-]{35}\b/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{25,}\b/,
];
const flagged = files.filter((file) => {
  const content = readFileSync(file, "utf8");
  return patterns.some((pattern) => pattern.test(content));
});
if (flagged.length) {
  console.error("Potential secrets in:", flagged.join(", "));
  process.exitCode = 1;
} else {
  console.log(`Secret pattern scan passed for ${files.length} tracked files.`);
}
