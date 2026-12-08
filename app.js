import { approvalProblem, assessResult } from "./rules.js";

const form = document.querySelector("#review");
const fields = form.elements;
const preview = document.querySelector("#preview");
const feedback = document.querySelector("#feedback");
const status = document.querySelector("#status");
let approved = false;

function readReview() {
  return Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, value.trim()]));
}

function render() {
  const metric = fields.metric.value;
  for (const [id, visible] of Object.entries({
    percentage: metric === "individual" || metric === "average",
    individual: metric === "individual",
    cohort: metric === "pass",
  })) {
    const group = document.getElementById(id);
    group.hidden = !visible;
    group.disabled = !visible;
  }
  const data = readReview();
  const result = assessResult(data);
  fields.passes.setCustomValidity(metric === "pass" && data.passes && data.eligible ? result.error || "" : "");
  status.textContent = approved ? "Approved example" : "DRAFT";
  const entries = [
    ["Subject", data.subject], ["Semester", data.semester], ["Role", data.role],
    ["Finding", data.finding], ["Evidence", [data.evidence, data.evidenceDate].filter(Boolean).join(" · ")],
    ["Result", result.text], ["Distinction", result.distinction ? `Verified example under ${data.policy} (${data.body}, ${data.threshold}%)` : ""],
    ["Reviewer", data.reviewer], ["Review date", data.reviewDate], ["Endorsement", data.endorsement],
  ];
  preview.replaceChildren();
  for (const [label, value] of entries) {
    if (!value) continue;
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    preview.append(term, description);
  }
}

form.addEventListener("input", () => {
  approved = false;
  feedback.textContent = "";
  render();
});
fields.suggestion.addEventListener("change", () => {
  if (fields.suggestion.value && !fields.finding.value.trim()) fields.finding.value = fields.suggestion.value;
  approved = false;
  render();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = readReview();
  const problem = approvalProblem(data, assessResult(data));
  approved = !problem;
  feedback.textContent = problem || "Synthetic example approved.";
  render();
});
form.addEventListener("reset", () => {
  approved = false;
  feedback.textContent = "";
  requestAnimationFrame(render);
});
document.querySelector("#print").addEventListener("click", () => {
  render();
  window.print();
});
window.addEventListener("beforeprint", render);
render();
