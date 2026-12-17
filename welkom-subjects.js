"use strict";

const welkomSubjectKey = "mtbs_welkom_2026_subject_register_v1";
const welkomRoles = {
  facilitated: "Facilitated",
  moderated: "Moderated",
  both: "Facilitated and moderated"
};
const welkomMetrics = {
  individual: "Individual final mark",
  average: "Class average",
  pass: "Pass rate"
};

// Older browser saves and JSON exports contain one metric/result pair.
function normaliseWelkomRecord(record) {
  const { metric, result, ...row } = record;
  if (Object.hasOwn(welkomMetrics, metric) && row[metric] == null) {
    row[metric] = result ?? null;
  }
  return row;
}

function hasWelkomResults(record) {
  return Object.keys(welkomMetrics).some(key => record[key] != null);
}

function welkomResultText(record) {
  return Object.entries(welkomMetrics)
    .filter(([key]) => record[key] != null)
    .map(([key, label]) => `${label} ${record[key]}%`)
    .join(" · ");
}

function welkomSemester(record) {
  return `Semester ${record.semester}`;
}

function welkomDistinction(record) {
  return record.individual != null &&
    record.programme && record.body && record.policy && record.threshold !== null &&
    record.confirmed && record.individual >= record.threshold;
}

function escapeWelkomText(value) {
  const node = document.createElement("span");
  node.textContent = value;
  return node.innerHTML;
}

