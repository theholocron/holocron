/**
 * The paths editorconfig-checker skips, read from the same
 * `editorconfig-checker.json` template `holocron setup` writes as a repo's
 * `.editorconfig-checker.json` — so Sentinel's central editorconfig check
 * (holocron#927) excludes exactly what CI's editorconfig-checker does, from
 * one source.
 *
 * The exclusion that matters most is `\.md$` / `\.mdx$`: the generated
 * `.editorconfig` gives every file tab indentation, but
 * `@theholocron/prettier-config` formats markdown with spaces, so a README's
 * indented code example would fail one tool or the other. Markdown is left
 * to prettier and markdownlint.
 *
 * `\.snap$` is excluded for the same reason: Vitest writes snapshot files with
 * spaces, and nobody edits them by hand, so a repo never has to touch this
 * Holocron-owned file to keep a snapshot change from failing the check
 * (#3422).
 *
 * Each entry is a regular-expression source, matched against a
 * repo-relative path, as editorconfig-checker itself treats them.
 */

import editorconfigChecker from "../../templates/configs/editorconfig-checker/editorconfig-checker.json" with { type: "json" };

/**
 * The paths editorconfig-checker skips, as regular-expression sources matched against a repo-relative path; the
 * list `holocron setup` writes into `.editorconfig-checker.json`.
 */
export const EDITORCONFIG_CHECKER_EXCLUDE: readonly string[] = editorconfigChecker.Exclude;
