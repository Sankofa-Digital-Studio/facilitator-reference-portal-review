import { test, expect } from "@playwright/test";

test("endorsement, assessment and print workflow", async ({ page, browserName }, info) => {
  await page.addInitScript(() => { window.printCalls = 0; window.print = () => { window.printCalls++; }; });
  await page.goto("/demo.html");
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

test("Welkom draft, register, endorsement and A4 printing", async ({ page, browserName }, info) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && /Content Security Policy/.test(message.text())) errors.push(message.text());
  });
  await page.addInitScript(() => { window.printCalls = 0; window.print = () => { window.printCalls++; }; });
  await page.goto("/");
  const draft = page.locator("#printable-letter-area");
  const field = name => page.locator(`#subject-record-form [name="${name}"]`);
  await expect(page.getByLabel("Facilitator name")).toHaveValue("");
  await expect(page.locator("#letter-conduct-para")).toBeEmpty();
  await page.getByLabel("Facilitator name").fill("Avery Example");
  await page.getByRole("button", { name: "View draft", exact: true }).click();
  await expect(draft).toBeVisible();
  await expect(draft).toContainText("Avery Example");
  await expect(draft).toContainText("Endorsement pending MTBS review");
  await expect(draft).toContainText("Blank fields are pending");
  await page.locator("#nav-portal").click();

  await page.locator("#subject-register summary").first().click();
  const addResult = async (subject, metric, verified = false) => {
    await field("subject").fill(subject);
    await field("semester").selectOption("1");
    await field("role").selectOption("facilitated");
    if (await page.locator("#subject-result-inputs").getAttribute("open") === null) {
      await page.locator("#subject-result-inputs summary").click();
    }
    await field(metric).fill("86");
    if (verified) {
      await field("average").fill("72.5");
      await field("pass").fill("95");
    }
    if (verified) {
      await field("programme").selectOption({ label: "Other" });
      await field("body").fill("Example board");
      await field("threshold").fill("80");
      await field("policy").fill("Example result rule");
      await field("confirmed").selectOption("yes");
    }
    await page.locator("#save-subject-record").click();
  };
  await addResult("Example cohort", "average");
  await addResult("Example result pending", "individual");
  await expect(page.locator("#letter-distinction-badge")).toBeHidden();
  await addResult("Example result verified", "individual", true);
  await expect(page.locator("#letter-distinction-badge")).toHaveText("1 distinction");
  await page.reload();
  const resultRow = draft.locator("tr").filter({ hasText: "Example result verified" });
  await expect(resultRow).toHaveCount(1);
  for (const label of ["Class average 72.5%", "Pass rate 95%", "Individual final mark 86%"]) {
    await expect(resultRow).toContainText(label);
  }
  await page.locator("#subject-record-list").getByRole("button", { name: /Edit Example result verified/ }).click();
  await field("average").fill("0");
  await field("pass").fill("");
  await page.locator("#save-subject-record").click();
  await expect(resultRow).toContainText("Class average 0%");
  await expect(resultRow).not.toContainText("Pass rate");

  await expect(page.locator("#letter-subjects-taught")).toContainText("Example cohort");
  await expect(page.locator("#letter-distinction-badge")).toHaveText("1 distinction");
  await page.getByLabel("Facilitator name").fill("Avery Example");

  await page.locator("#step-pill-5").click();
  const endorsement = page.locator("#endorsement-options button").last();
  await expect(endorsement).toHaveAttribute("aria-pressed", "false");
  await page.locator("#text-conduct").fill("Reviewer observation supplied for confirmation.");
  await endorsement.click();
  await expect(endorsement).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#letter-conduct-para")).toHaveText("Reviewer observation supplied for confirmation.");
  await expect(page.locator("#letter-endorsement")).toContainText(/recommend/i);
  await endorsement.click();
  await expect(page.locator("#letter-endorsement")).toContainText("pending");
  await page.locator("#nav-letter").click();
  await draft.getByRole("button", { name: "Print Now" }).click();
  await expect.poll(() => page.evaluate(() => window.printCalls)).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#nav-portal")).toBeHidden();
  await expect(draft).toBeVisible();
  await expect(draft).toContainText("DRAFT REFERENCE FOR MTBS REVIEW");
  await expect(draft.locator(".letter-signoff")).toBeVisible();
  if (browserName === "chromium") {
    await page.pdf({ path: info.outputPath("welkom-a4-short.pdf"), preferCSSPageSize: true });
    await page.emulateMedia({ media: "screen" });
    await page.locator("#nav-portal").click();
    await page.locator("#step-pill-5").click();
    await page.locator("#text-conduct").fill("A long example observation for multi-page print verification. ".repeat(180) + "End of example observation.");
    await page.locator("#nav-letter").click();
    await page.emulateMedia({ media: "print" });
    await page.pdf({ path: info.outputPath("welkom-a4-long.pdf"), preferCSSPageSize: true });
  }
  expect(errors).toEqual([]);
});
