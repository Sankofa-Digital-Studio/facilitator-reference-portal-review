# Facilitator reference portal review

A public, independent documentation project for assessing evidence and reviewer approval in a facilitator reference portal. All examples are synthetic.

- [Review guide](docs/review-guide.md)
- [Verification checklist](docs/verification-checklist.md)

The workflow begins with an unsigned draft, records the evidence for each claim and requires an explicit reviewer decision before producing an approved reference.

## Run the synthetic portal

Run `npm ci` and `node serve.js`, then open http://127.0.0.1:4173. Run `npm test` for the rule checks. Install the Playwright browsers with `npx playwright install chromium webkit` and run `npm run test:browser` for the browser and print checks.

See the [GitHub rollout guide](docs/github-rollout.md) for quality checks, security scanning, and environments.
