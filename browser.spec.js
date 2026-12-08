import { test, expect } from "@playwright/test";

test("endorsement, assessment and print workflow", async ({ page, browserName }, info) => {
  await page.addInitScript(() => { window.printCalls = 0; window.print = () => { window.printCalls++; }; });
  await page.goto("/");
  const field = (name) => page.locator(`[name="${name}"]`);
  const preview = page.locator("#printable");
  const status = page.locator("#status");
  const printOutput = async (label) => {
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("form")).toBeHidden();
    await expect(preview).toContainText("Synthetic demonstration");
    await expect(status).toBeVisible();
    await expect(status).toHaveText(label);
    if (browserName === "chromium") await page.pdf({ path: info.outputPath(`${label}-${Date.now()}.pdf`) });
    await page.emulateMedia({ media: "screen" });
  };
  await expect(field("endorsement")).toHaveValue("");
  await expect(field("finding")).toHaveValue("");
  await page.getByRole("button", { name: "Approve example" }).click();
  await expect(status).toHaveText("DRAFT");
  await page.getByRole("button", { name: "Print review" }).click();
  await expect.poll(() => page.evaluate(() => window.printCalls)).toBe(1);
  await printOutput("DRAFT");

  await field("metric").selectOption("pass");
  await field("passes").fill("18");
  await field("eligible").fill("24");
  await expect(preview).toContainText("75% (18 of 24 eligible learners)");
  await field("eligible").fill("17");
  await expect(preview).not.toContainText("eligible learners");
  await field("metric").selectOption("average");
  await field("result").fill("82");
  await expect(preview).toContainText("Cohort average: 82%");
  await expect(preview).not.toContainText("Distinction");
  await field("metric").selectOption("individual");
  await field("result").fill("81");
  await field("body").fill("Example Board");
  await field("threshold").fill("80");
  await field("markVerified").check();
  await field("ruleVerified").check();
  await expect(preview).not.toContainText("Distinction");
  await field("policy").fill("DEMO-RULE-80");
  await expect(preview).toContainText("Distinction");
  await field("result").fill("79");
  await expect(preview).not.toContainText("Distinction");
  await field("result").fill("81");
  await field("markVerified").uncheck();
  await expect(preview).not.toContainText("Distinction");
  await field("markVerified").check();

  for (const [name, value] of Object.entries({
    subject: "Example Subject", finding: "Learners explained the example.",
    evidence: "DEMO-OBS-01", evidenceDate: "2026-02-01",
    reviewer: "Example Reviewer", reviewDate: "2026-02-02",
  })) await field(name).fill(value);
  await field("semester").selectOption("1");
  await field("role").selectOption("Facilitated");
  await field("allocation").check();
  await field("endorsement").selectOption("No endorsement");
  await page.getByRole("button", { name: "Approve example" }).click();
  await expect(status).toHaveText("Approved example");
  await expect(preview).toContainText("No endorsement");
  await printOutput("Approved example");
  await field("finding").fill("Revised synthetic finding.");
  await printOutput("DRAFT");
  await page.getByRole("button", { name: "Reset example" }).click();
  await expect(field("endorsement")).toHaveValue("");
  await expect(preview).not.toContainText("Revised synthetic finding.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
