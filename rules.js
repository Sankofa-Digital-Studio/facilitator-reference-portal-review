function percentage(value) {
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))
    && Number(value) >= 0 && Number(value) <= 100;
}

export function assessResult(data) {
  if (!data.metric) return { text: "", distinction: false };
  if (data.metric === "pass") {
    const passes = Number(data.passes);
    const eligible = Number(data.eligible);
    if (!data.passes || !data.eligible || !Number.isSafeInteger(passes)
      || !Number.isSafeInteger(eligible) || passes < 0 || eligible < 1 || passes > eligible) {
      return { text: "", distinction: false, error: "Enter valid counts with passes at most equal to eligible learners." };
    }
    const rate = new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(passes / eligible * 100);
    return { text: `${rate}% (${passes} of ${eligible} eligible learners)`, distinction: false };
  }
  if (!percentage(data.result)) {
    return { text: "", distinction: false, error: "Enter a percentage from 0 to 100." };
  }
  const distinction = data.metric === "individual" && data.markVerified && data.ruleVerified
    && Boolean(data.body && data.policy) && percentage(data.threshold)
    && Number(data.result) >= Number(data.threshold);
  const label = data.metric === "individual" ? "Individual final mark" : "Cohort average";
  return { text: `${label}: ${data.result}%`, distinction: Boolean(distinction) };
}

export function approvalProblem(data, result) {
  if (result.error) return result.error;
  const required = ["subject", "semester", "role", "finding", "evidence", "evidenceDate", "reviewer", "reviewDate", "endorsement"];
  if (!data.allocation || required.some((field) => !data[field])) {
    return "Complete the assignment, evidence and reviewer decision before approval.";
  }
  if (data.evidenceDate > data.reviewDate) return "Evidence date must be on or before the review date.";
  return "";
}
