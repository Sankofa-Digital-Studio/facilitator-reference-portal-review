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
      await field("markVerified").selectOption("yes");
      await field("confirmed").selectOption("yes");
    }
    await page.locator("#save-subject-record").click();
    await expect(page.locator("#subject-record-list")).toContainText(subject);
    await expect(field("subject")).toBeEditable();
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

  await page.click("#same-person");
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

const formField = (page, name) => page.locator("#subject-record-form [name=" + name + "]");
async function beginSubject(page, subject) {
  if (!await page.locator("#subject-register").evaluate(el => el.open)) {
    await page.locator("#subject-register summary").first().click();
  }
  await formField(page, "subject").fill(subject);
  await formField(page, "semester").selectOption("1");
  await formField(page, "role").selectOption("facilitated");
}
const saveRow = page => page.click("#save-subject-record");
const rowList = page => page.locator("#subject-record-list");

test("Welkom #7 parallel additions and a conflicting edit", async ({page, context}) => {
  const other = await context.newPage();
  await Promise.all([page.goto("/"), other.goto("/")]);
  await beginSubject(page, "Alpha");
  await beginSubject(other, "Beta");
  // Dispatch simultaneous form submissions without moving touch focus between tabs.
  await Promise.all([page, other].map(tab => tab.locator("#subject-record-form").evaluate(form => form.requestSubmit())));
  for (const tab of [page, other]) {
    await expect(tab.locator("#subject-record-status")).toContainText("Record added.");
  }
  for (const tab of [page, other]) {
    await tab.bringToFront();
    await expect(rowList(tab)).toContainText("Alpha");
    await expect(rowList(tab)).toContainText("Beta");
    await rowList(tab).getByRole("button", {name:/Edit Alpha/}).click();
  }
  await formField(other, "subject").fill("My edit");
  await formField(page, "subject").fill("Their edit");
  await saveRow(page);
  await expect(rowList(other)).toContainText("Their edit");
  const prompt = other.waitForEvent("dialog");
  other.once("dialog", dialog => dialog.dismiss());
  await saveRow(other);
  expect((await prompt).message()).toContain("changed");
  await expect(formField(other,"subject")).toHaveValue("My edit");
  await page.reload();
  await expect(rowList(page)).toContainText("Their edit");
  await expect(rowList(page)).toContainText("Beta");
});

test("Welkom #8 #9 #11 local imports, conflicts and temporary details", async ({page}) => {
  await page.goto("/");
  const temporary = () => page.evaluate(() => !window.dispatchEvent(new Event("beforeunload",{cancelable:true})));
  expect(await temporary()).toBe(false);
  await page.getByLabel("Facilitator name").fill("Example only");
  expect(await temporary()).toBe(true);
  await page.click("#step-pill-5");
  await page.fill("#text-conduct","Keep this observation");
  await page.click("#step-pill-1");
  await beginSubject(page,"In progress");
  const a = {subject:"Alpha", semester:1, role:"facilitated", average:0};
  const upload = rows => page.setInputFiles("#local-register-import", {
    name:"fictional.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(rows))
  });
  const report = page.locator("#import-report");
  await upload([a, {...a,subject:"Beta"}]);
  await expect(report).toContainText("2 added");
  await upload([{...a,average:88,confirmed:true},{...a,subject:"Beta"},{...a,subject:"Gamma",average:101},{...a,subject:"Delta",average:null}]);
  await expect(report).toContainText("1 added, 1 unchanged, 1 conflicting, 1 rejected");
  await expect(report).toContainText("Gamma");
  await expect(rowList(page)).toContainText("Class average 0%");
  await expect(rowList(page)).not.toContainText("88%");
  const decide = async accept => {
    const dialog = page.waitForEvent("dialog");
    const click = report.getByRole("button",{name:/Replace entire/}).click();
    const prompt = await dialog;
    if (accept) await prompt.accept();
    else await prompt.dismiss();
    await click;
  };
  await decide(false);
  await expect(rowList(page)).not.toContainText("88%");
  await decide(true);
  await expect(rowList(page)).toContainText("88%");
  await expect(page.getByLabel("Facilitator name")).toHaveValue("Example only");
  await expect(page.locator("#text-conduct")).toHaveValue("Keep this observation");
  await expect(formField(page,"subject")).toHaveValue("In progress");
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toMatch(/Example only|Keep this observation|In progress/);
});

