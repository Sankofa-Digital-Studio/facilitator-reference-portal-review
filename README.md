# MTBS Welkom Facilitator Reference Portal

The production entry point is the Welkom reference draft. Users can enter known facts, keep subject and semester records in their browser, and print an A4 draft for MTBS to verify. The earlier synthetic review remains available at `/demo.html`.

## Record a subject

Open the [Welkom portal](https://facilitator-reference-portal-review.vercel.app/) and add one row per subject and semester. Enter any combination of class average, individual mark and pass rate. Leave unknown percentages blank. Zero means a measured result of 0%. Only a verified individual mark can support a distinction under a checked grading rule.

Older single-result rows load into the matching field. Use the same browser profile and site to access saved rows. Keep exports private and use fictional examples in [issue reports](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/issues/new/choose).

## Preparing a reference

Use **New reference** for a different facilitator. It opens a blank tab with its own local register. Reopen a saved register by its short identifier in **Open a local register**. Anyone using the same browser profile can access these registers. Use a private profile on shared devices. A name correction requires confirmation when there is evidence. Check any names already in narrative text.

The optional service dates and letter date are separate from the academic year. Leave missing dates pending. A distinction requires both a checked result record and a checked grading rule. Existing marks need a fresh mark check.

**Download register backup** saves the active register as private JSON. It excludes names from the reference form, reviewer observations, letterhead and verification decisions. Check free-text subject and policy fields before sharing. Use **Compare and merge** to choose changed fields. Blank incoming values do not clear saved values unless explicitly selected. An entire-row replacement clears both confirmations.

## Protect your work

Only saved subject rows persist in this browser. Your name, observations, reviewer details and unfinished edits are temporary. Print a copy before leaving. Some mobile browsers skip exit warnings.

Close older portal tabs before updating. This version reads the existing localStorage register until your first successful write to IndexedDB in the same browser profile. The old localStorage copy remains on this device and no longer receives edits. Clearing site data removes both copies.

Importing a JSON register keeps the open draft. Review each conflict to compare values. Cancel keeps the saved row. Replacing a row clears its distinction confirmation. If another tab changed the same subject, review the latest row before overwriting it.

When the draft shows an unsaved subject, choose **Save and review** before printing. **Print saved values only** excludes the unfinished edit and leaves a warning on the copy.

## Synthetic demonstration

The documentation below describes the independent demonstration of evidence and reviewer approval.

- [Review guide](docs/review-guide.md)
- [Verification checklist](docs/verification-checklist.md)

The workflow begins with an unsigned draft, records the evidence for each claim and requires an explicit reviewer decision before producing an approved reference.

## Run locally

Run `npm ci` and `node serve.js`, then open http://127.0.0.1:4173 for Welkom or http://127.0.0.1:4173/demo.html for the synthetic demonstration. Run `npm test` for the rule checks. Install the Playwright browsers with `npx playwright install chromium webkit` and run `npm run test:browser` for the browser and print checks.

See the [GitHub rollout guide](docs/github-rollout.md) for quality checks, security scanning, and environments.

## Rights

Copyright 2026 Sankofa Digital Studio. The original portal code is proprietary. See the [licence](LICENSE) and [Font Awesome notices](FONT-AWESOME-LICENSE.txt).
