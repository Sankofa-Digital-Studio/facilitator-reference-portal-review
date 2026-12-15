# MTBS Welkom Facilitator Reference Portal

The production entry point is the Welkom reference draft. Users can enter known facts, keep subject and semester records in their browser, and print an A4 draft for MTBS to verify. The earlier synthetic review remains available at `/demo.html`.


The repository also contains an independent, synthetic demonstration of evidence and reviewer approval. The documentation below describes that demonstration.

- [Review guide](docs/review-guide.md)
- [Verification checklist](docs/verification-checklist.md)

The workflow begins with an unsigned draft, records the evidence for each claim and requires an explicit reviewer decision before producing an approved reference.

## Run the synthetic portal

Run `npm ci` and `node serve.js`, then open http://127.0.0.1:4173 for Welkom or http://127.0.0.1:4173/demo.html for the synthetic demonstration. Run `npm test` for the rule checks. Install the Playwright browsers with `npx playwright install chromium webkit` and run `npm run test:browser` for the browser and print checks.

See the [GitHub rollout guide](docs/github-rollout.md) for quality checks, security scanning, and environments.