test("Welkom #10 block accidental printing of superseded distinctions", async ({page}) => {
  await page.addInitScript(() => { window.printCalls=0; window.print=()=>window.printCalls++; });
  await page.goto("/");
  await beginSubject(page,"Alpha");
  await page.click("#subject-result-inputs summary");
  const field = name => formField(page,name);
  await field("individual").fill("86");
  await field("programme").selectOption({label:"Other"});
  await field("body").fill("Example");
  await field("threshold").fill("80");
  await field("policy").fill("Example rule");
  await field("markVerified").selectOption("yes");
  await field("confirmed").selectOption("yes");
  await saveRow(page);
  await expect(rowList(page)).toContainText("Distinction");
  await rowList(page).getByRole("button",{name:/Edit Alpha/}).click();
  await field("individual").fill("42");
  await page.click("#nav-letter");
  const warning=page.locator("#pending-subject");
  await expect(warning).toContainText("Alpha (semester 1)");
  await page.click('#printable-letter-area [data-welkom-click="53"]');
  expect(await page.evaluate(()=>window.printCalls)).toBe(0);
  await page.emulateMedia({media:"print"});
  await expect(warning).toBeVisible();
  await page.emulateMedia({media:"screen"});
  await warning.locator("[data-return]").click();
  await expect(field("individual")).toHaveValue("42");
  await page.click("#nav-letter");
  await warning.locator("[data-review]").click();
  await expect(warning).toBeHidden();
  await expect(page.locator("#printable-letter-area")).toContainText("42%");
  await expect(page.locator("#letter-distinction-badge")).toBeHidden();
  await page.click("#nav-portal");
  await beginSubject(page,"Beta");
  await page.click("#nav-letter");
  await expect(warning).toContainText("Beta");
  await warning.locator("[data-print]").click();
  await expect.poll(()=>page.evaluate(()=>window.printCalls)).toBe(1);
});

test("Welkom legacy register survives migration and a stale edit cannot silently restore a deletion", async ({page,context}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mtbs_welkom_2026_subject_register_v1", JSON.stringify([
    {id:"sample", subject:"Legacy", semester:"1", role:"facilitated", metric:"average", result:0}
  ])));
  await page.reload();
  await expect(rowList(page)).toContainText("Class average 0%");
  await beginSubject(page,"New subject");
  await saveRow(page);
  await expect(rowList(page)).toContainText("New subject");
  const second = await context.newPage();
  await second.goto("/");
  await rowList(second).getByRole("button",{name:/Edit Legacy/}).click();
  await formField(second,"average").fill("75");
  page.once("dialog", d=>d.accept());
  await rowList(page).getByRole("button",{name:/Delete Legacy/}).click();
  await expect(rowList(second)).not.toContainText("Legacy");
  const prompt = second.waitForEvent("dialog");
  const attempt = saveRow(second);
  const message = await prompt;
  expect(message.message()).toContain("deleted");
  await message.dismiss();
  await attempt;
  await expect(formField(second,"average")).toHaveValue("75");
  await page.reload();
  await expect(rowList(page)).toContainText("New subject");
  await expect(rowList(page)).not.toContainText("Legacy");
});

async function importRegister(page, rows) {
  await page.setInputFiles("#local-register-import", {
    name:"register.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(rows))
  });
  await expect(page.locator("#local-register-import")).toBeEnabled();
  await expect(page.locator("#import-report")).toContainText("added");
}

