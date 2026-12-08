# GitHub quality and rollout

| Environment | Entry point | Release control |
| --- | --- | --- |
| Local | `node serve.js` on loopback | Synthetic records only. Run unit and browser checks before pushing. |
| Preview | Download the `synthetic-portal-preview` artifact from a successful Actions run and serve its four files over HTTP | Use the PR commit SHA and inspect the accompanying browser evidence. An isolated preview host can serve the same artifact when configured. |
| Production | Proposed public demo environment | A repository maintainer must approve the exact tested commit before deploying. Production hosting and deployment are outside this PR. |

## Repository setup

1. A repository owner should require the **verify** check for changes to **main**, require a PR review, and enable GitHub secret scanning and push protection where available. The tracked-file pattern scan catches common credential formats. Use the platform scanner for broader coverage and history.
2. If hosted preview is configured, create a **preview** environment scoped to the PR build. Use a separate **production** environment restricted to **main**, with a named maintainer and deployment approval. Environment creation and branch rules are owner settings.
3. Before approval, inspect the diff for any original appraisal, branding or learner data. Triage audit alerts against the lockfile. For an exposed credential, revoke and rotate it before remediation. Keep credentials out of PR logs.
4. After an approved deployment, smoke-test draft output, the approval reset and a verified synthetic distinction. If any fail, redeploy the last verified artifact and attach the failed and restored commit hashes to the release record.

The demo uses browser memory and sends no form data. Approval is a local workflow example. The loopback test server serves an explicit allowlist of static files.

## GitHub Pages release

After the deployment-ready PR lands, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Use the **github-pages** environment for the public synthetic demo and restrict deployment to **main**. Configure a maintainer review where available. Run **Portal quality** manually against **main** when the release is approved. The workflow waits for the verification job and publishes the four-file preview package, then checks the homepage and its assets. Use the deployment URL reported by the workflow.

For rollback, revert the affected change through a PR to restore the last verified content on **main**, then run the same workflow. Inspect the completed deployment and smoke check before reporting recovery.