function renderWelkomResultsTable(records) {
  const table = document.createElement("table");
  table.className = "subject-results-table";
  const header = table.createTHead().insertRow();
  for (const label of ["Subject and semester", "Results", "Grading context"]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  records.forEach(record => {
    const row = body.insertRow();
    row.insertCell().textContent = `${record.subject} · ${welkomSemester(record)}`;
    row.insertCell().textContent = welkomResultText(record);
    const context = [record.programme, record.body].filter(Boolean);
    if (welkomDistinction(record)) {
      context.push(`Distinction (${record.threshold}% minimum, ${record.policy})`);
    }
    row.insertCell().textContent = context.join(" · ") || "—";
  });
  return table;
}

function createWelkomSubjectRegister(onChange) {
  const form = document.getElementById("subject-record-form");
  const fields = form.elements;
  const list = document.getElementById("subject-record-list");
  const results = document.getElementById("subject-marks-list");
  const heading = document.getElementById("subject-form-title");
  const save = document.getElementById("save-subject-record");
  const status = document.getElementById("subject-record-status");
  const rule = document.getElementById("subject-grading-rule");
  const resultInputs = document.getElementById("subject-result-inputs");
  const confirmation = document.getElementById("subject-grading-confirmation");
  const cancel = document.getElementById("cancel-subject-record");
  let records = [];
  let editing = null;
  let dirty = false;

  try {
    const stored = JSON.parse(localStorage.getItem(welkomSubjectKey) || "[]");
    if (Array.isArray(stored)) records = stored.filter(record => record && typeof record.subject === "string").map(normaliseWelkomRecord);
  } catch {
    status.textContent = "Previously saved subject records could not be read in this browser.";
  }

  function syncForm() {
    const individual = fields.individual.value !== "";
    rule.hidden = !individual;
    const hasBody = fields.programme.value !== "" && fields.body.value.trim() !== "";
    confirmation.hidden = !hasBody;
    fields.threshold.disabled = fields.policy.disabled = !(individual && hasBody);
    const hasRule = individual && hasBody && fields.individual.validity.valid &&
      fields.threshold.value !== "" && fields.threshold.validity.valid && fields.policy.value.trim() !== "";
    fields.confirmed.disabled = !hasRule;
    if (!hasRule) fields.confirmed.value = "";
  }

  function reset() {
    editing = null;
    dirty = false;
    form.reset();
    fields.subject.setCustomValidity("");
    heading.textContent = "Add a subject record";
    save.textContent = "Add record";
    cancel.hidden = true;
    resultInputs.open = false;
    syncForm();
  }

  function load(record) {
    if (dirty && !window.confirm("Replace the unsaved changes in this form?")) return;
    original = record;
    editing = record.id;
    fields.subject.setCustomValidity("");
    for (const name of ["subject", "semester", "role", "average", "pass", "individual", "programme", "body", "threshold", "policy"]) {
      fields[name].value = record[name] ?? "";
    }
    fields.confirmed.value = record.confirmed ? "yes" : "";
    heading.textContent = "Edit subject record";
    save.textContent = "Save changes";
    cancel.hidden = false;
    dirty = false;
    document.getElementById("subject-register").open = true;
    resultInputs.open = hasWelkomResults(record) || Boolean(record.programme || record.body);
    syncForm();
    fields.subject.focus();
  }

  function renderRows() {
    function action(label, description, run) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-label", description);
      button.addEventListener("click", run);
      return button;
    }
    function renderList(container, source, resultList) {
      const rows = source.map(record => {
        const item = document.createElement("li");
        const description = document.createElement("div");
        const name = document.createElement("strong");
        const meta = document.createElement("span");
        const context = `${record.subject}, ${welkomSemester(record)}`;
        name.textContent = record.subject;
        const details = [welkomSemester(record), welkomRoles[record.role]];
        if (hasWelkomResults(record)) details.push(welkomResultText(record));
        if (welkomDistinction(record)) details.push("Distinction");
        meta.textContent = details.join(" · ");
        description.append(name, meta);
        const actions = document.createElement("div");
        actions.className = "subject-record-actions";
        actions.append(action(resultList ? "Edit result" : "Edit", `Edit ${context}`, () => load(record)));
        if (!resultList) {
          actions.append(action("Delete", `Delete ${context}`, () => {
            if (!window.confirm(`Delete the ${welkomSemester(record)} record for ${record.subject} and its results?`)) return;
            change(() => {
              const current = records.find(r => r.id === record.id);
              if (!same(record, current)) {
                status.textContent = "This row changed. Review the latest version before deleting.";
                return;
              }
              if (commit(records.filter(item => item.id !== record.id), "Record deleted.")) {
                if (editing === record.id) reset();
                fields.subject.focus();
              }
            });
          }));
        }
        item.append(description, actions);
        return item;
      });
      container.replaceChildren(...rows);
    }
    const withResults = records.filter(hasWelkomResults);
    renderList(list, records, false);
    renderList(results, withResults, true);
    document.getElementById("subject-register-empty").hidden = records.length > 0;
    document.getElementById("subject-results-empty").hidden = withResults.length > 0;
    document.getElementById("count-subject-records").textContent = records.length;
    document.getElementById("count-marks").textContent = withResults.length;
    document.getElementById("subject-register").classList.toggle("has-data-blue", records.length > 0);
    document.getElementById("subject-results").classList.toggle("has-data-emerald", withResults.length > 0);
  }

  let original = null;
  let memoryOnly = false;
  const key = row => row.subject.trim().replace(/\s+/g, " ").toLowerCase() + "|" + row.semester;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function refresh() {
    if (memoryOnly) return true;
    try {
      const stored = JSON.parse(localStorage.getItem(welkomSubjectKey) ?? "[]");
      if (!Array.isArray(stored) || stored.some(row => typeof row?.subject !== "string")) throw new Error();
      const latest = stored.map(normaliseWelkomRecord);
      if (!same(records, latest)) {
        records = latest;
        renderRows();
        onChange();
      }
      return true;
    } catch (error) {
      if (error.name === "SecurityError") {
        memoryOnly = true;
        return true;
      }
      status.textContent = "Cannot read this register. No stored data was replaced.";
      return false;
    }
  }

  window.addEventListener("storage", event => {
    if (event.key === welkomSubjectKey || event.key === null) refresh();
  });
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(welkomSubjectKey) : null;
  channel?.addEventListener("message", refresh);

  // Re-read inside the origin-wide lock so concurrent tabs never write stale lists.
  function change(run) {
    const apply = () => {
      if (refresh()) run();
    };
    if (navigator.locks) return navigator.locks.request(welkomSubjectKey, apply);
    apply();
  }

  function commit(next, message) {
    try {
      if (!memoryOnly) localStorage.setItem(welkomSubjectKey, JSON.stringify(next));
    } catch {
      status.textContent = "Could not save. Check browser storage and try again.";
      return false;
    }
    records = next;
    if (!memoryOnly) channel?.postMessage("changed");
    status.textContent = message + (memoryOnly ? " Temporary only. Storage is unavailable." : " Saved in this browser.");
    renderRows();
    onChange();
    return true;
  }

  function importRows(rows, report) {
    return change(() => {
      const next = records.slice();
      const counts = {added: 0, unchanged: 0, conflicting: 0, rejected: 0};
      const lines = [];
      const choices = [];
      const fieldsToCompare = ["role","average","individual","pass","body","programme","threshold","policy"];
      rows.forEach((raw, index) => {
        const name = typeof raw?.subject === "string" ? raw.subject.trim().replace(/\s+/g, " ") : "";
        const sem = String(raw?.semester);
        const label = name ? name + " (semester " + sem + ")" : "Row " + (index + 1);
        const note = type => {
          counts[type]++;
          lines.push(label + ": " + type);
        };
        if (!name || !["1","2"].includes(sem) || !["facilitated","moderated","both"].includes(raw.role) ||
            [raw.result, raw.average, raw.individual, raw.pass, raw.threshold].some(n => n != null && (!Number.isFinite(n) || n < 0 || n > 100)) ||
            (raw.result != null && !Object.hasOwn(welkomMetrics, raw.metric)) ||
            [raw.programme, raw.policy, raw.body].some(v => v != null && typeof v !== "string")) return note("rejected");
        const source = normaliseWelkomRecord(raw);
        const incoming = {id: crypto.randomUUID(), subject: name, semester: sem, confirmed: false};
        for (const k of fieldsToCompare) incoming[k] = source[k] ?? (["body","programme","policy"].includes(k) ? "" : null);
        const previous = next.find(item => key(item) === key(incoming));
        if (!previous) {
          next.push(incoming);
          return note("added");
        }
        if (fieldsToCompare.every(k => (previous[k] ?? "") === (incoming[k] ?? ""))) return note("unchanged");
        note("conflicting");
        const button = document.createElement("button");
        button.type = "button";
        const describe = r => [welkomRoles[r.role], welkomResultText(r) || "no marks", r.programme, r.body, r.policy, r.threshold].filter(v => v != null && v !== "").join(", ");
        button.textContent = "Review conflict: " + label;
        button.onclick = () => change(() => {
          const current = records.find(r => r.id === previous.id);
          if (!same(previous, current)) {
            button.textContent = "Row changed. Import again to compare " + label;
            button.disabled = true;
            return;
          }
          if (!window.confirm(label + "\nSaved: " + describe(current) + "\nIncoming: " + describe(incoming) +
              "\nReplace the whole saved row and clear confirmation? Cancel keeps the saved row.")) return;
          if (commit(records.map(r => r === current ? {...incoming, id: current.id} : r), "Row replaced.")) {
            button.disabled = true;
            button.textContent = "Replaced: " + label;
          }
        });
        choices.push(button);
      });
      if (counts.added && !commit(next, "Register updated.")) {
        report.textContent = status.textContent;
        return;
      }
      report.textContent = Object.entries(counts).map(([k,n]) => n + " " + k).join(", ") +
        (choices.length ? ". Saved rows kept unless you choose to replace them." : "") + "\n" + lines.join("\n");
      report.append(...choices);
      if (records.some(hasWelkomResults)) document.getElementById("subject-results").open = true;
    });
  }
  form.addEventListener("input", event => {
    dirty = true;
    cancel.hidden = false;
    fields.subject.setCustomValidity("");
    if (["subject", "semester", "individual", "programme", "body", "threshold", "policy"].includes(event.target.name)) {
      fields.confirmed.value = "";
    }
    syncForm();
  });

  form.addEventListener("invalid", event => {
    if (resultInputs.contains(event.target)) resultInputs.open = true;
  }, true);

  function saveRecord() {
    const subject = fields.subject.value.trim().replace(/\s+/g, " ");
    if (!subject || records.some(record => record.id !== editing &&
      record.subject.toLowerCase() === subject.toLowerCase() && record.semester === fields.semester.value)) {
      fields.subject.setCustomValidity(subject ? "This subject already has a record for that semester. Edit the existing record." : "Enter a subject name.");
      fields.subject.reportValidity();
      return;
    }
    const percentage = field => field.value === "" ? null : field.valueAsNumber;
    const threshold = fields.threshold.valueAsNumber;
    const record = {
      id: editing ?? crypto.randomUUID(),
      subject,
      semester: fields.semester.value,
      role: fields.role.value,
      average: percentage(fields.average),
      pass: percentage(fields.pass),
      individual: percentage(fields.individual),
      programme: fields.programme.value,
      body: fields.body.value.trim(),
      threshold: !fields.threshold.disabled && Number.isFinite(threshold) ? threshold : null,
      policy: fields.policy.disabled ? "" : fields.policy.value.trim(),
      confirmed: !fields.confirmed.disabled && fields.confirmed.value === "yes"
    };
    const message = editing ? "Record updated." : "Record added.";
    if (editing && !same(original, records.find(r => r.id === editing))) {
      if (!window.confirm("This row changed or was deleted since you opened it. Replace the latest version or restore your copy? Cancel keeps your edits open.")) return;
      record.confirmed = false;
    }
    const next = records.filter(r => r.id !== editing);
    const index = records.findIndex(r => r.id === editing);
    next.splice(index < 0 ? next.length : index, 0, record);
    if (!commit(next, message)) return;
    reset();
    if (hasWelkomResults(record)) document.getElementById("subject-results").open = true;
    fields.subject.focus();
    if (reviewRequested) {
      reviewRequested = false;
      document.dispatchEvent(new Event("welkom-review"));
    }
  }
  let reviewRequested = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    change(() => {
      try { saveRecord(); } finally { reviewRequested = false; }
    });
  });
  cancel.addEventListener("click", () => {
    reset();
    status.textContent = "Unsaved changes cleared.";
    fields.subject.focus();
  });
  reset();
  renderRows();
  document.getElementById("subject-register").open = records.length > 0;
  document.getElementById("subject-results").open = records.some(hasWelkomResults);
  return {
    importRows,
    refresh,
    read: () => records,
    pending: () => dirty ? (fields.subject.value.trim() || "New subject") + " (semester " + (fields.semester.value || "not selected") + ")" : "",
    saveForReview() {
      if (!form.reportValidity()) return;
      reviewRequested = true;
      form.requestSubmit();
    },
    hasUnsavedChanges: () => dirty
  };
}