test("Welkom #13 #17 keep identities apart and reject reversed dates", async ({page,context}) => {
  await page.addInitScript(()=>{window.print=()=>window.didPrint=true;});
  await page.goto("/");
  await page.fill("#candidate-name","Avery Sample");
  await beginSubject(page,"Statistics");
  await saveRow(page);
  await expect(rowList(page)).toContainText("Statistics");
  await page.click("#step-pill-5");
  await page.fill("#text-conduct","Private observation");
  await page.locator("#endorsement-options button").last().click();
  await page.click("#step-pill-1");
  await page.fill("#candidate-name","Other Sample");
  await page.click("#nav-letter");
  await expect(page.locator("#identity-review")).toBeVisible();
  await expect(page.locator("#letter-conduct-para")).toBeHidden();
  await page.locator("#printable-letter-area [data-welkom-click='53']").click();
  expect(await page.evaluate(()=>!!window.didPrint)).toBe(false);
  const opened=context.waitForEvent("page");
  await page.click("#separate-person");
  const clean=await opened;
  await expect(clean.locator("#active-register")).toContainText("Register ");
  await expect(clean.locator("#candidate-name")).toHaveValue("");
  await expect(clean.locator("#text-conduct")).toHaveValue("");
  await expect(clean.locator("#letter-endorsement")).toContainText("pending");
  await beginSubject(clean,"Fresh row");
  await saveRow(clean);
  await expect(rowList(clean)).toContainText("Fresh row");
  await expect(rowList(clean)).not.toContainText("Statistics");
  await clean.reload();
  await expect(rowList(clean)).toContainText("Fresh row");
  await page.bringToFront();
  await page.click("#correct-name");
  await page.fill("#candidate-name","Avery S.");
  await page.click("#nav-letter");
  await page.click("#same-person");
  await expect(page.locator("#letter-conduct-para")).toContainText("Private observation");
  await expect(page.locator("#letter-subjects-taught")).not.toContainText("Fresh row");
  await page.click("#nav-portal");
  await page.getByText("Service and letter dates",{exact:false}).first().click();
  await page.fill("#service-start","2026-06-15");
  await page.fill("#service-end","2026-05-01");
  await expect(page.locator("#date-error")).toContainText("on or after");
  await page.click("#nav-letter");
  await page.locator("#printable-letter-area [data-welkom-click='53']").click();
  await expect(page.locator("#service-end")).toBeFocused();
  expect(await page.evaluate(()=>!!window.didPrint)).toBe(false);
  await page.check("#service-ongoing");
  await page.fill("#issue-date","2026-12-17");
  await page.click("#nav-letter");
  await page.emulateMedia({media:"print"});
  await expect(page.locator("#letter-date")).toContainText("15 Jun 2026 to present");
  await expect(page.locator("#letter-date")).toContainText("17 Dec 2026");
});

