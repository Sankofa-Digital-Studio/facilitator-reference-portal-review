# Changelog

## Unreleased

## [v1.2.0](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/releases/tag/v1.2.0) - 2026-12-17

### Added

- Separate local registers for new references and confirmation when correcting a name (#13).
- Field-by-field conflict resolution, optional service and issue dates, and private JSON backups (#16, #17, #18).

### Fixed

- Validate imported percentages against editor constraints and explain rejected rows (#14).
- Require independent mark and rule verification for distinctions. Legacy and restored marks require verification (#15).

## [v1.1.0](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/releases/tag/v1.1.0) - 2026-12-17

### Fixed

- Preserve independent changes across tabs and check for conflicting edits or deletions (#7).
- Import rows without reloading the draft. Report rejected rows and compare conflicts before replacing saved results (#8, #9).
- Flag pending subject edits before printing and offer a path to save and review the corrected draft (#10).
- Explain what stays in the browser and request a warning before leaving temporary work (#11).

## [v1.0.0](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/releases/tag/v1.0.0) - 2026-12-17

### Fixed

- [#5](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/issues/5) One subject and semester can now hold class average, individual mark and pass rate together. Existing single results load into the corresponding field. Editing a class statistic preserves individual confirmation.

## Earlier changes

- [#4](https://github.com/Sankofa-Digital-Studio/facilitator-reference-portal-review/pull/4) Updated the Welkom portal identity and form controls.
