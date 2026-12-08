# Verification checklist

Use synthetic identities and results for these checks.

| Test | Expected result |
| --- | --- |
| Open a fresh session | No factual claims or recommendation are preselected. |
| Print an unsigned review using each print control | The output clearly displays draft status. |
| Add a result of 18 passes among 24 learners | The review shows a 75% cohort pass rate with its denominator. |
| Enter a cohort mean of 82% | The mean remains a cohort statistic and creates zero individual distinctions. |
| Enter a synthetic individual final result of 81% against a sample 80% rule | A distinction appears only after the result and applicable rule are verified. |
| Approve a completed draft and edit a finding | The edited draft requires renewed approval. |
| Inspect the public repository | Examples use synthetic records and the links resolve. |

Record the portal version, browser, date, observed result and any reproduction details for each test. These are proposed acceptance checks for a portal implementation.

## Implementation verification

The synthetic workflow passed on Chromium 159.0.8154.6 and WebKit 27.2 with an iPhone 13 viewport on 8 December 2026. The tests covered blank and explicit endorsement, edit-after-approval, cohort calculations, distinction requirements, the print button, and the draft and approved layouts under print media. Chromium also generated PDFs for fresh draft, approved example, and edited draft. WebKit used print media emulation.