test("Welkom #14 #15 #16 #18 verify evidence, merge zero and restore a private backup", async ({page,context}) => {
  await page.goto("/");
  await page.fill("#candidate-name","Private name");
  await beginSubject(page,"Accounts");
  await page.click("#subject-result-inputs summary");
  const field = name=>formField(page,name);
  await field("individual").fill("86");
  await field("pass").fill("92");
  await field("average").fill("72");
  await field("programme").selectOption({label:"Other"});
  await field("body").fill("Example board");
  await field("threshold").fill("80");
  await field("policy").fill("Example rule");
  await field("confirmed").selectOption("yes");
  await saveRow(page);
  await expect(rowList(page)).toContainText("Mark pending");
  await expect(rowList(page)).not.toContainText("Distinction");
  await rowList(page).getByRole("button",{name:/Edit Accounts/}).click();
  await field("markVerified").selectOption("yes");
  await saveRow(page);
  await expect(rowList(page)).toContainText("Distinction");
  const a={subject:"Accounts",semester:1,role:"facilitated"};
  await importRegister(page,[{...a,average:0},{...a,subject:"Invalid",average:72.345},{...a,subject:"Legacy",result:90}]);
  const report=page.locator("#import-report");
  await expect(report).toContainText("2 rejected");
  await expect(report).toContainText("decimal places");
  await expect(report).toContainText("metric");
  await report.locator("summary").click();
  await report.locator("[name=average]").selectOption("use");
  await report.getByText("Apply selected changes").click();
  await expect(rowList(page)).toContainText("Class average 0%");
  await expect(rowList(page)).toContainText("Pass rate 92%");
  await expect(rowList(page)).toContainText("Distinction");
  const download = page.waitForEvent("download");
  await page.click("#backup-register");
  const stream=await (await download).createReadStream();
  const chunks=[];
  for await (const data of stream) chunks.push(data);
  const json=Buffer.concat(chunks).toString();
  expect(json).not.toMatch(/Private name|confirmed|markVerified/);
  const restored=await context.newPage();
  await restored.goto("/#register=aaaaaaa1-1111-4111-a111-111111111111");
  await restored.locator("#subject-register summary").first().click();
  await importRegister(restored,JSON.parse(json));
  await expect(rowList(restored)).toContainText("Class average 0%");
  await expect(rowList(restored)).toContainText("Mark pending");
  await expect(rowList(restored)).not.toContainText("Distinction");
  await page.bringToFront();
  await importRegister(page,[{...a,individual:90}]);
  await report.locator("summary").click();
  await report.locator("[name=individual]").selectOption("use");
  await report.getByText("Apply selected changes").click();
  await expect(rowList(page)).toContainText("Mark pending");
  await expect(rowList(page)).not.toContainText("Distinction");
});

test("Welkom #18 temporary storage stays visible and permits a local backup", async ({page}) => {
  await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  await page.goto("/");
  await beginSubject(page,"Temporary");
  await saveRow(page);
  await expect(rowList(page)).toContainText("Temporary");
  await page.click("#nav-letter");
  await expect(page.locator("#storage-warning")).toBeVisible();
  await expect(page.locator("body")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.click("#nav-portal");
  const pending = page.waitForEvent("download");
  await page.click("#backup-register");
  expect((await pending).suggestedFilename()).toMatch(/welkom-register-.*\.json$/);
});

test("Welkom #15 a legacy rule check cannot verify a mark", async ({page}) => {
  await page.goto("/");
  await page.evaluate(()=>localStorage.setItem("mtbs_welkom_2026_subject_register_v1",JSON.stringify([
    {id:"legacy",subject:"Example",semester:"1",role:"facilitated",individual:91,confirmed:true,
      threshold:80,programme:"Other",body:"Example board",policy:"Example policy"}
  ])));
  await page.reload();
  await expect(rowList(page)).toContainText("Mark pending");
  await page.click("#nav-letter");
  await page.emulateMedia({media:"print"});
  await expect(page.locator("#letter-distinction-badge")).toBeHidden();
  await expect(page.locator("#letter-marks-table-container")).toContainText("Mark pending MTBS verification");
});

test("Welkom compact artefacts, paging and return to top", async ({page}) => {
  await page.goto("/");
  await page.click("#nav-artefacts");
  const topics = page.locator(".topic");
  await expect(topics).toHaveCount(4);
  await expect(page.locator(".topic-card")).toHaveCount(15);
  const first = topics.first();
  const size = page.viewportSize().width < 768 ? 2 : 4;
  await expect(first.locator(".topic-page").first().locator("article")).toHaveCount(size);
  await first.getByRole("button",{name:"Next page"}).click();
  await expect(first.locator(".topic-controls span")).toHaveText("Page 2 of " + Math.ceil(7/size));
  await topics.nth(1).locator("summary").click();
  await expect(first.locator(".topic-pages")).toBeHidden();
  await topics.nth(1).locator("article button").first().click();
  await expect(page.locator("#cycler-subject-title")).toHaveText("Entrepreneurship & Business Management N5");
  await page.evaluate(()=>window.scrollTo(0, document.body.scrollHeight));
  await page.click("#back-top");
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
});
