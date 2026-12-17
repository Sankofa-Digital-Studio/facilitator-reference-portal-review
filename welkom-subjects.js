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
    record.markVerified === true && record.confirmed && record.individual >= record.threshold;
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
    if (record.individual != null && record.markVerified !== true) context.push("Mark pending MTBS verification");
    if (welkomDistinction(record)) {
      context.push(`Distinction (${record.threshold}% minimum, ${record.policy})`);
    }
    row.insertCell().textContent = context.join(" · ") || "—";
  });
  return table;
}

function createWelkomSubjectRegister(onChange) {
  const requested = new URLSearchParams(location.hash.slice(1)).get("register");
  const registerKey = /^[a-f0-9-]{36}$/.test(requested || "") ? requested : "rows";
  const registerTitle = key => key === "rows" ? "Original register" : "Register " + key.slice(0,8);
  document.getElementById("active-register").textContent = registerTitle(registerKey) + " - new references open in a fresh tab.";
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
  let revision = 0;

  function syncForm() {
    const individual = fields.individual.value !== "";
    rule.hidden = !individual;
    document.getElementById("mark-check").hidden = !individual;
    const hasBody = fields.programme.value !== "" && fields.body.value.trim() !== "";
    confirmation.hidden = !hasBody;
    fields.threshold.disabled = fields.policy.disabled = !(individual && hasBody);
    const hasRule = individual && hasBody && fields.individual.validity.valid &&
      fields.threshold.value !== "" && fields.threshold.validity.valid && fields.policy.value.trim() !== "";
    fields.confirmed.disabled = !hasRule;
    if (!hasRule) fields.confirmed.value = "";
  }

  function reset() {
    revision++;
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
    if (save.disabled) return;
    if (dirty && !window.confirm("Replace the unsaved changes in this form?")) return;
    revision++;
    original = record;
    editing = record.id;
    fields.subject.setCustomValidity("");
    for (const name of ["subject", "semester", "role", "average", "pass", "individual", "programme", "body", "threshold", "policy"]) {
      fields[name].value = record[name] ?? "";
    }
    fields.markVerified.value = record.markVerified === true ? "yes" : "";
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
        if (record.individual != null && record.markVerified !== true) details.push("Mark pending MTBS verification");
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
              commit(records.filter(item => item.id !== record.id), "Record deleted.", () => {
                if (editing === record.id) reset();
                fields.subject.focus();
              });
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

  // Serialize read/compare/write across browser processes. A Web Lock alone
  // does not guarantee that another tab's localStorage cache has caught up.
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(welkomSubjectKey) : null;
  let transaction = null;
  let afterSave = null;
  let saving = 0;
  const database = new Promise(resolve => {
    try {
      const request = indexedDB.open(welkomSubjectKey, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("register");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch { resolve(null); }
  });

  const links = document.getElementById("register-links");
  links.closest("details").addEventListener("toggle", async () => {
    const db = await database;
    if (!db) return;
    const keys = db.transaction("register").objectStore("register").getAllKeys();
    keys.onsuccess = () => {
      links.replaceChildren();
      for (const key of new Set(["rows", ...keys.result])) {
        const link = document.createElement("a");
        link.textContent = registerTitle(key) + (key === registerKey ? " (current)" : "");
        link.href = location.pathname + (key === "rows" ? "" : "#register=" + encodeURIComponent(key));
        link.target = "_blank";
        link.rel = "noopener";
        links.append(link);
      }
    };
  });

  function showRows(latest) {
    if (same(records, latest)) return;
    records = latest;
    renderRows();
    onChange();
  }

  async function change(run) {
    if (run) saving++;
    try {
      const db = await database;
      if (!db) {
        // Keep edits available in this tab without overwriting a saved register.
        if (!memoryOnly) {
          status.textContent = "Storage unavailable. Changes in this tab are temporary.";
          memoryOnly = true;
          document.getElementById("storage-warning").hidden = false;
        }
        run?.();
        return true;
      }
      await new Promise((resolve, reject) => {
        const tx = db.transaction("register", run ? "readwrite" : "readonly");
        const store = tx.objectStore("register");
        const read = store.get(registerKey);
        let finish;
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => {
          finish?.();
          resolve();
        };
        read.onsuccess = () => {
          // Existing v1 rows seed the first transaction, never a stale tab copy.
          const latest = read.result ?? (registerKey === "rows" ? JSON.parse(localStorage.getItem(welkomSubjectKey) ?? "[]").map(normaliseWelkomRecord) : []);
          showRows(latest);
          if (!run) return;
          transaction = store;
          try {
            run();
            finish = afterSave;
          } finally {
            transaction = afterSave = null;
          }
        };
      });
    } catch {
      status.textContent = "Could not access your register. Check browser storage before trying again.";
      return false;
    } finally {
      if (run) saving--;
    }
    return true;
  }

  const refresh = () => change();
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  channel?.addEventListener("message", refresh);

  function commit(next, message, done = () => {}) {
    const finish = () => {
      showRows(next);
      status.textContent = message + (memoryOnly ? " Temporary only. Storage is unavailable." : " Saved in this browser.");
      if (!memoryOnly) channel?.postMessage("changed");
      done();
    };
    if (memoryOnly) return finish();
    transaction.put(next, registerKey);
    afterSave = finish;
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
        const reject = reason => {
          note("rejected");
          lines[lines.length-1] += " - " + reason;
        };
        if (!name || name.length > 150) return reject("Enter a subject of 1 to 150 characters.");
        if (!["1","2"].includes(sem)) return reject("Choose semester 1 or 2.");
        if (!["facilitated","moderated","both"].includes(raw.role)) return reject("Use facilitated, moderated or both for role.");
        if (raw.result != null && !Object.hasOwn(welkomMetrics,raw.metric)) return reject("Set metric to average, individual or pass for a legacy result.");
        for (const k of ["average","pass","individual","threshold","result"]) {
          const n = raw[k];
          if (n == null) continue;
          const input = fields[k === "result" ? raw.metric : k].cloneNode();
          input.disabled = false;
          input.value = String(n);
          if (!Number.isFinite(n) || !input.validity.valid || input.valueAsNumber !== n)
            return reject(k + ": enter a number from 0 to 100 with at most two decimal places.");
        }
        for (const k of ["body","policy","programme"]) {
          if (raw[k] == null) continue;
          if (typeof raw[k] !== "string" || (k === "programme" ? !Array.from(fields.programme.options).some(o => o.value === raw[k]) : raw[k].length > fields[k].maxLength))
            return reject(k + ": use a value supported by the form.");
        }
        const source = normaliseWelkomRecord(raw);
        const incoming = {id: crypto.randomUUID(), subject: name, semester: sem, confirmed: false, markVerified: false};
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
        button.textContent = "Replace entire row: " + label;
        button.onclick = () => change(() => {
          const current = records.find(r => r.id === previous.id);
          if (!same(previous, current)) {
            button.textContent = "Row changed. Import again to compare " + label;
            button.disabled = true;
            return;
          }
          if (!window.confirm(label + "\nSaved: " + describe(current) + "\nIncoming: " + describe(incoming) +
              "\nReplace the whole saved row and clear confirmation? Cancel keeps the saved row.")) return;
          commit(records.map(r => r === current ? {...incoming, id: current.id} : r), "Row replaced.", () => {
            button.disabled = true;
            button.textContent = "Replaced: " + label;
            panel.remove();
          });
        });
        const panel = document.createElement("details");
        panel.className = "merge-panel";
        const summary = document.createElement("summary");
        summary.textContent = "Compare and merge: " + label;
        panel.append(summary);
        const names = {role:"Role", average:"Class average", individual:"Individual mark", pass:"Pass rate", body:"Assessment body", programme:"Programme", threshold:"Threshold", policy:"Policy"};
        const controls = new Map();
        const value = (row,k) => row[k] == null || row[k] === "" ? "blank" : k === "role" ? welkomRoles[row[k]] : row[k];
        for (const k of fieldsToCompare) {
          if ((previous[k] ?? "") === (incoming[k] ?? "")) continue;
          const field = document.createElement("label");
          field.textContent = names[k] + " | Saved: " + value(previous,k) + " | Incoming: " + value(incoming,k);
          const choice = document.createElement("select");
          choice.name = k;
          choice.add(new Option("Keep saved", "keep"));
          choice.add(new Option(incoming[k] == null || incoming[k] === "" ? "Clear saved value" : "Use incoming", "use"));
          controls.set(k, choice);
          field.append(choice);
          panel.append(field);
        }
        const merge = document.createElement("button");
        merge.type = "button";
        merge.textContent = "Apply selected changes";
        merge.onclick = () => change(() => {
          const current = records.find(r => r.id === previous.id);
          if (!same(previous,current)) {
            panel.textContent = "Row changed. Import again to compare " + label;
            return;
          }
          const selected = [...controls].filter(([,control]) => control.value === "use").map(([k]) => k);
          if (!selected.length) return;
          const combined = {...current};
          for (const k of selected) combined[k] = incoming[k];
          if (selected.some(k => ["individual","programme","body"].includes(k))) combined.markVerified = false;
          if (selected.some(k => ["individual","programme","body","threshold","policy"].includes(k))) combined.confirmed = false;
          commit(records.map(r => r === current ? combined : r), "Results merged.", () => {
            panel.textContent = "Merged: " + label;
            button.disabled = true;
          });
        });
        panel.append(merge);
        choices.push(panel,button);
      });
      const summary = () => {
        report.textContent = Object.entries(counts).map(([k,n]) => n + " " + k).join(", ") +
          (choices.length ? ". Saved rows kept unless you choose to replace them." : "") + "\n" + lines.join("\n");
        report.append(...choices);
        if (records.some(hasWelkomResults)) document.getElementById("subject-results").open = true;
      };
      if (counts.added) commit(next, "Register updated.", summary);
      else summary();
    });
  }
  form.addEventListener("input", event => {
    revision++;
    dirty = true;
    cancel.hidden = false;
    fields.subject.setCustomValidity("");
    if (["subject","semester","individual","programme","body"].includes(event.target.name)) fields.markVerified.value = "";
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
      markVerified: fields.individual.value !== "" && fields.markVerified.value === "yes",
      confirmed: !fields.confirmed.disabled && fields.confirmed.value === "yes"
    };
    const message = editing ? "Record updated." : "Record added.";
    if (editing && !same(original, records.find(r => r.id === editing))) {
      if (!window.confirm("This row changed or was deleted since you opened it. Replace the latest version or restore your copy? Cancel keeps your edits open.")) return;
      record.markVerified = record.confirmed = false;
    }
    const next = records.filter(r => r.id !== editing);
    const index = records.findIndex(r => r.id === editing);
    next.splice(index < 0 ? next.length : index, 0, record);
    const submitted = revision;
    const review = reviewRequested;
    commit(next, message, () => {
      if (revision !== submitted) return;
      reset();
      if (hasWelkomResults(record)) document.getElementById("subject-results").open = true;
      fields.subject.focus();
      if (review) {
        reviewRequested = false;
        document.dispatchEvent(new Event("welkom-review"));
      }
    });
  }
  let reviewRequested = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (save.disabled) return;
    // Protect the submitted values until the transaction has actually committed.
    save.disabled = true;
    fields.subject.readOnly = true;
    form.inert = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Saving subject...";
    change(() => {
      fields.subject.readOnly = false;
      saveRecord();
      fields.subject.readOnly = true;
    }).finally(() => {
      reviewRequested = false;
      form.inert = false;
      fields.subject.readOnly = false;
      save.disabled = false;
      form.removeAttribute("aria-busy");
      if (status.textContent === "Saving subject...") status.textContent = "Not saved. Review the subject and try again.";
      if (form.getClientRects().length) {
        fields.subject.focus();
        fields.subject.reportValidity();
      }
    });
  });
  cancel.addEventListener("click", () => {
    reset();
    status.textContent = "Unsaved changes cleared.";
    fields.subject.focus();
  });
  reset();
  renderRows();
  refresh().then(() => {
    if (records.length) document.getElementById("subject-register").open = true;
    if (records.some(hasWelkomResults)) document.getElementById("subject-results").open = true;
  });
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
    hasUnsavedChanges: () => dirty || saving > 0 || (memoryOnly && records.length > 0)
  };
}
